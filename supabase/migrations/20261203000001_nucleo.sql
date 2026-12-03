-- Fase 2: núcleo da plataforma (escolinhas, usuários, alunos, responsáveis, turmas e chamada)
-- Multi-escolinha: toda tabela de dados carrega escolinha_id e é isolada por RLS.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------------
create type papel_staff as enum ('admin', 'treinador');
create type status_presenca as enum ('presente', 'ausente', 'justificado');

-- ---------------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------------
create table escolinhas (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  cnpj text,
  logo_url text,
  cor_primaria text not null default '#15803d',
  cor_secundaria text not null default '#facc15',
  mensalidade_padrao numeric(10,2),
  dia_vencimento smallint check (dia_vencimento between 1 and 28),
  -- Deslocamento da regra de categoria: Sub-(idade no ano + 1 + ajuste). Ver função categoria_de.
  ajuste_categoria smallint not null default 0,
  criado_em timestamptz not null default now()
);

-- Equipe da FloripaShort com acesso a todas as escolinhas
create table super_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

-- Admins e treinadores. user_id fica nulo até a pessoa fazer o primeiro login com o telefone cadastrado.
create table equipe (
  id uuid primary key default gen_random_uuid(),
  escolinha_id uuid not null references escolinhas(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  papel papel_staff not null,
  nome text not null,
  telefone text not null check (telefone ~ '^[0-9]{12,13}$'),
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  unique (escolinha_id, telefone)
);

create table responsaveis (
  id uuid primary key default gen_random_uuid(),
  escolinha_id uuid not null references escolinhas(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  nome text not null,
  telefone text not null check (telefone ~ '^[0-9]{12,13}$'),
  email text,
  cpf text,
  criado_em timestamptz not null default now(),
  unique (escolinha_id, telefone)
);

create table alunos (
  id uuid primary key default gen_random_uuid(),
  escolinha_id uuid not null references escolinhas(id) on delete cascade,
  nome text not null,
  data_nascimento date not null,
  foto_url text,
  observacoes_saude text,
  desconto_percentual numeric(5,2) not null default 0 check (desconto_percentual between 0 and 100),
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);

create table aluno_responsaveis (
  aluno_id uuid not null references alunos(id) on delete cascade,
  responsavel_id uuid not null references responsaveis(id) on delete cascade,
  parentesco text,
  principal boolean not null default false,
  primary key (aluno_id, responsavel_id)
);

create table turmas (
  id uuid primary key default gen_random_uuid(),
  escolinha_id uuid not null references escolinhas(id) on delete cascade,
  nome text not null,
  categoria text,
  -- 0 = domingo ... 6 = sábado
  dias_semana smallint[] not null default '{}' check (dias_semana <@ array[0,1,2,3,4,5,6]::smallint[]),
  horario_inicio time,
  horario_fim time,
  local text,
  treinador_id uuid references equipe(id) on delete set null,
  ativa boolean not null default true,
  criado_em timestamptz not null default now()
);

create table turma_alunos (
  turma_id uuid not null references turmas(id) on delete cascade,
  aluno_id uuid not null references alunos(id) on delete cascade,
  primary key (turma_id, aluno_id)
);

create table chamadas (
  id uuid primary key default gen_random_uuid(),
  escolinha_id uuid not null references escolinhas(id) on delete cascade,
  turma_id uuid not null references turmas(id) on delete cascade,
  data date not null,
  registrada_por uuid references auth.users(id) on delete set null,
  atualizada_em timestamptz not null default now(),
  unique (turma_id, data)
);

create table presencas (
  chamada_id uuid not null references chamadas(id) on delete cascade,
  aluno_id uuid not null references alunos(id) on delete cascade,
  status status_presenca not null,
  primary key (chamada_id, aluno_id)
);

create table consentimentos_lgpd (
  id uuid primary key default gen_random_uuid(),
  responsavel_id uuid not null references responsaveis(id) on delete cascade,
  versao_termo text not null,
  aceito_em timestamptz not null default now()
);

create index on equipe (user_id);
create index on responsaveis (user_id);
create index on alunos (escolinha_id);
create index on turmas (escolinha_id);
create index on turma_alunos (aluno_id);
create index on chamadas (escolinha_id, data);
create index on aluno_responsaveis (responsavel_id);

-- ---------------------------------------------------------------------------
-- Integridade entre escolinhas: ligações só dentro da mesma escolinha
-- ---------------------------------------------------------------------------
create or replace function checar_mesma_escolinha() returns trigger
language plpgsql as $$
declare a uuid; b uuid;
begin
  if tg_table_name = 'aluno_responsaveis' then
    select escolinha_id into a from alunos where id = new.aluno_id;
    select escolinha_id into b from responsaveis where id = new.responsavel_id;
  elsif tg_table_name = 'turma_alunos' then
    select escolinha_id into a from turmas where id = new.turma_id;
    select escolinha_id into b from alunos where id = new.aluno_id;
  elsif tg_table_name = 'turmas' then
    if new.treinador_id is null then return new; end if;
    a := new.escolinha_id;
    select escolinha_id into b from equipe where id = new.treinador_id;
  elsif tg_table_name = 'chamadas' then
    a := new.escolinha_id;
    select escolinha_id into b from turmas where id = new.turma_id;
  elsif tg_table_name = 'presencas' then
    select c.escolinha_id into a from chamadas c where c.id = new.chamada_id;
    select escolinha_id into b from alunos where id = new.aluno_id;
  end if;
  if a is distinct from b then
    raise exception 'Registros de escolinhas diferentes não podem ser ligados';
  end if;
  return new;
end $$;

create trigger t_mesma_escolinha before insert or update on aluno_responsaveis for each row execute function checar_mesma_escolinha();
create trigger t_mesma_escolinha before insert or update on turma_alunos for each row execute function checar_mesma_escolinha();
create trigger t_mesma_escolinha before insert or update on turmas for each row execute function checar_mesma_escolinha();
create trigger t_mesma_escolinha before insert or update on chamadas for each row execute function checar_mesma_escolinha();
create trigger t_mesma_escolinha before insert or update on presencas for each row execute function checar_mesma_escolinha();

-- ---------------------------------------------------------------------------
-- Categoria automática por ano de nascimento
-- Regra padrão: Sub-(idade que o aluno completa no ano + 1). Ex.: em 2027, nascido em 2017 = Sub-11.
-- O ajuste por escolinha permite seguir outra convenção de liga/federação.
-- ---------------------------------------------------------------------------
create or replace function categoria_de(nascimento date, ano_ref int default extract(year from current_date)::int, ajuste int default 0)
returns text language sql immutable as $$
  select 'Sub-' || (ano_ref - extract(year from nascimento)::int + 1 + ajuste)::text
$$;

create or replace view alunos_com_categoria with (security_invoker = true) as
  select a.*, categoria_de(a.data_nascimento, extract(year from current_date)::int, e.ajuste_categoria) as categoria
  from alunos a join escolinhas e on e.id = a.escolinha_id;

-- ---------------------------------------------------------------------------
-- Funções de acesso (security definer para não recursar nas políticas)
-- ---------------------------------------------------------------------------
create or replace function eh_super_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from super_admins where user_id = auth.uid())
$$;

create or replace function eh_admin(esc uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select eh_super_admin() or exists (
    select 1 from equipe where user_id = auth.uid() and escolinha_id = esc and papel = 'admin' and ativo)
$$;

create or replace function eh_equipe(esc uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select eh_super_admin() or exists (
    select 1 from equipe where user_id = auth.uid() and escolinha_id = esc and ativo)
$$;

create or replace function meus_alunos() returns setof uuid
language sql stable security definer set search_path = public as $$
  select ar.aluno_id from aluno_responsaveis ar
  join responsaveis r on r.id = ar.responsavel_id
  where r.user_id = auth.uid()
$$;

create or replace function turmas_dos_meus_alunos() returns setof uuid
language sql stable security definer set search_path = public as $$
  select ta.turma_id from turma_alunos ta where ta.aluno_id in (select meus_alunos())
$$;

create or replace function minhas_escolinhas() returns setof uuid
language sql stable security definer set search_path = public as $$
  select escolinha_id from equipe where user_id = auth.uid() and ativo
  union
  select escolinha_id from responsaveis where user_id = auth.uid()
$$;

-- Primeiro login: liga o usuário autenticado aos cadastros com o mesmo telefone.
create or replace function vincular_meu_telefone() returns void
language plpgsql security definer set search_path = public as $$
declare tel text := regexp_replace(coalesce(auth.jwt() ->> 'phone', ''), '\D', '', 'g');
begin
  if auth.uid() is null or tel = '' then return; end if;
  update equipe set user_id = auth.uid() where telefone = tel and user_id is null;
  update responsaveis set user_id = auth.uid() where telefone = tel and user_id is null;
end $$;

-- Chamada offline: grava a chamada inteira de uma vez (idempotente, a última versão vence).
create or replace function salvar_chamada(p_turma uuid, p_data date, p_presencas jsonb)
returns uuid language plpgsql security invoker set search_path = public as $$
declare v_esc uuid; v_id uuid;
begin
  select escolinha_id into v_esc from turmas where id = p_turma;
  if v_esc is null then raise exception 'Turma não encontrada'; end if;
  insert into chamadas (escolinha_id, turma_id, data, registrada_por)
    values (v_esc, p_turma, p_data, auth.uid())
  on conflict (turma_id, data) do update set registrada_por = excluded.registrada_por, atualizada_em = now()
  returning id into v_id;
  delete from presencas where chamada_id = v_id;
  insert into presencas (chamada_id, aluno_id, status)
    select v_id, (x ->> 'aluno_id')::uuid, (x ->> 'status')::status_presenca
    from jsonb_array_elements(p_presencas) x;
  return v_id;
end $$;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table escolinhas enable row level security;
alter table super_admins enable row level security;
alter table equipe enable row level security;
alter table responsaveis enable row level security;
alter table alunos enable row level security;
alter table aluno_responsaveis enable row level security;
alter table turmas enable row level security;
alter table turma_alunos enable row level security;
alter table chamadas enable row level security;
alter table presencas enable row level security;
alter table consentimentos_lgpd enable row level security;

-- escolinhas
create policy esc_ler on escolinhas for select using (eh_super_admin() or id in (select minhas_escolinhas()));
create policy esc_criar on escolinhas for insert with check (eh_super_admin());
create policy esc_editar on escolinhas for update using (eh_admin(id)) with check (eh_admin(id));
create policy esc_apagar on escolinhas for delete using (eh_super_admin());

-- super_admins: só leitura do próprio registro
create policy sa_ler on super_admins for select using (user_id = auth.uid());

-- equipe
create policy eq_ler on equipe for select using (eh_equipe(escolinha_id) or user_id = auth.uid());
create policy eq_gerir on equipe for all using (eh_admin(escolinha_id)) with check (eh_admin(escolinha_id));

-- responsaveis
create policy resp_ler on responsaveis for select using (eh_equipe(escolinha_id) or user_id = auth.uid());
create policy resp_gerir on responsaveis for all using (eh_admin(escolinha_id)) with check (eh_admin(escolinha_id));

-- alunos
create policy al_ler on alunos for select using (eh_equipe(escolinha_id) or id in (select meus_alunos()));
create policy al_gerir on alunos for all using (eh_admin(escolinha_id)) with check (eh_admin(escolinha_id));

-- aluno_responsaveis
create policy ar_ler on aluno_responsaveis for select using (
  exists (select 1 from alunos a where a.id = aluno_id and eh_equipe(a.escolinha_id)) or aluno_id in (select meus_alunos()));
create policy ar_gerir on aluno_responsaveis for all using (
  exists (select 1 from alunos a where a.id = aluno_id and eh_admin(a.escolinha_id)))
  with check (exists (select 1 from alunos a where a.id = aluno_id and eh_admin(a.escolinha_id)));

-- turmas
create policy tu_ler on turmas for select using (
  eh_equipe(escolinha_id) or id in (select turmas_dos_meus_alunos()));
create policy tu_gerir on turmas for all using (eh_admin(escolinha_id)) with check (eh_admin(escolinha_id));

-- turma_alunos
create policy ta_ler on turma_alunos for select using (
  exists (select 1 from turmas t where t.id = turma_id and eh_equipe(t.escolinha_id)) or aluno_id in (select meus_alunos()));
create policy ta_gerir on turma_alunos for all using (
  exists (select 1 from turmas t where t.id = turma_id and eh_admin(t.escolinha_id)))
  with check (exists (select 1 from turmas t where t.id = turma_id and eh_admin(t.escolinha_id)));

-- chamadas: equipe registra; responsável vê as dos filhos
create policy ch_ler on chamadas for select using (
  eh_equipe(escolinha_id) or turma_id in (select turmas_dos_meus_alunos()));
create policy ch_registrar on chamadas for insert with check (eh_equipe(escolinha_id));
create policy ch_editar on chamadas for update using (eh_equipe(escolinha_id)) with check (eh_equipe(escolinha_id));
create policy ch_apagar on chamadas for delete using (eh_admin(escolinha_id));

-- presencas
create policy pr_ler on presencas for select using (
  exists (select 1 from chamadas c where c.id = chamada_id and eh_equipe(c.escolinha_id)) or aluno_id in (select meus_alunos()));
create policy pr_registrar on presencas for all using (
  exists (select 1 from chamadas c where c.id = chamada_id and eh_equipe(c.escolinha_id)))
  with check (exists (select 1 from chamadas c where c.id = chamada_id and eh_equipe(c.escolinha_id)));

-- consentimentos: o próprio responsável registra e lê; admin lê
create policy lgpd_ler on consentimentos_lgpd for select using (
  exists (select 1 from responsaveis r where r.id = responsavel_id and (r.user_id = auth.uid() or eh_admin(r.escolinha_id))));
create policy lgpd_aceitar on consentimentos_lgpd for insert with check (
  exists (select 1 from responsaveis r where r.id = responsavel_id and r.user_id = auth.uid()));

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on all functions in schema public to authenticated;
