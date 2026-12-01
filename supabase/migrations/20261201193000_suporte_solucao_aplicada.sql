-- =============================================================
-- Suporte — registro da solução aplicada na ocorrência.
-- Novo campo solucao_aplicada + RPC de atualização (admin) que
-- grava a solução, marca como analisada e registra no histórico.
-- =============================================================

alter table public.suporte_mensagens
  add column if not exists solucao_aplicada text;

comment on column public.suporte_mensagens.solucao_aplicada is
  'Solução aplicada pelo administrador ao encerrar a ocorrência.';

-- ------------------------------------------------------------------
-- RPC de atualização da ocorrência (somente Administrador).
-- Grava a solução aplicada, marca como analisada (status, data e
-- autor da análise) e registra a ação no log de histórico.
-- ------------------------------------------------------------------

create or replace function public.app_atualizar_suporte(p_id uuid, p_solucao text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_papel text;
  v_assunto_rec record;
  v_solucao text := nullif(trim(coalesce(p_solucao, '')), '');
begin
  if v_uid is null then
    raise exception 'Usuário não autenticado';
  end if;

  if v_solucao is null then
    raise exception 'A solução aplicada é obrigatória';
  end if;

  select public.get_current_user_papel() into v_papel;
  if v_papel is distinct from 'admin' then
    raise exception 'Somente Administrador pode atualizar a ocorrência';
  end if;

  update public.suporte_mensagens
    set status = 'analisado',
        solucao_aplicada = v_solucao,
        analisado_em = now(),
        analisado_por = v_uid
    where id = p_id
    returning assunto, descricao into v_assunto_rec;

  if not found then
    raise exception 'Ocorrência não encontrada';
  end if;

  insert into public.historico (usuario_id, tipo, descricao, entidade_tipo, entidade_id)
  values (
    v_uid,
    'suporte_atualizacao',
    'Ocorrência de suporte atualizada: ' || v_assunto_rec.assunto
      || ' — Solução aplicada: ' || left(v_solucao, 200),
    'suporte_mensagens',
    p_id::text
  );
end;
$$;

grant execute on function public.app_atualizar_suporte(uuid, text) to authenticated;
