-- Rode no SQL Editor do Supabase depois da migração, trocando os valores.
-- Cria a escolinha piloto e o primeiro admin (que entra com este celular).
with e as (
  insert into escolinhas (nome, slug, esporte, cor_primaria, cor_secundaria, mensalidade_padrao, dia_vencimento,
                          cidade, whatsapp, instagram, landing_publica)
  values ('Nome da Escolinha', 'nome-da-escolinha', 'futebol', '#15803d', '#facc15', 100.00, 10,
          'Cidade/UF', '5548900000000', 'instagram_da_escola', true)
  returning id
)
insert into equipe (escolinha_id, papel, nome, telefone)
select id, 'admin', 'Valmir Gomes Junior', '5548900000000' from e;

-- Opcional: dar acesso de super admin à FloripaShort (depois do primeiro login do usuário)
-- insert into super_admins (user_id) select id from auth.users where phone = '5548991551822';
