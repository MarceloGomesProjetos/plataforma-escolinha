-- Login por código no e-mail (Supabase email OTP), sem custo de SMS.
-- O login por celular continua possível (WhatsApp/SMS no futuro): o vínculo aceita os dois.

-- Equipe passa a ter e-mail; o celular fica opcional, mas é preciso ao menos um dos dois.
alter table equipe add column if not exists email text;
alter table equipe alter column telefone drop not null;
alter table equipe drop constraint if exists equipe_contato_check;
alter table equipe add constraint equipe_contato_check check (telefone is not null or email is not null);
create unique index if not exists equipe_escolinha_email_unico on equipe (escolinha_id, lower(email)) where email is not null;

-- E-mails sempre guardados em minúsculas, sem espaços
create or replace function normalizar_email_trg() returns trigger language plpgsql as $$
begin
  new.email := nullif(lower(trim(new.email)), '');
  return new;
end $$;
drop trigger if exists equipe_normalizar_email on equipe;
create trigger equipe_normalizar_email before insert or update of email on equipe
  for each row execute function normalizar_email_trg();
drop trigger if exists responsaveis_normalizar_email on responsaveis;
create trigger responsaveis_normalizar_email before insert or update of email on responsaveis
  for each row execute function normalizar_email_trg();
update responsaveis set email = email where email is not null;
create index if not exists responsaveis_email_idx on responsaveis (lower(email)) where email is not null;

-- Vincula o usuário logado aos cadastros com o mesmo e-mail ou celular.
create or replace function vincular_meu_login() returns void
language plpgsql security definer set search_path = public as $$
declare
  tel text := regexp_replace(coalesce(auth.jwt() ->> 'phone', ''), '\D', '', 'g');
  mail text := lower(trim(coalesce(auth.jwt() ->> 'email', '')));
begin
  if auth.uid() is null then return; end if;
  if mail <> '' then
    update equipe set user_id = auth.uid() where email = mail and user_id is null;
    update responsaveis set user_id = auth.uid() where email = mail and user_id is null;
  end if;
  if tel <> '' then
    update equipe set user_id = auth.uid() where telefone = tel and user_id is null;
    update responsaveis set user_id = auth.uid() where telefone = tel and user_id is null;
  end if;
end $$;

-- Nome antigo continua funcionando (app em produção durante o deploy)
create or replace function vincular_meu_telefone() returns void
language sql security definer set search_path = public as $$ select vincular_meu_login(); $$;

revoke all on function vincular_meu_login() from public, anon;
grant execute on function vincular_meu_login() to authenticated;
