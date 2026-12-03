import Link from "next/link";
import { obterContexto } from "@/lib/contexto";
import { criarClienteServidor } from "@/lib/supabase/server";
import { DIAS } from "@/lib/categoria";

export default async function Turmas() {
  const ctx = await obterContexto();
  const supabase = await criarClienteServidor();
  const { data } = await supabase
    .from("turmas")
    .select("id, nome, categoria, dias_semana, horario_inicio, ativa, equipe(nome), turma_alunos(count)")
    .eq("escolinha_id", ctx.escolinha.id)
    .order("ativa", { ascending: false })
    .order("nome");
  type T = { id: string; nome: string; categoria: string | null; dias_semana: number[]; horario_inicio: string | null; ativa: boolean; equipe: { nome: string } | null; turma_alunos: { count: number }[] };
  const turmas = (data ?? []) as unknown as T[];
  return (
    <div className="space-y-4">
      <div className="flex items-center"><h1 className="mr-auto text-xl font-semibold">Turmas</h1><Link href="/admin/turmas/nova" className="botao">Nova turma</Link></div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {turmas.map((t) => (
          <li key={t.id}>
            <Link href={`/admin/turmas/${t.id}`} className={`cartao block ${t.ativa ? "" : "opacity-50"}`}>
              <div className="flex items-center gap-2">
                <span className="font-semibold">{t.nome}</span>
                {t.categoria && <span className="rounded-md bg-marca/10 px-2 py-0.5 text-xs font-semibold text-marca">{t.categoria}</span>}
              </div>
              <div className="mt-1 text-sm text-zinc-600">
                {t.dias_semana.map((d) => DIAS[d]).join(", ")}{t.horario_inicio ? ` · ${t.horario_inicio.slice(0, 5)}` : ""}
              </div>
              <div className="mt-1 text-sm text-zinc-500">{t.turma_alunos[0]?.count ?? 0} alunos · {t.equipe?.nome ?? "sem treinador"}</div>
            </Link>
          </li>
        ))}
        {turmas.length === 0 && <li className="text-zinc-500">Nenhuma turma ainda.</li>}
      </ul>
    </div>
  );
}
