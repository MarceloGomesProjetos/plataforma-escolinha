import { notFound } from "next/navigation";
import { obterContexto } from "@/lib/contexto";
import { criarClienteServidor } from "@/lib/supabase/server";
import { FormAluno, type Resp } from "../form-aluno";

export default async function EditarAluno({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await obterContexto();
  const supabase = await criarClienteServidor();
  const { data: a } = await supabase
    .from("alunos")
    .select("id, nome, data_nascimento, cpf, observacoes_saude, desconto_percentual, ativo, aluno_responsaveis(principal, parentesco, responsaveis(nome, telefone, email, cpf))")
    .eq("id", id).maybeSingle();
  if (!a) notFound();
  const { data: turmas } = await supabase.from("turmas").select("id, nome, categoria").eq("escolinha_id", ctx.escolinha.id).eq("ativa", true);

  type AR = { principal: boolean; parentesco: string | null; responsaveis: Omit<Resp, "parentesco"> | null };
  const responsaveis: Resp[] = ((a.aluno_responsaveis ?? []) as unknown as AR[])
    .sort((x, y) => Number(y.principal) - Number(x.principal))
    .filter((x) => x.responsaveis)
    .map((x) => ({ ...x.responsaveis!, parentesco: x.parentesco }));

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">{a.nome}</h1>
      <FormAluno aluno={{ ...a, responsaveis }} turmas={turmas ?? []} ajuste={ctx.escolinha.ajuste_categoria} />
    </div>
  );
}
