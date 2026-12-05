"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirPapel } from "@/lib/contexto";
import { criarClienteServidor } from "@/lib/supabase/server";
import { normalizarTelefone } from "@/lib/telefone";
import { cpfValido, limparCpf } from "@/lib/cpf";

const erroAluno = (m: string) =>
  new Error(m.includes("alunos_escolinha_cpf_unico") ? "Já existe outro aluno com este CPF." : m);

export type EstadoForm = { erro?: string; ok?: string } | undefined;

type RespEntrada = { nome: string; telefone: string; email?: string; cpf?: string; parentesco?: string };

/** Acha um responsável pelo telefone na escolinha ou cria; devolve o id. */
async function garantirResponsavel(escolinhaId: string, r: RespEntrada) {
  const supabase = await criarClienteServidor();
  const tel = normalizarTelefone(r.telefone);
  if (!tel) throw new Error(`Telefone inválido: ${r.telefone}`);
  const { data: existente } = await supabase
    .from("responsaveis").select("id").eq("escolinha_id", escolinhaId).eq("telefone", tel).maybeSingle();
  if (existente) {
    await supabase.from("responsaveis").update({ nome: r.nome, email: r.email || null, cpf: r.cpf || null }).eq("id", existente.id);
    return existente.id as string;
  }
  const { data, error } = await supabase
    .from("responsaveis")
    .insert({ escolinha_id: escolinhaId, nome: r.nome, telefone: tel, email: r.email || null, cpf: r.cpf || null })
    .select("id").single();
  if (error) throw new Error(error.message);
  return data.id as string;
}

function lerResponsaveis(form: FormData): RespEntrada[] {
  const lista: RespEntrada[] = [];
  for (const i of [1, 2]) {
    const nome = String(form.get(`resp${i}_nome`) ?? "").trim();
    const telefone = String(form.get(`resp${i}_telefone`) ?? "").trim();
    if (!nome && !telefone) continue;
    lista.push({
      nome, telefone,
      email: String(form.get(`resp${i}_email`) ?? "").trim(),
      cpf: String(form.get(`resp${i}_cpf`) ?? "").trim(),
      parentesco: String(form.get(`resp${i}_parentesco`) ?? "").trim(),
    });
  }
  return lista;
}

export async function salvarAluno(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const ctx = await exigirPapel("admin");
  const supabase = await criarClienteServidor();
  const id = String(form.get("id") ?? "") || null;
  const nome = String(form.get("nome") ?? "").trim();
  const nascimento = String(form.get("data_nascimento") ?? "");
  if (!nome || !nascimento) return { erro: "Preencha nome e data de nascimento." };

  const cpf = limparCpf(String(form.get("cpf") ?? ""));
  if (cpf && !cpfValido(cpf)) return { erro: "CPF do aluno inválido. Confira os números ou deixe em branco." };

  const responsaveis = lerResponsaveis(form);
  if (responsaveis.length === 0) return { erro: "Cadastre pelo menos um responsável." };
  for (const r of responsaveis) {
    if (!r.nome) return { erro: "Informe o nome do responsável." };
    if (!normalizarTelefone(r.telefone)) return { erro: `Celular inválido: ${r.telefone || "(vazio)"}` };
  }

  const dados = {
    escolinha_id: ctx.escolinha.id,
    nome,
    data_nascimento: nascimento,
    cpf: cpf || null,
    observacoes_saude: String(form.get("observacoes_saude") ?? "").trim() || null,
    desconto_percentual: Number(form.get("desconto_percentual") || 0),
    ativo: form.get("ativo") !== null || !id,
  };

  let alunoId = id;
  try {
    if (id) {
      const { error } = await supabase.from("alunos").update(dados).eq("id", id);
      if (error) throw erroAluno(error.message);
    } else {
      const { data, error } = await supabase.from("alunos").insert(dados).select("id").single();
      if (error) throw erroAluno(error.message);
      alunoId = data.id;
    }
    await supabase.from("aluno_responsaveis").delete().eq("aluno_id", alunoId!);
    for (const [i, r] of responsaveis.entries()) {
      const respId = await garantirResponsavel(ctx.escolinha.id, r);
      const { error } = await supabase.from("aluno_responsaveis").insert({
        aluno_id: alunoId, responsavel_id: respId, parentesco: r.parentesco || null, principal: i === 0,
      });
      if (error) throw new Error(error.message);
    }
    const turmaId = String(form.get("turma_id") ?? "");
    if (turmaId) {
      await supabase.from("turma_alunos").upsert({ turma_id: turmaId, aluno_id: alunoId }, { ignoreDuplicates: true });
    }
  } catch (e) {
    return { erro: e instanceof Error ? e.message : "Erro ao salvar." };
  }
  revalidatePath("/admin/alunos");
  redirect("/admin/alunos");
}

export type LinhaImportacao = {
  nome: string;
  data_nascimento: string;
  responsavel_nome: string;
  responsavel_telefone: string;
  responsavel_email?: string;
  observacoes_saude?: string;
};

export async function importarAlunos(linhas: LinhaImportacao[]) {
  const ctx = await exigirPapel("admin");
  const supabase = await criarClienteServidor();
  const resultado = { criados: 0, erros: [] as string[] };
  for (const [i, l] of linhas.entries()) {
    try {
      const respId = await garantirResponsavel(ctx.escolinha.id, {
        nome: l.responsavel_nome, telefone: l.responsavel_telefone, email: l.responsavel_email,
      });
      const { data: aluno, error } = await supabase
        .from("alunos")
        .insert({ escolinha_id: ctx.escolinha.id, nome: l.nome, data_nascimento: l.data_nascimento, observacoes_saude: l.observacoes_saude || null })
        .select("id").single();
      if (error) throw new Error(error.message);
      await supabase.from("aluno_responsaveis").insert({ aluno_id: aluno.id, responsavel_id: respId, principal: true });
      resultado.criados++;
    } catch (e) {
      resultado.erros.push(`Linha ${i + 2} (${l.nome}): ${e instanceof Error ? e.message : "erro"}`);
    }
  }
  revalidatePath("/admin/alunos");
  return resultado;
}
