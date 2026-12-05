-- Fase 3: financeiro. Mensalidade mensal por aluno com Pix dinâmico (Asaas), baixa automática
-- por webhook, baixa manual em dinheiro e visão de inadimplência.
-- Cada escolinha cobra pela própria conta Asaas (subconta criada pela FloripaShort ou conta já existente).

-- ---------------------------------------------------------------------------
-- Configuração financeira por escolinha (o admin lê; só o superusuário altera)
-- ---------------------------------------------------------------------------
create table if not exists financeiro_config (
  escolinha_id uuid primary key references escolinhas(id) on delete cascade,
  -- desligado: sem Asaas (só baixa manual) | ativo: cobranças saem com Pix
  asaas_status text not null default 'desligado' check (asaas_status in ('desligado', 'ativo')),
  asaas_conta_id text,
  asaas_wallet_id text,
  asaas_email text,
  -- Taxa da plataforma (split para a carteira da FloripaShort, variável ASAAS_WALLET_ID). 0 = sem split.
  split_tipo text not null default 'percentual' check (split_tipo in ('percentual', 'fixo')),
  split_valor numeric(10,2) not null default 0 check (split_valor >= 0),
  atualizado_em timestamptz not null default now(),
  check (split_tipo <> 'percentual' or split_valor <= 50)
);

-- Credenciais Asaas da escolinha. Ninguém lê pelo app logado: só o servidor, com a service role.
create table if not exists asaas_credenciais (
  escolinha_id uuid primary key references escolinhas(id) on delete cascade,
  api_key text not null,
  webhook_token text not null unique,
  criado_em timestamptz not null default now()
);

-- Clientes já criados no Asaas (um por CPF em cada conta), para não duplicar.
create table if not exists asaas_clientes (
  escolinha_id uuid not null references escolinhas(id) on delete cascade,
  cpf_cnpj text not null,
  customer_id text not null,
  primary key (escolinha_id, cpf_cnpj)
);

-- ---------------------------------------------------------------------------
-- Cobranças (mensalidades)
-- ---------------------------------------------------------------------------
create table if not exists cobrancas (
  id uuid primary key default gen_random_uuid(),
  escolinha_id uuid not null references escolinhas(id) on delete cascade,
  aluno_id uuid not null references alunos(id) on delete cascade,
  responsavel_id uuid references responsaveis(id) on delete set null,
  -- Mês de referência, sempre no dia 1 (ex.: 2027-02-01)
  competencia date not null check (extract(day from competencia) = 1),
  descricao text,
  valor numeric(10,2) not null check (valor > 0),
  vencimento date not null,
  -- pendente | pago | cancelado | estornado. "Em atraso" = pendente com vencimento no passado.
  status text not null default 'pendente' check (status in ('pendente', 'pago', 'cancelado', 'estornado')),
  forma_pagamento text check (forma_pagamento in ('pix', 'dinheiro', 'outro')),
  pago_em timestamptz,
  valor_pago numeric(10,2),
  valor_liquido numeric(10,2),
  baixa_por uuid references auth.users(id) on delete set null,
  asaas_payment_id text unique,
  asaas_fatura_url text,
  pix_copia_cola text,
  pix_qr_base64 text,
  pix_expira_em timestamptz,
  erro_asaas text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- Uma mensalidade por aluno por mês (cancelada não conta)
create unique index if not exists cobrancas_aluno_mes on cobrancas (aluno_id, competencia) where status <> 'cancelado';
create index if not exists cobrancas_esc_comp on cobrancas (escolinha_id, competencia);
create index if not exists cobrancas_esc_status on cobrancas (escolinha_id, status, vencimento);

create or replace function checar_cobranca() returns trigger
language plpgsql as $$
begin
  if (select escolinha_id from alunos where id = new.aluno_id) is distinct from new.escolinha_id then
    raise exception 'Aluno de outra escolinha';
  end if;
  if new.responsavel_id is not null
     and (select escolinha_id from responsaveis where id = new.responsavel_id) is distinct from new.escolinha_id then
    raise exception 'Responsável de outra escolinha';
  end if;
  new.atualizado_em := now();
  return new;
end $$;
drop trigger if exists t_checar_cobranca on cobrancas;
create trigger t_checar_cobranca before insert or update on cobrancas for each row execute function checar_cobranca();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table financeiro_config enable row level security;
alter table asaas_credenciais enable row level security;
alter table asaas_clientes enable row level security;
alter table cobrancas enable row level security;

drop policy if exists fin_ler on financeiro_config;
drop policy if exists fin_gerir on financeiro_config;
create policy fin_ler on financeiro_config for select using (eh_admin(escolinha_id));
create policy fin_gerir on financeiro_config for all using (eh_super_admin()) with check (eh_super_admin());

-- asaas_credenciais e asaas_clientes: sem políticas e sem grants = invisíveis para anon/authenticated.
revoke all on asaas_credenciais from anon, authenticated;
revoke all on asaas_clientes from anon, authenticated;

drop policy if exists cob_ler on cobrancas;
drop policy if exists cob_gerir on cobrancas;
-- Admin vê e mexe em tudo da escolinha; responsável só vê as dos filhos. Treinador não vê.
create policy cob_ler on cobrancas for select using (eh_admin(escolinha_id) or aluno_id in (select meus_alunos()));
create policy cob_gerir on cobrancas for all using (eh_admin(escolinha_id)) with check (eh_admin(escolinha_id));

grant select, insert, update, delete on financeiro_config, cobrancas to authenticated;
grant all on financeiro_config, asaas_credenciais, asaas_clientes, cobrancas to service_role;
