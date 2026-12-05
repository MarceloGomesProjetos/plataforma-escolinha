import Link from "next/link";
import { obterContexto } from "@/lib/contexto";
import { criarClienteServidor } from "@/lib/supabase/server";
import { dataBR, hojeSP, reais, rotuloMes } from "@/lib/financeiro";
import { formatarTelefone, linkWhatsApp } from "@/lib/telefone";

type Linha = {
  id: string;
  aluno_id: string;
  competencia: string;
  valor: number;
  vencimento: string;
  asaas_fatura_url: string | null;
  alunos: { nome: string } | null;
  responsaveis: { nome: string; telefone: string | null } | null;
};

/** Mensalidades vencidas e não pagas, agrupadas por aluno, com atalho para cobrar no WhatsApp. */
export default async function Inadimplentes() {
  const ctx = await obterContexto();
  const supabase = await criarClienteServidor();
  const hoje = hojeSP();
  const { data } = await supabase
    .from("cobrancas")
    .select("id, aluno_id, competencia, valor, vencimento, asaas_fatura_url, alunos(nome), responsaveis(nome, telefone)")
    .eq("escolinha_id", ctx.escolinha.id)
    .eq("status", "pendente")
    .lt("vencimento", hoje)
    .order("vencimento");
  const linhas = (data ?? []) as unknown as Linha[];

  const porAluno = new Map<string, Linha[]>();
  for (const l of linhas) porAluno.set(l.aluno_id, [...(porAluno.get(l.aluno_id) ?? []), l]);
  const grupos = [...porAluno.values()].sort((a, b) => b.length - a.length || (a[0].alunos?.nome ?? "").localeCompare(b[0].alunos?.nome ?? ""));
  const total = linhas.reduce((s, l) => s + Number(l.valor), 0);
  const dias = (d: string) => Math.round((Date.parse(hoje) - Date.parse(d)) / 864e5);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-semibold">Mensalidades em atraso</h1>
        <Link href="/admin/financeiro" className="ml-auto text-sm text-marca underline">Voltar para mensalidades</Link>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="cartao"><div className="text-sm text-zinc-500">Alunos com atraso</div><div className="text-3xl font-semibold">{grupos.length}</div></div>
        <div className="cartao"><div className="text-sm text-zinc-500">Total em atraso</div><div className="text-3xl font-semibold text-red-700">{reais(total)}</div></div>
      </div>
      {grupos.length === 0 ? (
        <p className="cartao text-zinc-500">Nenhuma mensalidade em atraso. 🎉</p>
      ) : (
        <ul className="space-y-2">
          {grupos.map((g) => {
            const resp = g.find((l) => l.responsaveis)?.responsaveis ?? null;
            const soma = g.reduce((s, l) => s + Number(l.valor), 0);
            const meses = g.map((l) => rotuloMes(l.competencia)).join(", ");
            const fatura = g.find((l) => l.asaas_fatura_url)?.asaas_fatura_url;
            const texto = `Olá${resp ? `, ${resp.nome.split(" ")[0]}` : ""}! Aqui é do ${ctx.escolinha.nome}. Consta em aberto a mensalidade de ${g[0].alunos?.nome} (${meses}), total ${reais(soma)}. Dá para pagar com Pix pelo app ApitoNaBase${fatura ? ` ou por aqui: ${fatura}` : ""}. Qualquer dúvida, é só chamar.`;
            return (
              <li key={g[0].aluno_id} className="cartao space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{g[0].alunos?.nome}</span>
                  <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-800">{g.length} mês(es) · {reais(soma)}</span>
                </div>
                <div className="text-sm text-zinc-600">
                  {g.map((l) => `${rotuloMes(l.competencia)} (venceu ${dataBR(l.vencimento)}, ${dias(l.vencimento)} dias)`).join(" · ")}
                </div>
                <div className="text-sm text-zinc-500">
                  {resp ? (
                    <>
                      {resp.nome}
                      {resp.telefone && (
                        <> · <a className="font-medium text-marca underline" target="_blank" rel="noopener noreferrer" href={linkWhatsApp(resp.telefone, texto)}>Cobrar no WhatsApp {formatarTelefone(resp.telefone)}</a></>
                      )}
                    </>
                  ) : "Sem responsável cadastrado"}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
