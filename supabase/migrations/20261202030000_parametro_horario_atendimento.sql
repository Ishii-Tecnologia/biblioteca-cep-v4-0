-- Parâmetro "Horário de atendimento" do quadro de ajuda da página inicial.
-- O quadro é visível a todos os usuários logados; a tabela "parametros" só tinha
-- política de leitura para staff (parametros_select_staff), então é criada uma
-- política idempotente de leitura para todos os usuários autenticados.
INSERT INTO public.parametros (chave, valor, descricao)
VALUES (
  'horario_atendimento',
  '',
  'Texto exibido como "Horário de atendimento" no quadro de ajuda da página inicial (vazio = mostra apenas o traço).'
)
ON CONFLICT (chave) DO NOTHING;

DROP POLICY IF EXISTS "parametros_select_authenticated" ON public.parametros;
CREATE POLICY "parametros_select_authenticated" ON public.parametros
  FOR SELECT TO authenticated USING (true);
