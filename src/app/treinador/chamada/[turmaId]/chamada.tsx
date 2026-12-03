"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { enviarChamada, pendentes } from "@/lib/fila-offline";
import type { StatusPresenca } from "@/lib/tipos";

type Aluno = { id: string; nome: string; observacoes_saude: string | null };
const PROXIMO: Record<StatusPresenca, StatusPresenca> = { presente: "ausente", ausente: "justificado", justificado: "presente" };
const ESTILO: Record<StatusPresenca, string> = {
  presente: "border-green-600 bg-green-50 text-green-800",
  ausente: "border-red-500 bg-red-50 text-red-700",
  justificado: "border-amber-500 bg-amber-50 text-amber-800",
};
const ROTULO: Record<StatusPresenca, string> = { presente: "Presente", ausente: "Faltou", justificado: "Justificou" };

export function Chamada({ turma, alunos, data, existentes, jaFeita }: {
  turma: { id: string; nome: string }; alunos: Aluno[]; data: string; existentes: Record<string, StatusPresenca>; jaFeita: boolean;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<Record<string, StatusPresenca>>(() =>
    Object.fromEntries(alunos.map((a) => [a.id, existentes[a.id] ?? "presente"])));
  const [salvando, setSalvando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  // Se houver uma versão desta chamada salva offline, ela é a mais recente
  useEffect(() => {
    pendentes().then((l) => {
      const p = l.find((c) => c.turmaId === turma.id && c.data === data);
      if (p) {
        setStatus((s) => ({ ...s, ...Object.fromEntries(p.presencas.map((x) => [x.aluno_id, x.status])) }));
        setAviso("Esta chamada está salva no celular e será enviada quando houver sinal.");
      }
    }).catch(() => {});
  }, [turma.id, data]);

  const contagem = Object.values(status).reduce((acc, s) => ({ ...acc, [s]: (acc[s] ?? 0) + 1 }), {} as Record<string, number>);

  async function salvar() {
    setSalvando(true);
    const ok = await enviarChamada({
      turmaId: turma.id, data,
      presencas: Object.entries(status).map(([aluno_id, s]) => ({ aluno_id, status: s })),
    }).catch(() => false);
    setSalvando(false);
    if (ok) { setAviso("Chamada enviada."); router.refresh(); }
    else setAviso("Sem sinal: chamada salva no celular. Ela será enviada automaticamente quando a conexão voltar.");
  }

  const dataBR = data.split("-").reverse().join("/");
  return (
    <div className="space-y-4 pb-24">
      <div>
        <h1 className="text-xl font-semibold">{turma.nome}</h1>
        <div className="flex items-center gap-2 text-sm text-zinc-600">
          <span>Chamada de {dataBR}</span>
          <input type="date" value={data} className="rounded border border-zinc-300 px-1 text-sm" onChange={(e) => router.push(`?data=${e.target.value}`)} />
          {jaFeita && <span className="text-green-700">· já registrada</span>}
        </div>
        <p className="mt-1 text-sm text-zinc-500">Todos começam como presentes. Toque no nome para marcar falta; toque de novo para falta justificada.</p>
      </div>
      <ul className="space-y-2">
        {alunos.map((a) => (
          <li key={a.id}>
            <button type="button" onClick={() => setStatus((s) => ({ ...s, [a.id]: PROXIMO[s[a.id]] }))}
              className={`flex w-full items-center gap-3 rounded-xl border-2 p-3 text-left transition ${ESTILO[status[a.id]]}`}>
              <span className="flex-1">
                <span className="block font-medium">{a.nome}</span>
                {a.observacoes_saude && <span className="block text-xs opacity-80">Saúde: {a.observacoes_saude}</span>}
              </span>
              <span className="text-sm font-semibold">{ROTULO[status[a.id]]}</span>
            </button>
          </li>
        ))}
        {alunos.length === 0 && <li className="text-zinc-500">Nenhum aluno nesta turma.</li>}
      </ul>
      {aviso && <p className="rounded-lg bg-zinc-100 p-3 text-sm">{aviso}</p>}
      <div className="fixed inset-x-0 bottom-0 border-t border-zinc-200 bg-white p-3">
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <span className="flex-1 text-sm text-zinc-600">
            {contagem.presente ?? 0} presentes · {contagem.ausente ?? 0} faltas{contagem.justificado ? ` · ${contagem.justificado} justif.` : ""}
          </span>
          <button className="botao" disabled={salvando || alunos.length === 0} onClick={salvar}>{salvando ? "Salvando..." : "Salvar chamada"}</button>
        </div>
      </div>
    </div>
  );
}
