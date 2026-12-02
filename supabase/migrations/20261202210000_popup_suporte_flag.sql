-- =============================================================
-- Popup pós-login "Encontrou um erro ou tem uma sugestão?"
-- Flag individual por usuário em profiles.ocultar_popup_suporte
-- (cada usuário grava apenas a sua própria linha, via RLS) e
-- RPC security definer para o Administrador limpar a flag de
-- TODOS os usuários, com registro no log de histórico.
-- =============================================================

alter table public.profiles
  add column if not exists ocultar_popup_suporte boolean not null default false;

comment on column public.profiles.ocultar_popup_suporte is
  'Quando true, o popup "Encontrou um erro ou tem uma sugestão de melhoria?" não é mais exibido neste usuário após o login.';

-- ------------------------------------------------------------------
-- RPC security definer: limpa a flag de TODOS os usuários.
-- Exclusiva do Administrador; registra a ação no historico.
-- ------------------------------------------------------------------

create or replace function public.app_resetar_popup_suporte()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_papel text;
  v_total integer := 0;
begin
  if v_uid is null then
    raise exception 'Usuário não autenticado';
  end if;

  select public.get_current_user_papel() into v_papel;
  if v_papel is distinct from 'admin' then
    raise exception 'Somente Administrador pode limpar as preferências do popup';
  end if;

  update public.profiles
    set ocultar_popup_suporte = false
    where ocultar_popup_suporte = true;

  get diagnostics v_total = row_count;

  insert into public.historico (usuario_id, tipo, descricao, entidade_tipo, entidade_id)
  values (
    v_uid,
    'configuracao',
    'Popup de suporte reexibido: preferência "Não apresentar esta mensagem novamente" limpa para todos os usuários ('
      || v_total || ' usuário(s) afetado(s)).',
    'profiles',
    v_uid::text
  );

  return v_total;
end;
$$;

grant execute on function public.app_resetar_popup_suporte() to authenticated;
