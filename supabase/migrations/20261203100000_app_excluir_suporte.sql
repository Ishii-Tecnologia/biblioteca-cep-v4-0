-- Exclusão definitiva de ocorrências de suporte (Configurações > Suporte e Melhorias).
-- A tabela suporte_mensagens não tem GRANT de DELETE nem policy de DELETE para
-- authenticated; por isso a exclusão passa por RPC security definer, admin-only,
-- seguindo o mesmo padrão de app_atualizar_suporte. Grava log no histórico.

create or replace function public.app_excluir_suporte(p_id uuid)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_uid uuid := auth.uid();
  v_papel text;
  v_assunto text;
begin
  if v_uid is null then
    raise exception 'Usuário não autenticado';
  end if;

  select public.get_current_user_papel() into v_papel;
  if v_papel is distinct from 'admin' then
    raise exception 'Somente Administrador pode excluir a ocorrência';
  end if;

  delete from public.suporte_mensagens
    where id = p_id
    returning assunto into v_assunto;

  if not found then
    raise exception 'Ocorrência não encontrada';
  end if;

  insert into public.historico (usuario_id, tipo, descricao, entidade_tipo, entidade_id)
  values (
    v_uid,
    'suporte_exclusao',
    'Ocorrência de suporte excluída: ' || v_assunto,
    'suporte_mensagens',
    p_id::text
  );
end;
$$;

revoke all on function public.app_excluir_suporte(uuid) from public;
revoke all on function public.app_excluir_suporte(uuid) from anon;
grant execute on function public.app_excluir_suporte(uuid) to authenticated;
