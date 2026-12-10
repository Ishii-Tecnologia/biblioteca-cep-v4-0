-- Garante que a confirmação de retirada física grave data_retirada_real.
--
-- O usuário confirmou a retirada do empréstimo id_emprestimo = 46 (criado em
-- 10/12/2026) e o banco ficou com status = 'ATIVO' e data_prevista_devolucao
-- correta (2027-01-09), porém data_retirada_real = NULL: a versão anterior da
-- RPC confirmar_retirada_emprestimo (20261210184500) atualizava apenas o status
-- e o prazo, sem preencher a data real da retirada.
--
-- Correção: recria APENAS public.confirmar_retirada_emprestimo preservando toda
-- a lógica vigente (validação case-insensitive de PENDENTE_RETIRADA, revalidação
-- do prazo com app_get_prazo_emprestimo_dias, atualização do exemplar, histórico)
-- e acrescentando data_retirada_real = now() no UPDATE.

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

    -- 3. Confirmar retirada: status ATIVO + prazo correto + data real da retirada
    UPDATE public.emprestimo
    SET status = 'ATIVO',
        data_prevista_devolucao = v_nova_data_prevista,
        data_retirada_real = now()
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

GRANT EXECUTE ON FUNCTION public.confirmar_retirada_emprestimo(integer, character varying) TO authenticated;
