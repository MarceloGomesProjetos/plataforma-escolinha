import { obterContexto } from "@/lib/contexto";
import { criarClienteServidor } from "@/lib/supabase/server";
import { DIAS } from "@/lib/categoria";
import { dataBR, hojeSP, reais, renovarQr, rotuloMes } from "@/lib/financeiro";
import { PagarPix } from "./pagar-pix";

type Cobranca = {
  id: string;
  aluno_id: string;
  competencia: string;
  valor: number;
  vencimento: string;
  status: string;
  pago_em: string | null;
  asaas_payment_id: string | null;
  asaas_fatura_url: string | null;
  pix_copia_cola: string | null;
  pix_qr_base64: string | null;
  pix_expira_em: string | null;
};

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

  // Mensalidades: todas em aberto e as últimas pagas
  const ids = lista.map((a) => a.id);
  const [{ data: abertas }, { data: pagas }] = await Promise.all([
    supabase
      .from("cobrancas")
      .select("id, aluno_id, competencia, valor, vencimento, status, pago_em, asaas_payment_id, asaas_fatura_url, pix_copia_cola, pix_qr_base64, pix_expira_em")
      .in("aluno_id", ids)
      .eq("status", "pendente")
      .order("vencimento"),
    supabase.from("cobrancas").select("id, aluno_id, competencia, valor, status, pago_em").in("aluno_id", ids).eq("status", "pago").order("competencia", { ascending: false }).limit(12),
  ]);
  const emAberto = (abertas ?? []) as Cobranca[];
  // QR vencido: busca um novo no Asaas
  await Promise.all(
    emAberto
      .filter((c) => c.asaas_payment_id && c.pix_expira_em && Date.parse(c.pix_expira_em) < Date.now())
      .map(async (c) => {
        const novo = await renovarQr(ctx.escolinha.id, c.id, c.asaas_payment_id!);
        if (novo) Object.assign(c, novo);
      }),
  );
  const hoje = hojeSP();
  const nomeDe = (id: string) => lista.find((a) => a.id === id)?.nome ?? "";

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

      <h2 className="pt-2 text-lg font-semibold">Mensalidades</h2>
      {emAberto.length === 0 && <p className="cartao text-sm text-zinc-600">Nenhuma mensalidade em aberto. Tudo em dia!</p>}
      {emAberto.map((c) => {
        const atrasada = c.vencimento < hoje;
        return (
          <section key={c.id} className={`cartao space-y-3 ${atrasada ? "border-red-300" : ""}`}>
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="font-semibold capitalize">{rotuloMes(c.competencia)}</span>
              <span className="text-sm text-zinc-500">{nomeDe(c.aluno_id)}</span>
              <span className="ml-auto text-lg font-semibold">{reais(c.valor)}</span>
            </div>
            <p className={`text-sm ${atrasada ? "font-medium text-red-700" : "text-zinc-600"}`}>
              {atrasada ? `Venceu em ${dataBR(c.vencimento)}` : `Vence em ${dataBR(c.vencimento)}`}
            </p>
            <PagarPix qrBase64={c.pix_qr_base64} copiaCola={c.pix_copia_cola} faturaUrl={c.asaas_fatura_url} />
          </section>
        );
      })}
      {(pagas ?? []).length > 0 && (
        <details className="cartao text-sm">
          <summary className="cursor-pointer font-medium">Pagas recentemente</summary>
          <ul className="mt-2 space-y-1 text-zinc-600">
            {(pagas ?? []).map((p) => (
              <li key={p.id}>
                <span className="capitalize">{rotuloMes(p.competencia)}</span> · {nomeDe(p.aluno_id)} · {reais(p.valor)}
                {p.pago_em ? ` · pago em ${new Date(p.pago_em).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}` : ""}
              </li>
            ))}
          </ul>
        </details>
      )}
      <p className="text-sm text-zinc-500">Convocações e lojinha chegam nas próximas etapas.</p>
    </div>
  );
}
