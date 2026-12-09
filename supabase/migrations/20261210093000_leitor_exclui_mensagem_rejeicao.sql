-- ============================================================================
-- Exclusão da mensagem de rejeição pelo leitor (botão de lixeira do popup)
-- ============================================================================
-- O popup de reserva rejeitada ganha um botão de lixeira: o leitor pode
-- excluir definitivamente a mensagem (DELETE na linha de pre_reserva).
-- A RLS existente limita o leitor às próprias linhas (leitor.id_auth =
-- auth.uid()); aqui apenas habilitamos DELETE com a MESMA restrição.
-- staff (admin/operador) continua podendo gerenciar todas as linhas.
-- O fluxo de validação do admin (validar_pre_reserva) NÃO é alterado.

-- 1. Política RLS de DELETE: leitor exclui somente as próprias pré-reservas
DROP POLICY IF EXISTS "Leitor exclui suas pré-reservas" ON public.pre_reserva;
CREATE POLICY "Leitor exclui suas pré-reservas"
  ON public.pre_reserva
  FOR DELETE
  TO authenticated
  USING (
    public.app_is_staff()
    OR EXISTS (
      SELECT 1 FROM public.leitor l
      WHERE l.id_leitor = pre_reserva.leitor_id
        AND l.id_auth = auth.uid()
    )
  );

-- 2. Grants (padrão das migrações anteriores: políticas não bastam sem grant)
GRANT DELETE ON public.pre_reserva TO authenticated;
