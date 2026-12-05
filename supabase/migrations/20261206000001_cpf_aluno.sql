-- CPF do aluno (opcional). Usado em súmulas, inscrições em campeonatos e federação.
-- Guardado só com os 11 dígitos; único por escolinha.
alter table alunos add column if not exists cpf text check (cpf ~ '^[0-9]{11}$');
create unique index if not exists alunos_escolinha_cpf_unico on alunos (escolinha_id, cpf) where cpf is not null;
