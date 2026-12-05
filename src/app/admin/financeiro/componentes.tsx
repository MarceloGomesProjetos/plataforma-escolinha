"use client";
import { useActionState, useState, useTransition } from "react";
import {
  gerarLoteMensalidades,
  receberDinheiro,
  reemitirPix,
  salvarConfigMensalidade,
  type EstadoAcao,
  type EstadoConfig,
} from "./actions";

export function ConfigMensalidade({ valor, dia }: { valor: number | null; dia: number | null }) {
  const [estado, acao, enviando] = useActionState<EstadoConfig, FormData>(salvarConfigMensalidade, {});
  return (
    <form action={acao} className="cartao flex flex-wrap items-end gap-3">
      <div>
        <label className="rotulo" htmlFor="valor">Mensalidade (R$)</label>
        <input id="valor" name="mensalidade_padrao" inputMode="decimal" defaultValue={valor ? String(valor).replace(".", ",") : ""} placeholder="120,00" className="campo w-32" required />
      </div>
      <div>
        <label className="rotulo" htmlFor="dia">Dia do vencimento</label>
        <input id="dia" name="dia_vencimento" type="number" min={1} max={28} defaultValue={dia ?? 10} className="campo w-24" required />
      </div>
      <button className="botao-sec" disabled={enviando}>{enviando ? "Salvando…" : "Salvar"}</button>
      <p className="w-full text-sm text-zinc-500">O desconto de cada aluno (cadastro do aluno) é aplicado sobre este valor. Aluno com 100% de desconto não recebe cobrança.</p>
      {estado.erro && <p className="w-full text-sm text-red-600">{estado.erro}</p>}
      {estado.ok && <p className="w-full text-sm text-green-700">{estado.ok}</p>}
    </form>
  );
}

/** Gera as mensalidades do mês em lotes, mostrando o andamento. */
export function GerarMensalidades({ mes, faltam, rotulo }: { mes: string; faltam: number; rotulo: string }) {
  const [rodando, iniciar] = useTransition();
  const [progresso, setProgresso] = useState<{ criadas: number; falhas: string[]; erro?: string; fim?: boolean } | null>(null);

  function gerar() {
    iniciar(async () => {
      let criadas = 0;
      const falhas: string[] = [];
      for (let i = 0; i < 100; i++) {
        const r = await gerarLoteMensalidades(mes);
        if (r.erro) {
          setProgresso({ criadas, falhas, erro: r.erro, fim: true });
          return;
        }
        criadas += r.criadas;
        falhas.push(...r.falhas);
        setProgresso({ criadas, falhas });
        if (r.restantes === 0 || r.criadas === 0) break;
      }
      setProgresso({ criadas, falhas, fim: true });
    });
  }

  return (
    <div className="cartao space-y-2">
      <div className="flex flex-wrap items-center gap-3">
        <button className="botao" onClick={gerar} disabled={rodando || faltam === 0}>
          {rodando ? "Gerando…" : `Gerar mensalidades de ${rotulo}`}
        </button>
        <span className="text-sm text-zinc-500">
          {faltam === 0 ? "Todos os alunos ativos já têm cobrança neste mês." : `${faltam} aluno(s) ainda sem cobrança neste mês.`}
        </span>
      </div>
      {progresso && (
        <div className="text-sm">
          <p>{progresso.criadas} cobrança(s) criada(s){progresso.fim ? "." : "…"}</p>
          {progresso.erro && <p className="text-red-600">{progresso.erro}</p>}
          {progresso.falhas.length > 0 && (
            <details className="text-amber-700">
              <summary>{progresso.falhas.length} aviso(s)</summary>
              <ul className="list-disc pl-5">{progresso.falhas.map((f, i) => <li key={i}>{f}</li>)}</ul>
            </details>
          )}
        </div>
      )}
    </div>
  );
}

export function BaixaDinheiro({ id, valor }: { id: string; valor: number }) {
  const [aberto, setAberto] = useState(false);
  const [estado, acao, enviando] = useActionState<EstadoAcao, FormData>(receberDinheiro, {});
  if (!aberto) return <button className="botao-sec py-1 text-sm" onClick={() => setAberto(true)}>Recebi em dinheiro</button>;
  return (
    <form action={acao} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <input name="valor" inputMode="decimal" defaultValue={valor.toFixed(2).replace(".", ",")} className="campo w-24 py-1 text-sm" aria-label="Valor recebido" />
      <button className="botao py-1 text-sm" disabled={enviando}>{enviando ? "…" : "Confirmar"}</button>
      <button type="button" className="text-sm text-zinc-500 underline" onClick={() => setAberto(false)}>Voltar</button>
      {estado.erro && <span className="w-full text-sm text-red-600">{estado.erro}</span>}
    </form>
  );
}

export function ReemitirPix({ id }: { id: string }) {
  const [estado, acao, enviando] = useActionState<EstadoAcao, FormData>(reemitirPix, {});
  return (
    <form action={acao} className="inline-flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <button className="botao-sec py-1 text-sm" disabled={enviando}>{enviando ? "Gerando…" : "Gerar Pix"}</button>
      {estado.erro && <span className="text-sm text-red-600">{estado.erro}</span>}
    </form>
  );
}
