# ApitoNaBase

Plataforma white-label de gestão para escolinhas e projetos esportivos de base (FloripaShort). Começa pelo futebol e serve para outros esportes. Next.js 15 + Supabase, hospedado no Cloudflare Workers.

Fase 2 (este código): alunos e responsáveis, categoria automática por ano de nascimento, turmas, equipe, chamada pelo celular com modo offline e área do responsável. Financeiro, convocação e lojinha vêm nas fases 3 e 4.

## Como rodar

1. Crie um projeto no [Supabase](https://supabase.com) (região São Paulo).
2. Em **Authentication > Providers > Phone**, ative o login por telefone e configure um provedor de SMS (Twilio, MessageBird, Vonage ou Textlocal). Sem isso o código de login não chega.
3. No **SQL Editor**, rode os arquivos de `supabase/migrations/` em ordem e depois `supabase/seed_primeira_escolinha.sql` com os dados reais.
4. Copie `.env.example` para `.env.local` e preencha a URL e a chave anon (Settings > API).
5. `npm install` e `npm run dev`.

## Deploy na Cloudflare (Workers)

O app roda no Cloudflare Workers com o adaptador [OpenNext](https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/). O Supabase continua sendo o banco.

**Pelo painel (deploy automático a cada push na `main`):**

1. No painel da Cloudflare, vá em **Workers & Pages > Create > Import a repository** e escolha `plataforma-escolinha`.
2. Build command: `npx opennextjs-cloudflare build`. Deploy command: `npx opennextjs-cloudflare deploy`.
3. Cadastre `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` **nos dois lugares**: em **Settings > Build > Variables and secrets** (o Next.js embute as variáveis `NEXT_PUBLIC_` no código do navegador durante o build) e em **Settings > Variables and Secrets** (usadas pelo servidor). Se faltarem, o app mostra a tela "Configuração pendente".
4. Opcional: para quem abre o endereço sem estar logado ver a landing de uma escolinha em vez do login, crie a variável `PAGINA_INICIAL_PUBLICA` com o valor `/<slug>` (ex.: `/feras-futsal`) em **Settings > Variables and Secrets**. Quem já está logado continua indo direto para o app.
5. Depois do primeiro deploy, adicione o domínio `apitonabase.floripashort.com.br` em **Settings > Domains & Routes > Custom domain**. Isso exige que a zona `floripashort.com.br` esteja na Cloudflare.

Todas as escolinhas usam o mesmo endereço: o app descobre a escolinha pelo celular de quem faz login, e a marca (logo e cores) muda conforme a escolinha.

**Pela linha de comando:** `npx wrangler login` e depois `npm run deploy`, com as variáveis no `.env.local`.

Para testar localmente no mesmo runtime da Cloudflare: `npm run preview`.

## Landing pública de cada escolinha

Cada escolinha tem uma página pública em `/<slug>` (ex.: `/feras-futsal`), com turmas, vagas, lista de espera e botão de WhatsApp. Não precisa mexer no código: tudo vem da tabela `escolinhas`.

- `landing_publica = true` liga a página (desligada, o endereço dá 404).
- `esporte` (`futebol`, `futsal`, `basquete`, `volei`, `handebol`, `outro`) ajusta os textos padrão.
- `whatsapp` (só dígitos, com 55), `instagram`, `cidade`, `endereco`, `razao_social`, `cnpj`, `logo_url`.
- `landing` (JSON, tudo opcional): `apelido` ("fera", "craque"), `hero_titulo`, `hero_destaque`, `hero_texto`, `ano_inscricoes`, `sem_fins_lucrativos`, `cores` (`fundo`, `destaque`, `destaque2`), `turmas`, `valores`, `faq`, `chamada_final`.
- Turmas: se a escolinha tiver turmas ativas cadastradas no app, a página mostra essas. Se não tiver, usa a lista escrita em `landing.turmas`.

O endereço antigo `/feras` continua funcionando e mostra a página da `feras-futsal`.

## Perfis

| Perfil | Entra em | Vê | Como ganha acesso |
| --- | --- | --- | --- |
| Superusuário (FloripaShort) | `/plataforma` | Todas as escolinhas, com a marca ApitoNaBase. Cria escolinhas, entra em qualquer uma como admin e autoriza pessoas (admin/treinador) em qualquer escolinha em `/plataforma/pessoas` | Linha em `super_admins` (não precisa estar na `equipe`) |
| Admin da escolinha | `/admin` | Tudo da própria escolinha | Cadastrado em Equipe com papel admin (o primeiro vem do painel da plataforma) |
| Treinador | `/treinador` | Chamada das turmas dele | Admin cadastra em Equipe; o acesso libera no primeiro login com o celular |
| Responsável | `/responsavel` | Só os próprios filhos | Cadastrado junto com o aluno; libera no primeiro login com o celular |

Uma pessoa pode ter mais de um perfil (ex.: treinador que também é pai de aluno, ou admin de duas escolinhas). Nesse caso ela escolhe em `/escolher-perfil` ao entrar e pode trocar pelo link "Trocar perfil" no cabeçalho. A escolha fica em cookie; o acesso é sempre conferido no banco pelas políticas RLS.

Para tornar alguém superusuário (depois do primeiro login dessa pessoa):

```sql
insert into super_admins (user_id) select id from auth.users where phone = '55DDDNUMERO';
```

## Regras importantes

- **Isolamento:** toda tabela tem `escolinha_id` e políticas RLS. Os testes em `supabase/tests/` cobrem isolamento entre escolinhas e entre pais.
- **Categoria:** `Sub-(idade que completa no ano + 1)`. Ex.: em 2027, nascido em 2017 = Sub-11. A coluna `escolinhas.ajuste_categoria` desloca a regra se a liga usar outra convenção.
- **Chamada offline:** a chamada fica salva no IndexedDB do celular e é enviada quando a conexão volta (`src/lib/fila-offline.ts`). A gravação é idempotente: a última versão da chamada do dia vence.

## Testes do banco

Com Postgres 15+ local:

```bash
createdb escolinha_test
psql -d escolinha_test -f supabase/tests/auth_stub.sql -f supabase/migrations/20261203000001_nucleo.sql -f supabase/tests/rls_test.sql
```
