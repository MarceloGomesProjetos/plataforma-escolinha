"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirPapel } from "@/lib/contexto";
import { criarClienteServidor } from "@/lib/supabase/server";

export type EstadoForm = { erro?: string } | undefined;

export async function salvarTurma(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const ctx = await exigirPapel("admin");
  const supabase = await criarClienteServidor();
  const id = String(form.get("id") ?? "") || null;
  const dados = {
    escolinha_id: ctx.escolinha.id,
    nome: String(form.get("nome") ?? "").trim(),
    categoria: String(form.get("categoria") ?? "").trim() || null,
    dias_semana: form.getAll("dias_semana").map(Number),
    horario_inicio: String(form.get("horario_inicio") ?? "") || null,
    horario_fim: String(form.get("horario_fim") ?? "") || null,
    local: String(form.get("local") ?? "").trim() || null,
    treinador_id: String(form.get("treinador_id") ?? "") || null,
    ativa: id ? form.get("ativa") !== null : true,
  };
  if (!dados.nome) return { erro: "Dê um nome à turma." };
  if (dados.dias_semana.length === 0) return { erro: "Escolha pelo menos um dia de treino." };
  const { data, error } = id
    ? await supabase.from("turmas").update(dados).eq("id", id).select("id").single()
    : await supabase.from("turmas").insert(dados).select("id").single();
  if (error) return { erro: error.message };
  revalidatePath("/admin/turmas");
  redirect(`/admin/turmas/${data.id}`);
}

export async function definirAlunosDaTurma(turmaId: string, alunoIds: string[]) {
  await exigirPapel("admin");
  const supabase = await criarClienteServidor();
  const { error: e1 } = await supabase.from("turma_alunos").delete().eq("turma_id", turmaId);
  if (e1) return { erro: e1.message };
  if (alunoIds.length) {
    const { error } = await supabase.from("turma_alunos").insert(alunoIds.map((a) => ({ turma_id: turmaId, aluno_id: a })));
    if (error) return { erro: error.message };
  }
  revalidatePath(`/admin/turmas/${turmaId}`);
  return { ok: true };
}
