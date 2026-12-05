import { obterContexto } from "@/lib/contexto";
import { criarClienteServidor } from "@/lib/supabase/server";
import { DIAS } from "@/lib/categoria";

export default async function MeusFilhos() {
  const ctx = await obterContexto();
  const supabase = await criarClienteServidor();
  let q = supabase
    .from("alunos_com_categoria")
    .select("id, nome, categoria, turma_alunos(turmas(nome, dias_semana, horario_inicio, local))")
    .eq("escolinha_id", ctx.escolinha.id)
    .eq("ativo", true)
    .order("nome");
  // Quem também é da equipe enxerga todos os alunos pelo banco; aqui mostramos só os próprios filhos
  if (ctx.responsavelId) {
    const { data: vinculos } = await supabase.from("aluno_responsaveis").select("aluno_id").eq("responsavel_id", ctx.responsavelId);
    q = q.in("id", (vinculos ?? []).map((v) => v.aluno_id));
  }
  const { data: alunos } = await q;
  type A = { id: string; nome: string; categoria: string; turma_alunos: { turmas: { nome: string; dias_semana: number[]; horario_inicio: string | null; local: string | null } | null }[] };
  const lista = (alunos ?? []) as unknown as A[];

  // Frequência dos últimos 60 dias
  const desde = new Date(Date.now() - 60 * 864e5).toISOString().slice(0, 10);
  const { data: pres } = await supabase.from("presencas").select("aluno_id, status, chamadas!inner(data)").gte("chamadas.data", desde).in("aluno_id", lista.map((a) => a.id));
  const freq: Record<string, { total: number; presentes: number }> = {};
  for (const p of pres ?? []) {
    const f = (freq[p.aluno_id] ??= { total: 0, presentes: 0 });
    f.total++;
    if (p.status === "presente") f.presentes++;
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Meus filhos</h1>
      {lista.map((a) => {
        const f = freq[a.id];
        return (
          <section key={a.id} className="cartao space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-lg font-semibold">{a.nome}</span>
              <span className="rounded-md bg-marca/10 px-2 py-0.5 text-xs font-semibold text-marca">{a.categoria}</span>
            </div>
            {a.turma_alunos.map((t, i) => t.turmas && (
              <p key={i} className="text-sm text-zinc-600">
                {t.turmas.nome}: {t.turmas.dias_semana.map((d) => DIAS[d]).join(", ")}
                {t.turmas.horario_inicio ? ` às ${t.turmas.horario_inicio.slice(0, 5)}` : ""}{t.turmas.local ? ` · ${t.turmas.local}` : ""}
              </p>
            ))}
            <p className="text-sm">
              {f ? <>Presença nos últimos 60 dias: <b>{f.presentes} de {f.total}</b> treinos</> : "Ainda sem chamadas registradas."}
            </p>
          </section>
        );
      })}
      {lista.length === 0 && <p className="text-zinc-500">Nenhum aluno vinculado ao seu número.</p>}
      <p className="text-sm text-zinc-500">Mensalidades, convocações e lojinha chegam nas próximas etapas.</p>
    </div>
  );
}
