\set ON_ERROR_STOP 1
-- Duas escolinhas, admin, treinador e responsável; verifica isolamento.
insert into auth.users values
 ('00000000-0000-0000-0000-00000000000a','5548900000001'),
 ('00000000-0000-0000-0000-00000000000b','5548900000002'),
 ('00000000-0000-0000-0000-00000000000c','5548900000003'),
 ('00000000-0000-0000-0000-00000000000d','5548900000004');
insert into escolinhas (id,nome,slug) values
 ('10000000-0000-0000-0000-000000000001','Escolinha A','escolinha-a'),
 ('10000000-0000-0000-0000-000000000002','Escolinha B','escolinha-b');
insert into equipe (escolinha_id,papel,nome,telefone,email) values
 ('10000000-0000-0000-0000-000000000001','admin','Admin A','5548900000001',null),
 ('10000000-0000-0000-0000-000000000001','treinador','Treinador A',null,' Treinador@A.com '),
 ('10000000-0000-0000-0000-000000000002','admin','Admin B','5548900000004',null);
insert into responsaveis (id,escolinha_id,nome,telefone,email) values
 ('20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','Mãe 1','5548900000003','Mae1@X.com');

-- Equipe sem e-mail e sem celular deve falhar
do $$ begin
  begin insert into equipe (escolinha_id,papel,nome) values ('10000000-0000-0000-0000-000000000001','treinador','Sem contato');
    raise exception 'FALHOU: equipe sem contato aceita';
  exception when check_violation then null; end;
end $$;
insert into alunos (id,escolinha_id,nome,data_nascimento) values
 ('30000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','Filho 1','2017-05-01'),
 ('30000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000001','Outro aluno','2015-02-01'),
 ('30000000-0000-0000-0000-000000000003','10000000-0000-0000-0000-000000000002','Aluno B','2016-01-01');
insert into aluno_responsaveis values ('30000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','mãe',true);
insert into turmas (id,escolinha_id,nome,dias_semana) values ('40000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','Sub-11 terça',array[2]::smallint[]);
insert into turma_alunos values ('40000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000001'),('40000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000002');

-- Integridade: ligar aluno da B em turma da A deve falhar
do $$ begin
  begin insert into turma_alunos values ('40000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000003');
    raise exception 'FALHOU: ligação entre escolinhas aceita';
  exception when raise_exception then if sqlerrm like 'FALHOU%' then raise; end if; end;
end $$;

-- Categoria
select categoria_de('2017-05-01', 2027) = 'Sub-11' as categoria_ok \gset
\if :categoria_ok \echo 'ok categoria' \else \echo 'FALHOU categoria' \quit \endif

set role authenticated;

-- Cada usuário faz o primeiro login e vincula o telefone
create or replace function pg_temp.como(uid text, phone text) returns void language plpgsql as $$ begin
  perform set_config('request.jwt.claim.sub', uid, false);
  perform set_config('request.jwt.claims', json_build_object('sub',uid,'phone',phone)::text, false);
end $$;
create or replace function pg_temp.como_email(uid text, email text) returns void language plpgsql as $$ begin
  perform set_config('request.jwt.claim.sub', uid, false);
  perform set_config('request.jwt.claims', json_build_object('sub',uid,'email',email)::text, false);
end $$;
-- Admin A e Admin B entram pelo celular; Treinador A e Mãe 1 pelo e-mail
select pg_temp.como('00000000-0000-0000-0000-00000000000a','5548900000001'); select vincular_meu_login();
select pg_temp.como_email('00000000-0000-0000-0000-00000000000b','treinador@a.com'); select vincular_meu_login();
select pg_temp.como_email('00000000-0000-0000-0000-00000000000c','mae1@x.com'); select vincular_meu_telefone();
select pg_temp.como('00000000-0000-0000-0000-00000000000d','5548900000004'); select vincular_meu_login();

-- Admin A vê 2 alunos (não vê o da B)
select pg_temp.como('00000000-0000-0000-0000-00000000000a','5548900000001');
select count(*) = 2 as ok from alunos \gset
\if :ok \echo 'ok admin A vê só seus alunos' \else \echo 'FALHOU admin A' \quit \endif

-- Treinador A faz chamada
select pg_temp.como('00000000-0000-0000-0000-00000000000b','5548900000002');
select salvar_chamada('40000000-0000-0000-0000-000000000001','2027-02-09',
  '[{"aluno_id":"30000000-0000-0000-0000-000000000001","status":"presente"},{"aluno_id":"30000000-0000-0000-0000-000000000002","status":"ausente"}]');
-- repetir (offline sync) não duplica
select salvar_chamada('40000000-0000-0000-0000-000000000001','2027-02-09',
  '[{"aluno_id":"30000000-0000-0000-0000-000000000001","status":"justificado"},{"aluno_id":"30000000-0000-0000-0000-000000000002","status":"ausente"}]');
select count(*) = 2 as ok from presencas \gset
\if :ok \echo 'ok chamada idempotente' \else \echo 'FALHOU chamada' \quit \endif
-- Treinador não consegue criar aluno
do $$ begin
  begin insert into alunos (escolinha_id,nome,data_nascimento) values ('10000000-0000-0000-0000-000000000001','X','2018-01-01');
    raise exception 'FALHOU: treinador criou aluno';
  exception when insufficient_privilege then null; end;
end $$;
\echo 'ok treinador não cria aluno'

-- Responsável vê só o próprio filho e a presença dele
select pg_temp.como('00000000-0000-0000-0000-00000000000c','5548900000003');
select count(*) = 1 as ok from alunos \gset
\if :ok \echo 'ok responsável vê só o filho' \else \echo 'FALHOU responsável alunos' \quit \endif
select count(*) = 1 as ok from presencas \gset
\if :ok \echo 'ok responsável vê só a presença do filho' \else \echo 'FALHOU responsável presenças' \quit \endif
select count(*) = 0 as ok from responsaveis where user_id <> auth.uid() \gset
\if :ok \echo 'ok responsável não vê outros pais' \else \echo 'FALHOU responsável' \quit \endif

-- Admin B não vê nada da A
select pg_temp.como('00000000-0000-0000-0000-00000000000d','5548900000004');
select (select count(*) from alunos) = 1 and (select count(*) from turmas) = 0 and (select count(*) from chamadas) = 0 as ok \gset
\if :ok \echo 'ok escolinha B isolada' \else \echo 'FALHOU isolamento B' \quit \endif

-- Financeiro: mensalidades
select pg_temp.como('00000000-0000-0000-0000-00000000000a','5548900000001');
insert into cobrancas (escolinha_id,aluno_id,competencia,valor,vencimento) values
 ('10000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000001','2027-02-01',120,'2027-02-10'),
 ('10000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000002','2027-02-01',120,'2027-02-10');
\echo 'ok admin gera mensalidades'
do $$ begin
  begin insert into cobrancas (escolinha_id,aluno_id,competencia,valor,vencimento) values
    ('10000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000001','2027-02-01',120,'2027-02-10');
    raise exception 'FALHOU: mensalidade duplicada no mês';
  exception when unique_violation then null; end;
end $$;
\echo 'ok uma mensalidade por aluno por mês'
do $$ begin
  begin insert into cobrancas (escolinha_id,aluno_id,competencia,valor,vencimento) values
    ('10000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000003','2027-02-01',120,'2027-02-10');
    raise exception 'FALHOU: cobrança com aluno de outra escolinha';
  exception when raise_exception then if sqlerrm like 'FALHOU%' then raise; end if; end;
end $$;
\echo 'ok cobrança não mistura escolinhas'
do $$ begin
  begin perform 1 from asaas_credenciais;
    raise exception 'FALHOU: admin leu credenciais do Asaas';
  exception when insufficient_privilege then null; end;
end $$;
\echo 'ok credenciais do Asaas invisíveis'
do $$ begin
  begin insert into financeiro_config (escolinha_id, split_valor) values ('10000000-0000-0000-0000-000000000001', 0);
    raise exception 'FALHOU: admin mudou a taxa da plataforma';
  exception when insufficient_privilege then null; end;
end $$;
\echo 'ok só o superusuário mexe na taxa'
select pg_temp.como('00000000-0000-0000-0000-00000000000b','5548900000002');
select count(*) = 0 as ok from cobrancas \gset
\if :ok \echo 'ok treinador não vê mensalidades' \else \echo 'FALHOU treinador mensalidades' \quit \endif
select pg_temp.como('00000000-0000-0000-0000-00000000000c','5548900000003');
select count(*) = 1 as ok from cobrancas \gset
\if :ok \echo 'ok responsável vê só a mensalidade do filho' \else \echo 'FALHOU responsável mensalidades' \quit \endif
update cobrancas set status = 'pago';
select count(*) = 0 as ok from cobrancas where status = 'pago' \gset
\if :ok \echo 'ok responsável não dá baixa' \else \echo 'FALHOU responsável deu baixa' \quit \endif
select pg_temp.como('00000000-0000-0000-0000-00000000000d','5548900000004');
select count(*) = 0 as ok from cobrancas \gset
\if :ok \echo 'ok mensalidades isoladas da escolinha B' \else \echo 'FALHOU isolamento mensalidades' \quit \endif

-- Anônimo não vê nada
select pg_temp.como('','');
select count(*) = 0 as ok from alunos \gset
\if :ok \echo 'ok anônimo sem acesso' \else \echo 'FALHOU anônimo' \quit \endif
\echo 'TODOS OS TESTES PASSARAM'
