import Link from "next/link";
import { obterContexto } from "@/lib/contexto";
import { criarClienteServidor } from "@/lib/supabase/server";
import { competenciaDe, dataBR, hojeSP, mesAtualSP, reais, rotuloMes, valorComDesconto } from "@/lib/financeiro";
import { cancelarCobranca, desfazerBaixa } from "./actions";
import { BaixaDinheiro, ConfigMensalidade, GerarMensalidades, ReemitirPix } from "./componentes";
import { Selo } from "./selo";

type Cob = {
  id: string;
  valor: number;
  vencimento: string;
  status: "pendente" | "pago" | "cancelado" | "estornado";
  forma_pagamento: string | null;
  pago_em: string | null;
  valor_pago: number | null;
  asaas_payment_id: string | null;
  erro_asaas: string | null;
  aluno_id: string;
  alunos: { nome: string } | null;
};

function mesVizinho(mes: string, delta: number) {
  const [a, m] = mes.split("-").map(Number);
  const d = new Date(Date.UTC(a, m - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
}

export default async function Financeiro({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  const { mes: mesParam } = await searchParams;
  const mes = competenciaDe(mesParam) ? mesParam! : mesAtualSP();
  const competencia = `${mes}-01`;
  const ctx = await obterContexto();
  const supabase = await criarClienteServidor();
  const esc = ctx.escolinha.id;
  const hoje = hojeSP();

  const [{ data: escolinha }, { data: config }, { data: cobs }, { data: alunos }, { data: atrasadas }] = await Promise.all([
    supabase.from("escolinhas").select("mensalidade_padrao, dia_vencimento").eq("id", esc).single(),
    supabase.from("financeiro_config").select("asaas_status").eq("escolinha_id", esc).maybeSingle(),
    supabase
      .from("cobrancas")
      .select("id, aluno_id, valor, vencimento, status, forma_pagamento, pago_em, valor_pago, asaas_payment_id, erro_asaas, alunos(nome)")
      .eq("escolinha_id", esc)
      .eq("competencia", competencia)
      .neq("status", "cancelado")
      .order("vencimento"),
    supabase.from("alunos").select("id, desconto_percentual").eq("escolinha_id", esc).eq("ativo", true),
    supabase.from("cobrancas").select("valor").eq("escolinha_id", esc).eq("status", "pendente").lt("vencimento", hoje),
  ]);
  const lista = ((cobs ?? []) as unknown as Cob[]).sort((a, b) => (a.alunos?.nome ?? "").localeCompare(b.alunos?.nome ?? ""));
  const padrao = Number(escolinha?.mensalidade_padrao ?? 0);
  const comCobranca = new Set(lista.map((c) => c.aluno_id));
  const faltam = padrao ? (alunos ?? []).filter((a) => !comCobranca.has(a.id) && valorComDesconto(padrao, Number(a.desconto_percentual)) > 0).length : 0;

  const previsto = lista.filter((c) => c.status !== "estornado").reduce((s, c) => s + Number(c.valor), 0);
  const recebido = lista.filter((c) => c.status === "pago").reduce((s, c) => s + Number(c.valor_pago ?? c.valor), 0);
  const emAberto = lista.filter((c) => c.status === "pendente");
  const atrasoTotal = (atrasadas ?? []).reduce((s, c) => s + Number(c.valor), 0);
  const asaasAtivo = config?.asaas_status === "ativo";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-semibold">Mensalidades</h1>
        <Link href="/admin/financeiro/inadimplentes" className="ml-auto text-sm font-medium text-marca underline">
          Em atraso: {atrasadas?.length ?? 0} ({reais(atrasoTotal)})
        </Link>
      </div>

      {!asaasAtivo && (
        <p className="cartao border-amber-300 bg-amber-50 text-sm text-amber-900">
          O Pix automático ainda não foi ligado para esta escolinha. Dá para gerar as mensalidades e dar baixa manual; o Pix entra quando a FloripaShort ligar a conta Asaas.
        </p>
      )}

      <ConfigMensalidade valor={escolinha?.mensalidade_padrao ?? null} dia={escolinha?.dia_vencimento ?? null} />

      <div className="flex items-center gap-2">
        <Link href={`?mes=${mesVizinho(mes, -1)}`} className="botao-sec px-3 py-1">‹</Link>
        <span className="min-w-40 text-center font-medium capitalize">{rotuloMes(competencia)}</span>
        <Link href={`?mes=${mesVizinho(mes, 1)}`} className="botao-sec px-3 py-1">›</Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="cartao"><div className="text-sm text-zinc-500">Previsto no mês</div><div className="text-2xl font-semibold">{reais(previsto)}</div></div>
        <div className="cartao"><div className="text-sm text-zinc-500">Recebido</div><div className="text-2xl font-semibold text-green-700">{reais(recebido)}</div></div>
        <div className="cartao"><div className="text-sm text-zinc-500">Em aberto</div><div className="text-2xl font-semibold">{emAberto.length}</div></div>
      </div>

      <GerarMensalidades mes={mes} faltam={faltam} rotulo={rotuloMes(competencia)} />

      {lista.length === 0 ? (
        <p className="cartao text-zinc-500">Nenhuma mensalidade gerada neste mês.</p>
      ) : (
        <ul className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white">
          {lista.map((c) => {
            const atrasada = c.status === "pendente" && c.vencimento < hoje;
            return (
              <li key={c.id} className="flex flex-wrap items-center gap-3 p-3">
                <div className="min-w-0 flex-1">
                  <div className="font-medium">{c.alunos?.nome}</div>
                  <div className="text-sm text-zinc-500">
                    {reais(c.valor)} · vence {dataBR(c.vencimento)}
                    {c.status === "pago" && c.pago_em && <> · pago em {new Date(c.pago_em).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })} ({c.forma_pagamento})</>}
                  </div>
                  {c.status === "pendente" && c.erro_asaas && <div className="text-sm text-amber-700">Sem Pix: {c.erro_asaas}</div>}
                </div>
                <Selo status={c.status} atrasada={atrasada} />
                {c.status === "pendente" && (
                  <div className="flex flex-wrap items-center gap-2">
                    {asaasAtivo && !c.asaas_payment_id && <ReemitirPix id={c.id} />}
                    <BaixaDinheiro id={c.id} valor={Number(c.valor)} />
                    <form action={cancelarCobranca}>
                      <input type="hidden" name="id" value={c.id} />
                      <button className="text-sm text-zinc-500 underline">Cancelar</button>
                    </form>
                  </div>
                )}
                {c.status === "pago" && c.forma_pagamento === "dinheiro" && (
                  <form action={desfazerBaixa}>
                    <input type="hidden" name="id" value={c.id} />
                    <button className="text-sm text-zinc-500 underline">Desfazer baixa</button>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
