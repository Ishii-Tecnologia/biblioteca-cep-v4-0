-- =============================================================
-- Suporte e Melhorias — tabela de ocorrências registradas no
-- Manual do Sistema, para análise do administrador.
-- =============================================================

create table if not exists public.suporte_mensagens (
  id uuid primary key default gen_random_uuid(),
  id_usuario uuid not null references auth.users(id) on delete cascade,
  nome_usuario text not null,
  assunto text not null,
  descricao text not null,
  status text not null default 'pendente' check (status in ('pendente', 'analisado')),
  criado_em timestamptz not null default now(),
  analisado_em timestamptz,
  analisado_por uuid references auth.users(id) on delete set null
);

comment on table public.suporte_mensagens is
  'Ocorrências de suporte e melhorias reportadas pelos usuários no Manual do Sistema.';

create index if not exists idx_suporte_mensagens_criado_em
  on public.suporte_mensagens (criado_em desc);

create index if not exists idx_suporte_mensagens_status
  on public.suporte_mensagens (status);

-- ------------------------------------------------------------------
-- RLS
--   Insert: qualquer usuário autenticado registra em seu próprio nome.
--   Select/Update: apenas Administrador (padrão get_current_user_papel).
-- ------------------------------------------------------------------

alter table public.suporte_mensagens enable row level security;

drop policy if exists "suporte_mensagens_insert_authenticated" on public.suporte_mensagens;
create policy "suporte_mensagens_insert_authenticated"
  on public.suporte_mensagens
  for insert
  to authenticated
  with check (auth.uid() = id_usuario);

drop policy if exists "suporte_mensagens_select_admin" on public.suporte_mensagens;
create policy "suporte_mensagens_select_admin"
  on public.suporte_mensagens
  for select
  to authenticated
  using (public.get_current_user_papel() = 'admin');

drop policy if exists "suporte_mensagens_update_admin" on public.suporte_mensagens;
create policy "suporte_mensagens_update_admin"
  on public.suporte_mensagens
  for update
  to authenticated
  using (public.get_current_user_papel() = 'admin')
  with check (public.get_current_user_papel() = 'admin');

-- ------------------------------------------------------------------
-- RPC de registro: resolve o nome do usuário no servidor e grava
-- também no histórico/log do sistema (padrão da tabela historico).
-- ------------------------------------------------------------------

create or replace function public.app_registrar_suporte(p_assunto text, p_descricao text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_nome text;
  v_id uuid;
  v_assunto text := trim(p_assunto);
  v_descricao text := trim(p_descricao);
begin
  if v_uid is null then
    raise exception 'Usuário não autenticado';
  end if;

  if v_assunto is null or v_assunto = '' then
    raise exception 'Assunto é obrigatório';
  end if;

  if v_descricao is null or v_descricao = '' then
    raise exception 'Descrição é obrigatória';
  end if;

  select coalesce(p.nome, p.full_name, '')
    into v_nome
    from public.profiles p
    where p.id = v_uid;

  insert into public.suporte_mensagens (id_usuario, nome_usuario, assunto, descricao)
  values (v_uid, coalesce(v_nome, 'Usuário'), v_assunto, v_descricao)
  returning id into v_id;

  insert into public.historico (usuario_id, tipo, descricao, entidade_tipo, entidade_id)
  values (
    v_uid,
    'suporte_registro',
    'Ocorrência de suporte registrada: ' || v_assunto || ' — ' || left(v_descricao, 200),
    'suporte_mensagens',
    v_id::text
  );
end;
$$;

grant execute on function public.app_registrar_suporte(text, text) to authenticated;
