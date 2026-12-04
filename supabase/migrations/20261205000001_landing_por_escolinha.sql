-- Landing pública por escolinha (/<slug>), lida do banco em vez de código fixo.
-- Uma escolinha nova ganha página própria preenchendo estas colunas; nada muda no código.

alter table escolinhas
  add column if not exists esporte text not null default 'futebol'
    check (esporte in ('futebol', 'futsal', 'basquete', 'volei', 'handebol', 'outro')),
  add column if not exists razao_social text,
  add column if not exists cidade text,
  add column if not exists endereco text,
  add column if not exists whatsapp text check (whatsapp is null or whatsapp ~ '^[0-9]{12,13}$'),
  add column if not exists instagram text,
  -- Liga/desliga a página pública. Desligada, /<slug> responde 404.
  add column if not exists landing_publica boolean not null default false,
  -- Textos e listas opcionais da landing. Chaves aceitas (todas opcionais):
  --   apelido ("fera", "craque"), hero_titulo, hero_destaque, hero_texto, ano_inscricoes,
  --   sem_fins_lucrativos (bool), cores {fundo, destaque, destaque2},
  --   turmas [{categoria, nascidos, dias, horario}] (usado só se não houver turmas ativas cadastradas),
  --   valores [{titulo, texto}], faq [{p, r}], chamada_final.
  -- O que faltar é preenchido com textos padrão do esporte (src/lib/landing.ts).
  add column if not exists landing jsonb not null default '{}'::jsonb;

-- Dados públicos da landing. Expõe só o que já aparece na página, e só se landing_publica.
create or replace function escolinha_publica(p_slug text)
returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'nome', e.nome,
    'slug', e.slug,
    'esporte', e.esporte,
    'razao_social', e.razao_social,
    'cnpj', e.cnpj,
    'cidade', e.cidade,
    'endereco', e.endereco,
    'whatsapp', e.whatsapp,
    'instagram', e.instagram,
    'logo_url', e.logo_url,
    'cor_primaria', e.cor_primaria,
    'cor_secundaria', e.cor_secundaria,
    'ajuste_categoria', e.ajuste_categoria,
    'landing', e.landing,
    'turmas', coalesce((
      select jsonb_agg(jsonb_build_object(
               'nome', t.nome,
               'categoria', t.categoria,
               'dias_semana', t.dias_semana,
               'inicio', to_char(t.horario_inicio, 'HH24:MI'),
               'fim', to_char(t.horario_fim, 'HH24:MI'),
               'local', t.local
             ) order by t.categoria nulls last, t.nome)
      from turmas t where t.escolinha_id = e.id and t.ativa
    ), '[]'::jsonb)
  )
  from escolinhas e
  where e.slug = p_slug and e.landing_publica
$$;

grant execute on function escolinha_publica(text) to anon, authenticated;

-- Feras Futsal: leva para o banco o conteúdo que estava fixo em src/app/feras/page.tsx.
-- Não faz nada se a escolinha ainda não existir com este slug.
update escolinhas set
  esporte = 'futsal',
  razao_social = coalesce(razao_social, 'Feras Futsal (Associação Privada)'),
  cnpj = coalesce(cnpj, '60.289.153/0001-22'),
  cidade = coalesce(cidade, 'Rio Negrinho/SC'),
  endereco = coalesce(endereco, 'Rua Alberto José Trouche, 239, Pinheirinho, CEP 89296-090'),
  whatsapp = coalesce(whatsapp, '5547991390702'),
  instagram = coalesce(instagram, 'ferasfutsalrn'),
  logo_url = coalesce(logo_url, '/brand/feras-futsal-logo.webp'),
  landing_publica = true,
  landing = '{
    "apelido": "fera",
    "hero_titulo": "Aqui nascem",
    "hero_destaque": "os feras.",
    "hero_texto": "Futsal infantil com treino de verdade, valores de verdade e muita bola no pé. Seu filho joga, aprende a ser time e volta pra casa querendo o próximo treino.",
    "ano_inscricoes": 2027,
    "sem_fins_lucrativos": true,
    "cores": {"fundo": "#0b0b0b", "destaque": "#ffcc00", "destaque2": "#e9a82b"},
    "turmas": [
      {"categoria": "Sub-7", "nascidos": "2020 e 2021", "dias": "Terça e quinta", "horario": "17h às 18h"},
      {"categoria": "Sub-9", "nascidos": "2018 e 2019", "dias": "Terça e quinta", "horario": "18h às 19h"},
      {"categoria": "Sub-11", "nascidos": "2016 e 2017", "dias": "Segunda e quarta", "horario": "17h às 18h30"},
      {"categoria": "Sub-13", "nascidos": "2014 e 2015", "dias": "Segunda e quarta", "horario": "18h30 às 20h"},
      {"categoria": "Sub-15", "nascidos": "2012 e 2013", "dias": "Sexta e sábado", "horario": "Consulte"}
    ]
  }'::jsonb || landing
where slug = 'feras-futsal';
