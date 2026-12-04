-- Capacidade da escolinha e lista de espera por ordem de chegada (landing pública /feras).

alter table escolinhas add column if not exists capacidade int not null default 80 check (capacidade > 0);

create table lista_espera (
  id uuid primary key default gen_random_uuid(),
  escolinha_id uuid not null references escolinhas(id) on delete cascade,
  crianca_nome text not null check (length(crianca_nome) between 2 and 120),
  data_nascimento date not null,
  responsavel_nome text not null check (length(responsavel_nome) between 2 and 120),
  telefone text not null check (telefone ~ '^[0-9]{12,13}$'),
  -- aguardando: na fila | chamado: vaga oferecida | matriculado | desistiu
  status text not null default 'aguardando' check (status in ('aguardando', 'chamado', 'matriculado', 'desistiu')),
  observacao text,
  consentimento_lgpd_em timestamptz not null default now(),
  criado_em timestamptz not null default now(),
  -- A mesma criança não entra duas vezes com o mesmo telefone
  unique (escolinha_id, telefone, crianca_nome)
);

create index on lista_espera (escolinha_id, criado_em);

alter table lista_espera enable row level security;
-- Só o admin lê e mexe; o público entra apenas pela função entrar_lista_espera.
create policy le_gerir on lista_espera for all using (eh_admin(escolinha_id)) with check (eh_admin(escolinha_id));

-- Vagas abertas, para a página pública. Expõe só números.
create or replace function vagas_escolinha(p_slug text)
returns table (capacidade int, ativos int, vagas int, na_fila int)
language sql stable security definer set search_path = public as $$
  select e.capacidade,
         (select count(*)::int from alunos a where a.escolinha_id = e.id and a.ativo),
         greatest(e.capacidade - (select count(*)::int from alunos a where a.escolinha_id = e.id and a.ativo), 0),
         (select count(*)::int from lista_espera l where l.escolinha_id = e.id and l.status in ('aguardando', 'chamado'))
  from escolinhas e where e.slug = p_slug
$$;

-- Inscrição pública na fila. Devolve a posição (ordem de chegada entre quem está aguardando).
create or replace function entrar_lista_espera(
  p_slug text, p_crianca text, p_nascimento date, p_responsavel text, p_telefone text
) returns int
language plpgsql security definer set search_path = public as $$
declare
  v_esc uuid;
  v_id uuid;
  v_criado timestamptz;
  v_tel text := regexp_replace(coalesce(p_telefone, ''), '\D', '', 'g');
begin
  if length(v_tel) in (10, 11) then v_tel := '55' || v_tel; end if;
  select id into v_esc from escolinhas where slug = p_slug;
  if v_esc is null then raise exception 'Escolinha não encontrada'; end if;
  if p_nascimento is null or p_nascimento > current_date or p_nascimento < current_date - interval '20 years' then
    raise exception 'Data de nascimento inválida';
  end if;
  if (select count(*) from lista_espera where escolinha_id = v_esc and criado_em > now() - interval '1 hour') > 50 then
    raise exception 'Muitas inscrições agora. Tente mais tarde.';
  end if;

  insert into lista_espera (escolinha_id, crianca_nome, data_nascimento, responsavel_nome, telefone)
  values (v_esc, trim(p_crianca), p_nascimento, trim(p_responsavel), v_tel)
  on conflict (escolinha_id, telefone, crianca_nome) do nothing
  returning id, criado_em into v_id, v_criado;

  if v_id is null then
    -- Já estava na fila: devolve a posição atual sem duplicar
    select criado_em into v_criado from lista_espera
    where escolinha_id = v_esc and telefone = v_tel and crianca_nome = trim(p_crianca);
  end if;

  return (select count(*)::int from lista_espera
          where escolinha_id = v_esc and status in ('aguardando', 'chamado') and criado_em <= v_criado);
end $$;

grant select, insert, update, delete on lista_espera to authenticated;
grant execute on function vagas_escolinha(text) to anon, authenticated;
grant execute on function entrar_lista_espera(text, text, date, text, text) to anon, authenticated;
