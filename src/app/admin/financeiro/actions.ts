"use server";
import { revalidatePath } from "next/cache";
import { exigirPapel } from "@/lib/contexto";
import { criarClienteServidor } from "@/lib/supabase/server";
import { desfazerRecebimentoEmDinheiro, ErroAsaas, receberEmDinheiro, removerCobranca } from "@/lib/asaas";
import {
  competenciaDe,
  credencialDa,
  emitirPix,
  hojeSP,
  paraAlunoCobranca,
  rotuloMes,
  SELECT_ALUNO_COBRANCA,
  valorComDesconto,
  vencimentoDe,
  type ConfigFinanceiro,
} from "@/lib/financeiro";

const LOTE = 6; // alunos por chamada: cada um faz até 3 chamadas ao Asaas (limite de subrequests do Worker)

export type EstadoConfig = { erro?: string; ok?: string };

/** Valor padrão da mensalidade e dia de vencimento da escolinha. */
export async function salvarConfigMensalidade(_: EstadoConfig, form: FormData): Promise<EstadoConfig> {
  const ctx = await exigirPapel("admin");
  const valor = Number(String(form.get("mensalidade_padrao") ?? "").replace(/\./g, "").replace(",", "."));
  const dia = Number(form.get("dia_vencimento"));
  if (!(valor >= 5 && valor <= 100000)) return { erro: "Informe o valor da mensalidade (mínimo R$ 5,00)." };
  if (!Number.isInteger(dia) || dia < 1 || dia > 28) return { erro: "Dia de vencimento entre 1 e 28." };
  const supabase = await criarClienteServidor();
  const { error } = await supabase.from("escolinhas").update({ mensalidade_padrao: valor, dia_vencimento: dia }).eq("id", ctx.escolinha.id);
  revalidatePath("/admin/financeiro");
  return error ? { erro: "Não foi possível salvar." } : { ok: "Salvo." };
}

export type ResultadoLote = { erro?: string; criadas: number; restantes: number; falhas: string[] };

/**
 * Gera as mensalidades do mês para os alunos ativos que ainda não têm, em lotes.
 * A tela chama de novo enquanto restantes > 0.
 */
export async function gerarLoteMensalidades(mes: string): Promise<ResultadoLote> {
  const ctx = await exigirPapel("admin");
  const competencia = competenciaDe(mes);
  if (!competencia) return { erro: "Mês inválido.", criadas: 0, restantes: 0, falhas: [] };
  const esc = ctx.escolinha.id;
  const supabase = await criarClienteServidor();

  const [{ data: escolinha }, { data: config }, { data: alunosBrutos }, { data: existentes }] = await Promise.all([
    supabase.from("escolinhas").select("mensalidade_padrao, dia_vencimento").eq("id", esc).single(),
    supabase.from("financeiro_config").select("asaas_status, split_tipo, split_valor").eq("escolinha_id", esc).maybeSingle(),
    supabase.from("alunos").select(SELECT_ALUNO_COBRANCA).eq("escolinha_id", esc).eq("ativo", true).order("nome"),
    supabase.from("cobrancas").select("aluno_id").eq("escolinha_id", esc).eq("competencia", competencia).neq("status", "cancelado"),
  ]);
  const padrao = Number(escolinha?.mensalidade_padrao ?? 0);
  if (!padrao || !escolinha?.dia_vencimento) return { erro: "Defina o valor da mensalidade e o dia de vencimento primeiro.", criadas: 0, restantes: 0, falhas: [] };

  const jaTem = new Set((existentes ?? []).map((c) => c.aluno_id));
  // Bolsistas (100% de desconto) não recebem cobrança
  const faltam = (alunosBrutos ?? [])
    .map((a) => paraAlunoCobranca(a as never))
    .filter((a) => !jaTem.has(a.id) && valorComDesconto(padrao, a.desconto_percentual) > 0);
  const lote = faltam.slice(0, LOTE);

  const asaasLigado = config?.asaas_status === "ativo";
  const cred = asaasLigado ? await credencialDa(esc) : null;
  const vencimento = vencimentoDe(competencia, escolinha.dia_vencimento);
  const falhas: string[] = [];
  let criadas = 0;

  for (const aluno of lote) {
    const descricao = `Mensalidade ${rotuloMes(competencia)} - ${aluno.nome}`;
    const valor = valorComDesconto(padrao, aluno.desconto_percentual);
    const { data: cob, error } = await supabase
      .from("cobrancas")
      .insert({ escolinha_id: esc, aluno_id: aluno.id, competencia, valor, vencimento, descricao })
      .select("id")
      .single();
    if (error || !cob) {
      if (error?.code !== "23505") falhas.push(`${aluno.nome}: não foi possível criar`);
      continue;
    }
    criadas++;
    if (cred && config) {
      const erro = await emitirPix(supabase, esc, cred, config as ConfigFinanceiro, { id: cob.id, valor, vencimento, descricao }, aluno);
      if (erro) falhas.push(`${aluno.nome}: ${erro}`);
    }
  }
  revalidatePath("/admin/financeiro");
  return { criadas, restantes: Math.max(faltam.length - lote.length, 0), falhas };
}

async function carregarCobranca(id: string) {
  const ctx = await exigirPapel("admin");
  const supabase = await criarClienteServidor();
  const { data: cob } = await supabase
    .from("cobrancas")
    .select("id, escolinha_id, aluno_id, valor, vencimento, descricao, status, asaas_payment_id, forma_pagamento")
    .eq("id", id)
    .eq("escolinha_id", ctx.escolinha.id)
    .maybeSingle();
  return { ctx, supabase, cob };
}

export type EstadoAcao = { erro?: string; ok?: string };

/** Baixa manual: a família pagou em dinheiro (ou por fora). Avisa o Asaas para a cobrança não ficar em aberto lá. */
export async function receberDinheiro(_: EstadoAcao, form: FormData): Promise<EstadoAcao> {
  const { ctx, supabase, cob } = await carregarCobranca(String(form.get("id") ?? ""));
  if (!cob) return { erro: "Cobrança não encontrada." };
  if (cob.status !== "pendente") return { erro: "Essa cobrança não está em aberto." };
  const valorInformado = Number(String(form.get("valor") ?? "").replace(",", "."));
  const valor = valorInformado > 0 ? valorInformado : Number(cob.valor);
  const hoje = hojeSP();
  if (cob.asaas_payment_id) {
    const cred = await credencialDa(cob.escolinha_id);
    if (cred) {
      try {
        await receberEmDinheiro(cred.api_key, cob.asaas_payment_id, hoje, valor);
      } catch (e) {
        return { erro: `O Asaas recusou: ${e instanceof ErroAsaas ? e.message : "erro"}. Nada foi alterado.` };
      }
    }
  }
  const { error } = await supabase
    .from("cobrancas")
    .update({ status: "pago", forma_pagamento: "dinheiro", pago_em: new Date().toISOString(), valor_pago: valor, baixa_por: ctx.userId })
    .eq("id", cob.id);
  revalidatePath("/admin/financeiro");
  return error ? { erro: "Não foi possível dar baixa." } : { ok: "Baixa registrada." };
}

/** Desfaz uma baixa em dinheiro feita por engano. */
export async function desfazerBaixa(form: FormData) {
  const { supabase, cob } = await carregarCobranca(String(form.get("id") ?? ""));
  if (!cob || cob.status !== "pago" || cob.forma_pagamento !== "dinheiro") return;
  if (cob.asaas_payment_id) {
    const cred = await credencialDa(cob.escolinha_id);
    if (cred) {
      try {
        await desfazerRecebimentoEmDinheiro(cred.api_key, cob.asaas_payment_id);
      } catch {
        return;
      }
    }
  }
  await supabase.from("cobrancas").update({ status: "pendente", forma_pagamento: null, pago_em: null, valor_pago: null, baixa_por: null }).eq("id", cob.id);
  revalidatePath("/admin/financeiro");
}

/** Cancela uma cobrança em aberto (remove no Asaas também). */
export async function cancelarCobranca(form: FormData) {
  const { supabase, cob } = await carregarCobranca(String(form.get("id") ?? ""));
  if (!cob || cob.status !== "pendente") return;
  if (cob.asaas_payment_id) {
    const cred = await credencialDa(cob.escolinha_id);
    if (cred) {
      try {
        await removerCobranca(cred.api_key, cob.asaas_payment_id);
      } catch {
        return;
      }
    }
  }
  await supabase.from("cobrancas").update({ status: "cancelado" }).eq("id", cob.id);
  revalidatePath("/admin/financeiro");
}

/** Tenta de novo gerar o Pix (ex.: depois de cadastrar o CPF do responsável). */
export async function reemitirPix(_: EstadoAcao, form: FormData): Promise<EstadoAcao> {
  const { supabase, cob } = await carregarCobranca(String(form.get("id") ?? ""));
  if (!cob || cob.status !== "pendente") return { erro: "Cobrança não está em aberto." };
  if (cob.asaas_payment_id) return { erro: "Essa cobrança já tem Pix." };
  const [{ data: config }, { data: aluno }] = await Promise.all([
    supabase.from("financeiro_config").select("asaas_status, split_tipo, split_valor").eq("escolinha_id", cob.escolinha_id).maybeSingle(),
    supabase.from("alunos").select(SELECT_ALUNO_COBRANCA).eq("id", cob.aluno_id).single(),
  ]);
  if (config?.asaas_status !== "ativo") return { erro: "O Pix pelo Asaas ainda não foi ligado para a escolinha." };
  const cred = await credencialDa(cob.escolinha_id);
  if (!cred || !aluno) return { erro: "Conta Asaas não encontrada." };
  // O Asaas não aceita vencimento no passado; aqui no app o vencimento original continua valendo para o atraso
  const vencimento = cob.vencimento < hojeSP() ? hojeSP() : cob.vencimento;
  const erro = await emitirPix(
    supabase,
    cob.escolinha_id,
    cred,
    config as ConfigFinanceiro,
    { id: cob.id, valor: Number(cob.valor), vencimento, descricao: cob.descricao ?? "Mensalidade" },
    paraAlunoCobranca(aluno as never),
  );
  revalidatePath("/admin/financeiro");
  return erro ? { erro } : { ok: "Pix gerado." };
}
