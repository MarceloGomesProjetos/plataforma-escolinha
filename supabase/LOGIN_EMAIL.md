# Login por código no e-mail

O app entra com um código enviado por e-mail (Supabase email OTP). O login por celular segue no código,
desligado: para ligar de novo (ex.: WhatsApp via Meta), defina `NEXT_PUBLIC_LOGIN_CELULAR=1` no build.

## Configuração no Supabase (uma vez)

1. **Banco:** rode `migrations/20261207000001_login_por_email.sql` no SQL Editor.
2. **SMTP próprio (obrigatório):** o SMTP embutido do Supabase só entrega para membros do time do projeto.
   Crie conta no Resend (plano grátis), verifique um domínio (ex.: `apitonabase.com.br`), gere uma API key e preencha
   em Authentication > Emails > SMTP Settings: host `smtp.resend.com`, porta `465`, usuário `resend`,
   senha = API key, remetente `nao-responda@<domínio>`, nome `ApitoNaBase`.
3. **Modelos de e-mail:** cole `templates/codigo-de-acesso.html` nos modelos **Magic link** e **Confirm signup**
   (o primeiro login de alguém usa o Confirm signup). Sem `{{ .Token }}` o e-mail chega com link em vez de código.
4. **Limite de envio:** com SMTP próprio o Supabase começa em 30 e-mails/hora (Authentication > Rate Limits).
   Suba para ~100/hora antes de liberar para os pais.
5. **Tamanho do código:** Authentication > Providers > Email > Email OTP Length = 6.

## Como as pessoas ganham acesso

- Equipe (admin/treinador): cadastrada pelo e-mail em Admin > Equipe ou em Plataforma > Pessoas.
- Responsáveis: pelo e-mail no cadastro do aluno.
- No primeiro login, `vincular_meu_login()` liga o usuário aos cadastros com o mesmo e-mail (ou celular).
