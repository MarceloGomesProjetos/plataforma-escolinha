import Link from "next/link";
import { obterContexto } from "@/lib/contexto";
import { criarClienteServidor } from "@/lib/supabase/server";
import { DIAS } from "@/lib/categoria";
import { SincronizarPendentes } from "./sincronizar";

function hojeSP() {
  const agora = new Date(new Date().toLocaleString("en-US", { timeZone: "America/Sao_Paulo" }));
  return { dia: agora.getDay(), data: agora.toLocaleDateString("sv-SE") };
}

export default async function InicioTreinador() {
  const ctx = await obterContexto();
  const supabase = await criarClienteServidor();
  let q = supabase
    .from("turmas")
    .select("id, nome, categoria, dias_semana, horario_inicio, local, turma_alunos(count), chamadas(data)")
    .eq("escolinha_id", ctx.escolinha.id)
    .eq("ativa", true)
    .order("horario_inicio");
  if (ctx.papel === "treinador" && ctx.equipeId) q = q.eq("treinador_id", ctx.equipeId);
  const { data } = await q;
  type T = { id: string; nome: string; categoria: string | null; dias_semana: number[]; horario_inicio: string | null; local: string | null; turma_alunos: { count: number }[]; chamadas: { data: string }[] };
  const turmas = (data ?? []) as unknown as T[];
  const { dia, data: hoje } = hojeSP();
  const deHoje = turmas.filter((t) => t.dias_semana.includes(dia));
  const outras = turmas.filter((t) => !t.dias_semana.includes(dia));

  const cartao = (t: T) => {
    const feita = t.chamadas.some((c) => c.data === hoje);
    return (
      <li key={t.id}>
        <Link href={`/treinador/chamada/${t.id}`} className="cartao flex items-center gap-3">
          <span className="flex-1">
            <span className="block font-semibold">{t.nome}</span>
            <span className="text-sm text-zinc-500">
              {t.dias_semana.map((d) => DIAS[d]).join(", ")}{t.horario_inicio ? ` · ${t.horario_inicio.slice(0, 5)}` : ""}{t.local ? ` · ${t.local}` : ""} · {t.turma_alunos[0]?.count ?? 0} alunos
            </span>
          </span>
          {feita ? <span className="text-sm font-medium text-green-700">Feita</span> : <span className="text-marca">›</span>}
        </Link>
      </li>
    );
  };

  return (
    <div className="space-y-6">
      <SincronizarPendentes />
      <section className="space-y-2">
        <h1 className="text-xl font-semibold">Treinos de hoje</h1>
        <ul className="space-y-2">{deHoje.length ? deHoje.map(cartao) : <li className="text-zinc-500">Nenhuma turma treina hoje.</li>}</ul>
      </section>
      {outras.length > 0 && (
        <section className="space-y-2">
          <h2 className="font-semibold text-zinc-600">Outras turmas</h2>
          <ul className="space-y-2">{outras.map(cartao)}</ul>
        </section>
      )}
    </div>
  );
}
