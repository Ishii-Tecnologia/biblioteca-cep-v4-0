-- Corrige o prazo gravado pelas RPCs de empréstimo (v0.0.206 não pegou o caminho usado).
--
-- O usuário fez um empréstimo em 10/12/2026 (id 45, exemplar DP-DE006-1) e o sistema
-- gravou data_prevista_devolucao com apenas 15 dias, quando o parâmetro
-- public.parametros 'prazo_emprestimo_dias' = 30. A definição viva de
-- public.emprestar_exemplar (conferida com pg_get_functiondef) ainda tinha
-- "v_prazo_dias INT := 15" — o default antigo continuou valendo porque o valor
-- lido do parâmetro não sobrescrevia o default nos caminhos que falhavam.
--
-- Correção nas 3 RPCs, preservando TODA a lógica existente (validações de status
-- case-insensitive, bloqueio, diretoria, auditoria, fila de reservas):
--   public.emprestar_exemplar        -> lê 'prazo_emprestimo_dias', fallback 30
--   public.renovar_emprestimo        -> lê 'prazo_renovacao_dias',  fallback 10
--   public.confirmar_retirada_emprestimo -> revalida o prazo com 'prazo_emprestimo_dias'
--                                        na confirmação da retirada (PENDENTE_RETIRADA
--                                        -> ATIVO), fallback 30
-- O prazo é obtido por função auxiliar SECURITY DEFINER (a tabela parametros só é
-- legível por staff; a RPC roda como leitor/operador autenticado).

-- ---------------------------------------------------------------------------
-- Auxiliar: prazo de empréstimo (30 dias por padrão)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.app_get_prazo_emprestimo_dias()
RETURNS integer
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_valor TEXT;
BEGIN
    SELECT valor INTO v_valor
    FROM public.parametros
    WHERE chave = 'prazo_emprestimo_dias';

    IF v_valor IS NOT NULL AND v_valor ~ '^[0-9]+$' THEN
        RETURN v_valor::INT;
    END IF;
    RETURN 30;
END;
$function$;

-- ---------------------------------------------------------------------------
-- Auxiliar: prazo de renovação (10 dias por padrão)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.app_get_prazo_renovacao_dias()
RETURNS integer
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_valor TEXT;
BEGIN
    SELECT valor INTO v_valor
    FROM public.parametros
    WHERE chave = 'prazo_renovacao_dias';

    IF v_valor IS NOT NULL AND v_valor ~ '^[0-9]+$' THEN
        RETURN v_valor::INT;
    END IF;
    RETURN 10;
END;
$function$;

GRANT EXECUTE ON FUNCTION public.app_get_prazo_emprestimo_dias() TO authenticated;
GRANT EXECUTE ON FUNCTION public.app_get_prazo_renovacao_dias() TO authenticated;

-- ---------------------------------------------------------------------------
-- emprestar_exemplar
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.emprestar_exemplar(
    p_id_exemplar character varying,
    p_id_leitor integer,
    p_usuario_sistema character varying DEFAULT 'Sistema'::character varying
)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_status VARCHAR(20);
    v_status_lower TEXT;
    v_id_titulo VARCHAR(10);
    v_colecao TEXT;
    v_bloqueado BOOLEAN;
    v_acesso_diretoria BOOLEAN;
    v_prazo_dias INT := 30;
    v_data_prevista TIMESTAMPTZ;
    v_id_emprestimo INT;
    v_pendencias_count INT;
    v_reserva_ativa_id INT;
    v_reserva_leitor_id INT;
BEGIN
    -- 1. Validar exemplar
    SELECT e.status, e.id_titulo, COALESCE(t.colecao, 'geral')
    INTO v_status, v_id_titulo, v_colecao
    FROM public.exemplar e
    JOIN public.titulo t ON t.id_titulo = e.id_titulo
    WHERE e.id_exemplar = p_id_exemplar;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Exemplar não encontrado.');
    END IF;

    v_status_lower := lower(trim(coalesce(v_status, '')));

    -- Se for do acervo da diretoria, verificar permissão do operador do sistema
    IF v_colecao = 'diretoria' AND NOT public.app_can_access_diretoria() THEN
        RETURN jsonb_build_object('success', false, 'message', 'Permissão negada para movimentar obras do Acervo Diretoria.');
    END IF;

    -- 2. Validar leitor
    SELECT bloqueado
    INTO v_bloqueado
    FROM public.leitor
    WHERE id_leitor = p_id_leitor;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Leitor não encontrado.');
    END IF;

    IF v_bloqueado THEN
        RETURN jsonb_build_object('success', false, 'message', 'Leitor bloqueado administrativamente para novos empréstimos.');
    END IF;

    -- Regra de bloqueio da diretoria para o leitor:
    IF v_colecao = 'diretoria' THEN
        v_acesso_diretoria := public.leitor_tem_acesso_diretoria(p_id_leitor);
        IF NOT v_acesso_diretoria THEN
            RETURN jsonb_build_object(
                'success', false,
                'message', 'O leitor selecionado não possui permissão para retirar livros da Diretoria.'
            );
        END IF;
    END IF;

    -- Se estiver reservado, verificar se é para este leitor (case-insensitive)
    IF v_status_lower IN ('reservado') THEN
        SELECT id_reserva, id_leitor INTO v_reserva_ativa_id, v_reserva_leitor_id
        FROM public.reserva
        WHERE id_titulo = v_id_titulo AND status_reserva = 'Ativa'
        ORDER BY data_reserva ASC
        LIMIT 1;

        IF v_reserva_leitor_id IS DISTINCT FROM p_id_leitor THEN
            RETURN jsonb_build_object('success', false, 'message', 'Este exemplar está reservado para outro leitor da fila.');
        END IF;
    ELSIF v_status_lower NOT IN ('disponivel', 'disponível') THEN
        RETURN jsonb_build_object('success', false, 'message', 'Exemplar com status "' || v_status || '", indisponível para empréstimo.');
    END IF;

    -- Verificar se há atrasos não devolvidos
    SELECT COUNT(*) INTO v_pendencias_count
    FROM public.emprestimo
    WHERE id_leitor = p_id_leitor
      AND data_devolucao_real IS NULL
      AND (atraso = true OR data_prevista_devolucao < now());

    IF v_pendencias_count > 0 THEN
        UPDATE public.leitor SET bloqueado = true WHERE id_leitor = p_id_leitor;
        RETURN jsonb_build_object('success', false, 'message', 'Leitor possui empréstimos em atraso pendentes.');
    END IF;

    -- 3. Obter prazo do sistema (parâmetro prazo_emprestimo_dias, fallback 30)
    v_prazo_dias := public.app_get_prazo_emprestimo_dias();

    v_data_prevista := now() + (v_prazo_dias || ' days')::INTERVAL;

    -- 4. Criar registro de empréstimo
    INSERT INTO public.emprestimo (
        id_exemplar,
        id_leitor,
        data_emprestimo,
        data_prevista_devolucao,
        atraso,
        dias_atraso,
        numero_renovacoes
    ) VALUES (
        p_id_exemplar,
        p_id_leitor,
        now(),
        v_data_prevista,
        false,
        0,
        0
    ) RETURNING id_emprestimo INTO v_id_emprestimo;

    -- 5. Atualizar status do exemplar
    UPDATE public.exemplar
    SET status = 'Emprestado'
    WHERE id_exemplar = p_id_exemplar;

    -- 6. Se havia reserva para esse leitor, marcar como Atendida
    IF v_reserva_ativa_id IS NOT NULL THEN
        UPDATE public.reserva
        SET status_reserva = 'Atendida', data_atendimento = now()
        WHERE id_reserva = v_reserva_ativa_id;
    END IF;

    -- 7. Registrar histórico de auditoria
    INSERT INTO public.historico (
        tipo,
        descricao,
        entidade_tipo,
        entidade_id,
        id_leitor,
        observacao
    ) VALUES (
        'Retirada',
        'Empréstimo ID #' || v_id_emprestimo || ' com prazo até ' || to_char(v_data_prevista, 'DD/MM/YYYY'),
        'exemplar',
        p_id_exemplar,
        p_id_leitor,
        'Operador: ' || p_usuario_sistema
    );

    RETURN jsonb_build_object(
        'success', true,
        'message', 'Empréstimo realizado com sucesso!',
        'id_emprestimo', v_id_emprestimo,
        'data_prevista_devolucao', v_data_prevista
    );
END;
$function$;

-- ---------------------------------------------------------------------------
-- renovar_emprestimo
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.renovar_emprestimo(p_id_emprestimo integer, p_usuario_sistema character varying DEFAULT 'Sistema'::character varying)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_id_exemplar VARCHAR(15);
    v_id_leitor INT;
    v_id_titulo VARCHAR(10);
    v_data_prevista TIMESTAMPTZ;
    v_data_devolucao_real TIMESTAMPTZ;
    v_num_renovacoes INT;
    v_max_renovacoes INT := 1;
    v_max_str VARCHAR(255);
    v_prazo_dias INT := 10;
    v_reservas_count INT;
    v_bloqueado BOOLEAN;
    v_nova_data_prevista TIMESTAMPTZ;
BEGIN
    -- 1. Localizar empréstimo
    SELECT e.id_exemplar, e.id_leitor, e.data_prevista_devolucao, e.data_devolucao_real, e.numero_renovacoes, ex.id_titulo
    INTO v_id_exemplar, v_id_leitor, v_data_prevista, v_data_devolucao_real, v_num_renovacoes, v_id_titulo
    FROM public.emprestimo e
    JOIN public.exemplar ex ON ex.id_exemplar = e.id_exemplar
    WHERE e.id_emprestimo = p_id_emprestimo;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Empréstimo não encontrado.');
    END IF;

    IF v_data_devolucao_real IS NOT NULL THEN
        RETURN jsonb_build_object('success', false, 'message', 'Este empréstimo já foi encerrado.');
    END IF;

    -- Validar bloqueio do leitor ou atraso
    SELECT bloqueado INTO v_bloqueado FROM public.leitor WHERE id_leitor = v_id_leitor;
    IF v_bloqueado OR now() > v_data_prevista THEN
        RETURN jsonb_build_object('success', false, 'message', 'Renovação bloqueada: o leitor está com atraso ou bloqueado.');
    END IF;

    -- 2. Validar limite de renovações
    SELECT valor INTO v_max_str
    FROM public.parametros
    WHERE chave = 'max_renovacoes';
    IF v_max_str IS NOT NULL AND v_max_str ~ '^[0-9]+$' THEN
        v_max_renovacoes := v_max_str::INT;
    END IF;

    IF v_num_renovacoes >= v_max_renovacoes THEN
        RETURN jsonb_build_object('success', false, 'message', 'Limite máximo de ' || v_max_renovacoes || ' renovação(ões) já foi atingido.');
    END IF;

    -- 3. Validar se há reserva ativa para o título
    SELECT COUNT(*) INTO v_reservas_count
    FROM public.reserva
    WHERE id_titulo = v_id_titulo AND status_reserva = 'Ativa';

    IF v_reservas_count > 0 THEN
        RETURN jsonb_build_object('success', false, 'message', 'Renovação bloqueada: há leitores na fila de reserva deste título.');
    END IF;

    -- 4. Obter prazo de renovação (parâmetro prazo_renovacao_dias, fallback 10)
    v_prazo_dias := public.app_get_prazo_renovacao_dias();

    v_nova_data_prevista := v_data_prevista + (v_prazo_dias || ' days')::INTERVAL;

    -- 5. Atualizar empréstimo
    UPDATE public.emprestimo
    SET data_prevista_devolucao = v_nova_data_prevista,
        numero_renovacoes = numero_renovacoes + 1
    WHERE id_emprestimo = p_id_emprestimo;

    -- 6. Registrar histórico
    INSERT INTO public.historico (
        tipo,
        descricao,
        entidade_tipo,
        entidade_id,
        id_leitor,
        observacao
    ) VALUES (
        'Renovacao',
        'Renovação #' || (v_num_renovacoes + 1) || ' concedida até ' || to_char(v_nova_data_prevista, 'DD/MM/YYYY'),
        'exemplar',
        v_id_exemplar,
        v_id_leitor,
        'Operador: ' || p_usuario_sistema
    );

    RETURN jsonb_build_object(
        'success', true,
        'message', 'Empréstimo renovado com sucesso!',
        'nova_data_prevista', v_nova_data_prevista,
        'numero_renovacoes', v_num_renovacoes + 1
    );
END;
$function$;

-- ---------------------------------------------------------------------------
-- confirmar_retirada_emprestimo (revalida o prazo na retirada física)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.confirmar_retirada_emprestimo(p_emprestimo_id integer, p_operador_nome character varying DEFAULT 'Operador'::character varying)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
    v_id_exemplar VARCHAR(15);
    v_id_leitor INT;
    v_status VARCHAR(30);
    v_data_prevista TIMESTAMPTZ;
    v_data_emprestimo TIMESTAMPTZ;
    v_prazo_dias INT;
    v_nova_data_prevista TIMESTAMPTZ;
BEGIN
    -- 1. Localizar empréstimo
    SELECT id_exemplar, id_leitor, status, data_prevista_devolucao, data_emprestimo
    INTO v_id_exemplar, v_id_leitor, v_status, v_data_prevista, v_data_emprestimo
    FROM public.emprestimo
    WHERE id_emprestimo = p_emprestimo_id;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'message', 'Empréstimo não encontrado.');
    END IF;

    IF lower(trim(coalesce(v_status, ''))) NOT IN ('pendente_retirada', 'pendente retirada') THEN
        RETURN jsonb_build_object('success', false, 'message', 'Este empréstimo não está aguardando retirada.');
    END IF;

    -- 2. Revalidar o prazo com o parâmetro atual (prazo_emprestimo_dias, fallback 30):
    -- recalcular data_prevista_devolucao a partir da data do empréstimo garante que
    -- empréstimos criados com prazo errado sejam corrigidos na retirada.
    v_prazo_dias := public.app_get_prazo_emprestimo_dias();
    v_nova_data_prevista := v_data_emprestimo + (v_prazo_dias || ' days')::INTERVAL;

    -- 3. Confirmar retirada: status ATIVO + prazo correto
    UPDATE public.emprestimo
    SET status = 'ATIVO',
        data_prevista_devolucao = v_nova_data_prevista
    WHERE id_emprestimo = p_emprestimo_id;

    -- 4. Atualizar status do exemplar
    UPDATE public.exemplar
    SET status = 'Emprestado'
    WHERE id_exemplar = v_id_exemplar;

    -- 5. Registrar histórico
    INSERT INTO public.historico (
        tipo,
        descricao,
        entidade_tipo,
        entidade_id,
        id_leitor,
        observacao
    ) VALUES (
        'Retirada',
        'Retirada confirmada do empréstimo ID #' || p_emprestimo_id || ' com prazo até ' || to_char(v_nova_data_prevista, 'DD/MM/YYYY'),
        'exemplar',
        v_id_exemplar,
        v_id_leitor,
        'Operador: ' || p_operador_nome
    );

    RETURN jsonb_build_object(
        'success', true,
        'message', 'Retirada confirmada com sucesso!',
        'data_prevista_devolucao', v_nova_data_prevista
    );
END;
$function$;

GRANT EXECUTE ON FUNCTION public.emprestar_exemplar(character varying, integer, character varying) TO authenticated;
GRANT EXECUTE ON FUNCTION public.renovar_emprestimo(integer, character varying) TO authenticated;
GRANT EXECUTE ON FUNCTION public.confirmar_retirada_emprestimo(integer, character varying) TO authenticated;
