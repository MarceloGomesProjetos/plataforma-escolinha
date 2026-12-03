import { notFound } from "next/navigation";
import { obterContexto } from "@/lib/contexto";
import { criarClienteServidor } from "@/lib/supabase/server";
import type { StatusPresenca } from "@/lib/tipos";
import { Chamada } from "./chamada";

export default async function PaginaChamada({ params, searchParams }: { params: Promise<{ turmaId: string }>; searchParams: Promise<{ data?: string }> }) {
  const { turmaId } = await params;
  const sp = await searchParams;
  await obterContexto();
  const supabase = await criarClienteServidor();
  const hoje = new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
  const data = sp.data && /^\d{4}-\d{2}-\d{2}$/.test(sp.data) ? sp.data : hoje;

  const { data: turma } = await supabase
    .from("turmas")
    .select("id, nome, turma_alunos(alunos(id, nome, ativo, observacoes_saude))")
    .eq("id", turmaId)
    .maybeSingle();
  if (!turma) notFound();
  type TA = { alunos: { id: string; nome: string; ativo: boolean; observacoes_saude: string | null } | null };
  const alunos = ((turma.turma_alunos ?? []) as unknown as TA[])
    .map((t) => t.alunos!)
    .filter((a) => a && a.ativo)
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));

  const { data: chamada } = await supabase.from("chamadas").select("id, presencas(aluno_id, status)").eq("turma_id", turmaId).eq("data", data).maybeSingle();
  const existentes: Record<string, StatusPresenca> = {};
  for (const p of (chamada?.presencas ?? []) as { aluno_id: string; status: StatusPresenca }[]) existentes[p.aluno_id] = p.status;

  return <Chamada turma={{ id: turma.id, nome: turma.nome }} alunos={alunos} data={data} existentes={existentes} jaFeita={!!chamada} />;
}
