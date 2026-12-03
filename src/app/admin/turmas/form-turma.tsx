"use client";
import { useActionState } from "react";
import { salvarTurma } from "./actions";
import { DIAS } from "@/lib/categoria";
import type { Turma } from "@/lib/tipos";

export function FormTurma({ turma, treinadores, categorias }: { turma?: Turma; treinadores: { id: string; nome: string }[]; categorias: string[] }) {
  const [estado, acao, pendente] = useActionState(salvarTurma, undefined);
  return (
    <form action={acao} className="cartao space-y-4">
      {turma && <input type="hidden" name="id" value={turma.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="rotulo">Nome da turma</label>
          <input name="nome" className="campo" required defaultValue={turma?.nome} placeholder="Sub-11 terça e quinta" />
        </div>
        <div>
          <label className="rotulo">Categoria</label>
          <input name="categoria" className="campo" list="cats" defaultValue={turma?.categoria ?? ""} placeholder="Sub-11 (vazio = mista)" />
          <datalist id="cats">{categorias.map((c) => <option key={c} value={c} />)}</datalist>
        </div>
      </div>
      <fieldset>
        <legend className="rotulo">Dias de treino</legend>
        <div className="flex flex-wrap gap-2">
          {DIAS.map((d, i) => (
            <label key={d} className="flex items-center gap-1 rounded-lg border border-zinc-300 px-3 py-1.5 text-sm has-[:checked]:border-marca has-[:checked]:bg-marca/10">
              <input type="checkbox" name="dias_semana" value={i} defaultChecked={turma?.dias_semana.includes(i)} className="sr-only" />{d}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-3">
        <div><label className="rotulo">Início</label><input type="time" name="horario_inicio" className="campo" defaultValue={turma?.horario_inicio?.slice(0, 5)} /></div>
        <div><label className="rotulo">Fim</label><input type="time" name="horario_fim" className="campo" defaultValue={turma?.horario_fim?.slice(0, 5)} /></div>
        <div><label className="rotulo">Local</label><input name="local" className="campo" defaultValue={turma?.local ?? ""} /></div>
      </div>
      <div>
        <label className="rotulo">Treinador</label>
        <select name="treinador_id" className="campo" defaultValue={turma?.treinador_id ?? ""}>
          <option value="">Sem treinador definido</option>
          {treinadores.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
        </select>
      </div>
      {turma && <label className="flex items-center gap-2"><input type="checkbox" name="ativa" defaultChecked={turma.ativa} /> Turma ativa</label>}
      {estado?.erro && <p className="text-sm text-red-600">{estado.erro}</p>}
      <button className="botao" disabled={pendente}>{pendente ? "Salvando..." : "Salvar turma"}</button>
    </form>
  );
}
