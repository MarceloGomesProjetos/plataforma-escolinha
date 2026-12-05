# ApitoNaBase

Plataforma white-label de gestão para escolinhas e projetos esportivos de base (FloripaShort). Começa pelo futebol e serve para outros esportes. Next.js 15 + Supabase, hospedado no Cloudflare Workers.

Pronto hoje: login por código no e-mail, perfis (superusuário, admin, treinador, responsável), painel da plataforma para várias escolinhas, alunos e responsáveis (com CPF), importação de alunos por planilha, categoria automática por ano de nascimento, turmas, equipe, chamada pelo celular com modo offline, área do responsável, landing pública de cada escolinha com lista de espera, mensalidades com Pix pelo Asaas (baixa automática, baixa em dinheiro, inadimplência). Convocação e lojinha vêm na fase 4.

No ar em https://apitonabase.floripashort.com.br (piloto: Feras Futsal).

## Como rodar

1. Crie um projeto no [Supabase](https://supabase.com) (região São Paulo).
2. Configure o login por e-mail (próxima seção). Sem SMTP próprio o código só chega para quem é do time do projeto no Supabase.
3. No **SQL Editor**, rode os arquivos de `supabase/migrations/` em ordem e depois `supabase/seed_primeira_escolinha.sql` com os dados reais.
4. Crie `.env.local` com `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Settings > API).
5. `npm install` e `npm run dev`.

## Login por código no e-mail

A pessoa digita o e-mail e recebe um código de 6 dígitos (Supabase email OTP). Não tem custo: o envio sai pelo SMTP do [Resend](https://resend.com) no plano grátis (3.000 e-mails/mês, 100/dia). Passo a passo completo em `supabase/LOGIN_EMAIL.md`. Resumo da configuração atual:

- **Resend:** domínio `apitonabase.floripashort.com.br` verificado; API key com permissão "Sending access" só para esse domínio.
- **Supabase > Authentication > Emails > SMTP Settings:** host `smtp.resend.com`, porta `465`, usuário **`resend`** (sempre essa palavra), senha = API key do Resend (`re_...`), remetente `nao-responda@apitonabase.floripashort.com.br`, nome `ApitoNaBase`.
- **Templates "Confirm signup" e "Magic link":** usam `{{ .Token }}` (modelo em `supabase/templates/codigo-de-acesso.html`). O primeiro login de alguém usa o "Confirm signup".
- **Email OTP Length** = 6, **Email OTP Expiration** = 600 s, **Site URL** = `https://apitonabase.floripashort.com.br`, limite de e-mails por hora em Rate Limits ajustado antes de liberar para os pais.

No primeiro login, `vincular_meu_login()` liga a conta aos cadastros (equipe ou responsáveis) com o mesmo e-mail ou celular. O login por celular continua no código, desligado: liga com `NEXT_PUBLIC_LOGIN_CELULAR=1` no build quando houver envio barato (plano: WhatsApp direto pela Meta).

## Deploy na Cloudflare (Workers)

O app roda no Cloudflare Workers com o adaptador [OpenNext](https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/). O Supabase continua sendo o banco.

**Pelo painel (deploy automático a cada merge na `main`, Workers Builds):**

1. No painel da Cloudflare, vá em **Workers & Pages > Create > Import a repository** e escolha `plataforma-escolinha`.
2. Build command: `npx opennextjs-cloudflare build`. Deploy command: `npx opennextjs-cloudflare deploy`.
3. Cadastre `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` **nos dois lugares**: em **Settings > Build > Variables and secrets** (o Next.js embute as variáveis `NEXT_PUBLIC_` no código do navegador durante o build) e em **Settings > Variables and Secrets** (usadas pelo servidor). Se faltarem, o app mostra a tela "Configuração pendente".
4. Opcional: para quem abre o endereço sem estar logado ver a landing de uma escolinha em vez do login, crie a variável `PAGINA_INICIAL_PUBLICA` com o valor `/<slug>` (ex.: `/feras-futsal`) em **Settings > Variables and Secrets**. Quem já está logado continua indo direto para o app.
5. Depois do primeiro deploy, adicione o domínio `apitonabase.floripashort.com.br` em **Settings > Domains & Routes > Custom domain**. Isso exige que a zona `floripashort.com.br` esteja na Cloudflare.

Hoje o Worker se chama **`apitonabase`** e é dono do domínio acima. Depois do merge, o deploy entra em até ~7 minutos. Para conferir qual versão está no ar, abra `https://apitonabase.floripashort.com.br/versao.txt` (ou veja o rodapé da tela de login). A cada PR que vale conferir, atualize `public/versao.txt` e o texto do rodapé em `src/components/tela-plataforma.tsx`.

Todas as escolinhas usam o mesmo endereço: o app descobre a escolinha pelo e-mail de quem faz login, e a marca (logo e cores) muda conforme a escolinha.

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

**Lista de espera:** `escolinhas.capacidade` (padrão 80) define as vagas; a página mostra quantas sobram contando os alunos ativos. Quando lota, o formulário vira lista de espera por ordem de chegada (com consentimento LGPD). O admin acompanha em **Admin > Lista de espera**, chama a família pelo WhatsApp e marca como chamado, matriculado ou desistiu.

## Mensalidades (Pix pelo Asaas)

Cada escolinha cobra pela própria conta Asaas (subconta no CNPJ dela, criada em Plataforma > Financeiro). O app gera a mensalidade do mês por aluno com Pix (QR + copia e cola), dá baixa sozinho pelo webhook `/api/asaas/webhook` (cadastrado automaticamente em cada conta) e permite baixa manual em dinheiro. Taxa da plataforma por split para a carteira da FloripaShort, configurável por escolinha. Variáveis do Worker: `ASAAS_API_KEY`, `ASAAS_WALLET_ID`, `ASAAS_AMBIENTE` e `SUPABASE_SERVICE_ROLE_KEY`. Detalhes e teste no sandbox em `supabase/FINANCEIRO_ASAAS.md`.

## Alunos

- Cadastro com nome, nascimento, CPF (opcional, validado e único na escolinha), observações de saúde e até dois responsáveis. O e-mail do responsável é o que ele usa para entrar no app.
- **Admin > Alunos > Importar:** planilha CSV com `nome;data_nascimento;responsavel;telefone;email;observacoes_saude` (datas dd/mm/aaaa). O filtro "Só sem responsável" mostra quem ainda falta completar.

## Perfis

| Perfil | Entra em | Vê | Como ganha acesso |
| --- | --- | --- | --- |
| Superusuário (FloripaShort) | `/plataforma` | Todas as escolinhas, com a marca ApitoNaBase. Cria escolinhas, entra em qualquer uma como admin e autoriza pessoas (admin/treinador) em qualquer escolinha em `/plataforma/pessoas` | Linha em `super_admins` (não precisa estar na `equipe`) |
| Admin da escolinha | `/admin` | Tudo da própria escolinha | Cadastrado em Equipe com papel admin (o primeiro vem do painel da plataforma) |
| Treinador | `/treinador` | Chamada das turmas dele | Admin cadastra em Equipe com o e-mail; o acesso libera no primeiro login com esse e-mail |
| Responsável | `/responsavel` | Só os próprios filhos | Cadastrado junto com o aluno (com e-mail); libera no primeiro login com esse e-mail |

Uma pessoa pode ter mais de um perfil (ex.: treinador que também é pai de aluno, ou admin de duas escolinhas). Nesse caso ela escolhe em `/escolher-perfil` ao entrar e pode trocar pelo link "Trocar perfil" no cabeçalho. A escolha fica em cookie; o acesso é sempre conferido no banco pelas políticas RLS.

Quem foi cadastrado antes do login por e-mail (só com celular) ganha um campo "E-mail para entrar" em Admin > Equipe e em Plataforma > Pessoas.

Para tornar alguém superusuário (depois do primeiro login dessa pessoa):

```sql
insert into super_admins (user_id) select id from auth.users where email = 'pessoa@exemplo.com';
```

## Regras importantes

- **Isolamento:** toda tabela tem `escolinha_id` e políticas RLS. Os testes em `supabase/tests/` cobrem isolamento entre escolinhas e entre pais.
- **Categoria:** `Sub-(idade que completa no ano + 1)`. Ex.: em 2027, nascido em 2017 = Sub-11. A coluna `escolinhas.ajuste_categoria` desloca a regra se a liga usar outra convenção.
- **Chamada offline:** a chamada fica salva no IndexedDB do celular e é enviada quando a conexão volta (`src/lib/fila-offline.ts`). A gravação é idempotente: a última versão da chamada do dia vence.

## Testes do banco

Com Postgres 15+ local:

```bash
createdb escolinha_test
cat supabase/tests/auth_stub.sql supabase/migrations/*.sql supabase/tests/rls_test.sql | psql -d escolinha_test -v ON_ERROR_STOP=1
```
