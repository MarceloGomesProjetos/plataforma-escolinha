import Link from "next/link";
import { notFound } from "next/navigation";
import { obterContexto } from "@/lib/contexto";
import { criarClienteServidor } from "@/lib/supabase/server";
import type { Turma } from "@/lib/tipos";
import { FormTurma } from "../form-turma";
import { dadosDoForm } from "../dados";
import { AlunosDaTurma } from "./alunos-da-turma";

export default async function EditarTurma({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await obterContexto();
  const supabase = await criarClienteServidor();
  const { data: turma } = await supabase.from("turmas").select("*").eq("id", id).maybeSingle();
  if (!turma) notFound();
  const [{ treinadores, categorias }, { data: alunos }, { data: membros }] = await Promise.all([
    dadosDoForm(ctx.escolinha.id),
    supabase.from("alunos_com_categoria").select("id, nome, categoria").eq("escolinha_id", ctx.escolinha.id).eq("ativo", true).order("nome"),
    supabase.from("turma_alunos").select("aluno_id").eq("turma_id", id),
  ]);
  return (
    <div className="space-y-4">
      <div className="flex items-center">
        <h1 className="mr-auto text-xl font-semibold">{turma.nome}</h1>
        <Link href={`/treinador/chamada/${id}`} className="botao-sec">Fazer chamada</Link>
      </div>
      <AlunosDaTurma turmaId={id} categoria={turma.categoria} alunos={(alunos ?? []) as { id: string; nome: string; categoria: string }[]} selecionadosIniciais={(membros ?? []).map((m) => m.aluno_id)} />
      <FormTurma turma={turma as Turma} treinadores={treinadores} categorias={categorias} />
    </div>
  );
}
