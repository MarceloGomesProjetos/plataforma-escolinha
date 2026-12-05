"use client";
import { useActionState, useState } from "react";
import { salvarAluno } from "./actions";
import { categoriaDe } from "@/lib/categoria";
import type { Turma } from "@/lib/tipos";
import { formatarCpf } from "@/lib/cpf";

export type Resp = { nome: string; telefone: string; email: string | null; cpf: string | null; parentesco: string | null };
export type AlunoForm = {
  id?: string; nome: string; data_nascimento: string; cpf: string | null; observacoes_saude: string | null;
  desconto_percentual: number; ativo: boolean; responsaveis: Resp[];
};

export function FormAluno({ aluno, turmas, ajuste }: { aluno?: AlunoForm; turmas: Pick<Turma, "id" | "nome" | "categoria">[]; ajuste: number }) {
  const [estado, acao, pendente] = useActionState(salvarAluno, undefined);
  const [nasc, setNasc] = useState(aluno?.data_nascimento ?? "");
  const [mostrar2, setMostrar2] = useState((aluno?.responsaveis.length ?? 0) > 1);
  const categoria = nasc ? categoriaDe(nasc, undefined, ajuste) : null;
  const sugeridas = turmas.filter((t) => !t.categoria || t.categoria === categoria);
  const r = (i: number) => aluno?.responsaveis[i];

  return (
    <form action={acao} className="space-y-6">
      {aluno?.id && <input type="hidden" name="id" value={aluno.id} />}
      <section className="cartao space-y-4">
        <h2 className="font-semibold">Aluno</h2>
        <div>
          <label className="rotulo" htmlFor="nome">Nome completo</label>
          <input id="nome" name="nome" className="campo" required defaultValue={aluno?.nome} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="rotulo" htmlFor="nasc">Data de nascimento</label>
            <input id="nasc" name="data_nascimento" type="date" className="campo" required value={nasc} onChange={(e) => setNasc(e.target.value)} />
            {categoria && <p className="mt-1 text-sm text-zinc-600">Categoria: <b>{categoria}</b></p>}
          </div>
          <div>
            <label className="rotulo" htmlFor="cpf">CPF do aluno <span className="font-normal text-zinc-500">(opcional)</span></label>
            <input id="cpf" name="cpf" inputMode="numeric" className="campo" placeholder="000.000.000-00" defaultValue={formatarCpf(aluno?.cpf)} />
          </div>
          <div>
            <label className="rotulo" htmlFor="desc">Desconto ou bolsa (%)</label>
            <input id="desc" name="desconto_percentual" type="number" min={0} max={100} step="0.01" className="campo" defaultValue={aluno?.desconto_percentual ?? 0} />
          </div>
        </div>
        <div>
          <label className="rotulo" htmlFor="saude">Observações de saúde</label>
          <textarea id="saude" name="observacoes_saude" rows={2} className="campo" defaultValue={aluno?.observacoes_saude ?? ""} placeholder="Alergias, asma, medicamentos..." />
        </div>
        {!aluno?.id && sugeridas.length > 0 && (
          <div>
            <label className="rotulo" htmlFor="turma">Turma</label>
            <select id="turma" name="turma_id" className="campo">
              <option value="">Escolher depois</option>
              {sugeridas.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
            </select>
          </div>
        )}
        {aluno?.id && (
          <label className="flex items-center gap-2"><input type="checkbox" name="ativo" defaultChecked={aluno.ativo} /> Aluno ativo</label>
        )}
      </section>

      {[1, 2].map((i) => (i === 2 && !mostrar2 ? null : (
        <section key={i} className="cartao space-y-4">
          <h2 className="font-semibold">{i === 1 ? "Responsável principal" : "Segundo responsável"}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="rotulo">Nome</label>
              <input name={`resp${i}_nome`} className="campo" required={i === 1} defaultValue={r(i - 1)?.nome} />
            </div>
            <div>
              <label className="rotulo">Celular (WhatsApp)</label>
              <input name={`resp${i}_telefone`} className="campo" inputMode="tel" required={i === 1} placeholder="(48) 99999-9999" defaultValue={r(i - 1)?.telefone?.replace(/^55/, "")} />
            </div>
            <div>
              <label className="rotulo">Parentesco</label>
              <input name={`resp${i}_parentesco`} className="campo" placeholder="Mãe, pai, avó..." defaultValue={r(i - 1)?.parentesco ?? ""} />
            </div>
            <div>
              <label className="rotulo">E-mail (usado para entrar no app)</label>
              <input name={`resp${i}_email`} type="email" className="campo" defaultValue={r(i - 1)?.email ?? ""} />
            </div>
            <div>
              <label className="rotulo">CPF (opcional, para cobrança)</label>
              <input name={`resp${i}_cpf`} className="campo" inputMode="numeric" defaultValue={r(i - 1)?.cpf ?? ""} />
            </div>
          </div>
        </section>
      )))}
      {!mostrar2 && <button type="button" className="text-sm text-marca underline" onClick={() => setMostrar2(true)}>+ Adicionar segundo responsável</button>}

      {estado?.erro && <p className="text-sm text-red-600">{estado.erro}</p>}
      <button className="botao" disabled={pendente}>{pendente ? "Salvando..." : "Salvar"}</button>
    </form>
  );
}
