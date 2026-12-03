"use client";
import { useMemo, useState, useTransition } from "react";
import { definirAlunosDaTurma } from "../actions";

type A = { id: string; nome: string; categoria: string };

export function AlunosDaTurma({ turmaId, categoria, alunos, selecionadosIniciais }: { turmaId: string; categoria: string | null; alunos: A[]; selecionadosIniciais: string[] }) {
  const [sel, setSel] = useState(new Set(selecionadosIniciais));
  const [soCategoria, setSoCategoria] = useState(!!categoria);
  const [msg, setMsg] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();
  const lista = useMemo(() => alunos.filter((a) => !soCategoria || !categoria || a.categoria === categoria || sel.has(a.id)), [alunos, soCategoria, categoria, sel]);

  return (
    <section className="cartao space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="mr-auto font-semibold">Alunos da turma ({sel.size})</h2>
        {categoria && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={soCategoria} onChange={(e) => setSoCategoria(e.target.checked)} /> Só {categoria}</label>}
        {categoria && (
          <button type="button" className="botao-sec text-sm" onClick={() => setSel(new Set([...sel, ...alunos.filter((a) => a.categoria === categoria).map((a) => a.id)]))}>
            Incluir todos da {categoria}
          </button>
        )}
      </div>
      <ul className="max-h-[50vh] divide-y divide-zinc-100 overflow-y-auto">
        {lista.map((a) => (
          <li key={a.id}>
            <label className="flex items-center gap-3 py-2">
              <input type="checkbox" checked={sel.has(a.id)} onChange={(e) => {
                const n = new Set(sel); if (e.target.checked) n.add(a.id); else n.delete(a.id); setSel(n);
              }} />
              <span className="flex-1">{a.nome}</span>
              <span className="text-xs text-zinc-500">{a.categoria}</span>
            </label>
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-3">
        <button className="botao" disabled={pendente} onClick={() => iniciar(async () => {
          const r = await definirAlunosDaTurma(turmaId, [...sel]);
          setMsg("erro" in r ? r.erro! : "Turma atualizada.");
        })}>{pendente ? "Salvando..." : "Salvar alunos"}</button>
        {msg && <span className="text-sm text-zinc-600">{msg}</span>}
      </div>
    </section>
  );
}
