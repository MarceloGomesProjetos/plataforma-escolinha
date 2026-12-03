export type Escolinha = {
  id: string;
  nome: string;
  slug: string;
  logo_url: string | null;
  cor_primaria: string;
  cor_secundaria: string;
  ajuste_categoria: number;
};

export type Papel = "super_admin" | "admin" | "treinador" | "responsavel";

export type Aluno = {
  id: string;
  escolinha_id: string;
  nome: string;
  data_nascimento: string;
  categoria: string;
  foto_url: string | null;
  observacoes_saude: string | null;
  desconto_percentual: number;
  ativo: boolean;
};

export type Turma = {
  id: string;
  escolinha_id: string;
  nome: string;
  categoria: string | null;
  dias_semana: number[];
  horario_inicio: string | null;
  horario_fim: string | null;
  local: string | null;
  treinador_id: string | null;
  ativa: boolean;
};

export type StatusPresenca = "presente" | "ausente" | "justificado";
