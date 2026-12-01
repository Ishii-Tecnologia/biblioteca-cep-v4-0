-- =============================================================
-- Correção: "permission denied for table suporte_mensagens"
-- ---------------------------------------------------------------------
-- A migração 20261120100000 criou a tabela e as políticas RLS, mas
-- NENHUM GRANT de tabela para os papéis de execução (authenticated /
-- service_role). No PostgreSQL o acesso exige as duas camadas:
--   1. GRANT de tabela (camada de privilégios);
--   2. política RLS (camada de linhas).
-- Sem o GRANT, qualquer SELECT/UPDATE feito pelo cliente Supabase
-- falha com "permission denied for table suporte_mensagens", mesmo
-- com políticas RLS válidas.
--
-- Correção (idempotente):
--   - authenticated: SELECT (somente admin via RLS), INSERT (somente
--     a própria linha via RLS) e UPDATE (somente admin via RLS);
--   - service_role: acesso total (padrão das demais tabelas);
--   - anon: nada (sem GRANT) — a leitura é restrita a administradores.
-- =============================================================

GRANT SELECT, INSERT, UPDATE ON public.suporte_mensagens TO authenticated;
GRANT ALL PRIVILEGES ON public.suporte_mensagens TO service_role;

REVOKE ALL ON public.suporte_mensagens FROM anon;

-- Reforço idempotente das políticas (DROP IF EXISTS + CREATE), caso
-- a migração original precise ser reexecutada em outro ambiente.
ALTER TABLE public.suporte_mensagens ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "suporte_mensagens_insert_authenticated" ON public.suporte_mensagens;
CREATE POLICY "suporte_mensagens_insert_authenticated"
  ON public.suporte_mensagens
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id_usuario);

DROP POLICY IF EXISTS "suporte_mensagens_select_admin" ON public.suporte_mensagens;
CREATE POLICY "suporte_mensagens_select_admin"
  ON public.suporte_mensagens
  FOR SELECT
  TO authenticated
  USING (public.get_current_user_papel() = 'admin');

DROP POLICY IF EXISTS "suporte_mensagens_update_admin" ON public.suporte_mensagens;
CREATE POLICY "suporte_mensagens_update_admin"
  ON public.suporte_mensagens
  FOR UPDATE
  TO authenticated
  USING (public.get_current_user_papel() = 'admin')
  WITH CHECK (public.get_current_user_papel() = 'admin');
