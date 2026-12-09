-- ============================================================================
-- Notificação de rejeição de reserva ao leitor
-- ============================================================================
-- O operador rejeita uma pré-reserva via validar_pre_reserva (status
-- 'REJEITADO' + motivo_rejeicao). Esta migração dá ao leitor a informação
-- dessa rejeição como mensagem:
--   - Colunas de confirmação de leitura em pre_reserva (gravação persistida no
--     banco, não sessionStorage): lida_confirmada + lida_em. Apenas o próprio
--     leitor (leitor.id_auth = auth.uid()) pode gravar; staff gerencia sem
--     tocar nessas colunas.
--   - Sino de aviso no cabeçalho para o leitor com rejeição ainda não lida
--     (badge de não lidas) e popup com a mensagem, seguindo o padrão dos
--     popups existentes (PopupSuporteLogin / PopupEmprestimosAtraso).
-- Fluxo de rejeição do admin (validar_pre_reserva) NÃO é alterado: o popup do
-- leitor considera REJEITADO com motivo != 'Cancelamento do leitor', para não
-- notificar o leitor de um cancelamento que ele mesmo pediu.

-- 1. Colunas de confirmação de leitura
ALTER TABLE public.pre_reserva
  ADD COLUMN IF NOT EXISTS lida_confirmada boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS lida_em timestamptz NULL;

-- 2. RLS (já habilitado na tabela; recria políticas de UPDATE permitindo ao
--    leitor atualizar a própria linha — confirmação de leitura)
DROP POLICY IF EXISTS "Operadores validam e leitores cancelam pré-reservas" ON public.pre_reserva;
CREATE POLICY "Operadores validam e leitores atualizam suas pré-reservas"
  ON public.pre_reserva
  FOR UPDATE
  TO authenticated
  USING (
    public.app_is_staff()
    OR EXISTS (
      SELECT 1 FROM public.leitor l
      WHERE l.id_leitor = pre_reserva.leitor_id
        AND l.id_auth = auth.uid()
    )
  )
  WITH CHECK (
    public.app_is_staff()
    OR EXISTS (
      SELECT 1 FROM public.leitor l
      WHERE l.id_leitor = pre_reserva.leitor_id
        AND l.id_auth = auth.uid()
    )
  );

-- 3. Grants (políticas não bastam: a tabela suporte_mensagens já deu
--    "permission denied" por falta de grant)
GRANT SELECT, INSERT, UPDATE ON public.pre_reserva TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.pre_reserva TO service_role;

-- 4. Colunas visíveis via PostgREST (schema exposto já as inclui
--    automaticamente; nada a fazer).
