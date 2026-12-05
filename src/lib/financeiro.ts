// Regras do financeiro que rodam no servidor: emitir o Pix de uma mensalidade no Asaas da escolinha.
import type { SupabaseClient } from "@supabase/supabase-js";
import { criarCliente, criarCobrancaPix, ErroAsaas, qrCodePix, type Split } from "./asaas";
import { cpfValido, limparCpf } from "./cpf";
import { criarClienteServico } from "./supabase/servico";

export const STATUS_COBRANCA = ["pendente", "pago", "cancelado", "estornado"] as const;
export type StatusCobranca = (typeof STATUS_COBRANCA)[number];

/** Data de hoje no fuso de Brasília, AAAA-MM-DD. */
export function hojeSP(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
}

/** "2027-02" -> "2027-02-01". Nulo se inválido. */
export function competenciaDe(mes: string | undefined | null): string | null {
  return mes && /^\d{4}-(0[1-9]|1[0-2])$/.test(mes) ? `${mes}-01` : null;
}

export function mesAtualSP(): string {
  return hojeSP().slice(0, 7);
}

export function rotuloMes(competencia: string): string {
  const [a, m] = competencia.split("-");
  const nomes = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  return `${nomes[Number(m) - 1]} de ${a}`;
}

export function reais(v: number | string | null | undefined): string {
  return Number(v ?? 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function dataBR(d: string | null | undefined): string {
  if (!d) return "";
  const [a, m, dia] = d.slice(0, 10).split("-");
  return `${dia}/${m}/${a}`;
}

/** Vencimento do mês: dia configurado (1 a 28). Se já passou, vence hoje (o Asaas não aceita data no passado). */
export function vencimentoDe(competencia: string, dia: number): string {
  const v = `${competencia.slice(0, 8)}${String(dia).padStart(2, "0")}`;
  const hoje = hojeSP();
  return v < hoje ? hoje : v;
}

export function valorComDesconto(padrao: number, descontoPct: number): number {
  return Math.round(padrao * (1 - (descontoPct || 0) / 100) * 100) / 100;
}

export type Responsavel = { id: string; nome: string; cpf: string | null; email: string | null; telefone: string | null };
export type AlunoCobranca = {
  id: string;
  nome: string;
  cpf: string | null;
  responsaveis: { principal: boolean; responsavel: Responsavel }[];
};

/** Quem paga no Asaas: responsável com CPF válido (o principal primeiro); sem isso, o CPF do aluno. */
export function escolherPagador(aluno: AlunoCobranca) {
  const ordenados = [...aluno.responsaveis].sort((a, b) => Number(b.principal) - Number(a.principal));
  const comCpf = ordenados.find((r) => cpfValido(limparCpf(r.responsavel.cpf)));
  if (comCpf) {
    const r = comCpf.responsavel;
    return { nome: r.nome, cpf: limparCpf(r.cpf), email: r.email, telefone: r.telefone, responsavelId: r.id };
  }
  const principal = ordenados[0]?.responsavel ?? null;
  if (aluno.cpf && cpfValido(aluno.cpf)) {
    return { nome: aluno.nome, cpf: aluno.cpf, email: principal?.email ?? null, telefone: principal?.telefone ?? null, responsavelId: principal?.id ?? null };
  }
  return { nome: null, cpf: null, email: null, telefone: null, responsavelId: principal?.id ?? null };
}

export type Credencial = { api_key: string };
export type ConfigFinanceiro = {
  asaas_status: "desligado" | "ativo";
  split_tipo: "percentual" | "fixo";
  split_valor: number;
};

/** Lê a chave do Asaas da escolinha (service role). Nulo se a escolinha não tem Asaas ligado. */
export async function credencialDa(escolinhaId: string): Promise<Credencial | null> {
  const { data } = await criarClienteServico().from("asaas_credenciais").select("api_key").eq("escolinha_id", escolinhaId).maybeSingle();
  return data;
}

function splitDe(config: ConfigFinanceiro): Split[] {
  const carteira = process.env.ASAAS_WALLET_ID;
  const v = Number(config.split_valor);
  if (!carteira || !v) return [];
  return [config.split_tipo === "fixo" ? { walletId: carteira, fixedValue: v } : { walletId: carteira, percentualValue: v }];
}

/**
 * Cria a cobrança Pix no Asaas para uma mensalidade já gravada e guarda QR e copia e cola.
 * Erros ficam em cobrancas.erro_asaas (a mensalidade continua valendo para baixa manual).
 */
export async function emitirPix(
  db: SupabaseClient,
  escolinhaId: string,
  cred: Credencial,
  config: ConfigFinanceiro,
  cobranca: { id: string; valor: number; vencimento: string; descricao: string },
  aluno: AlunoCobranca,
): Promise<string | null> {
  const pagador = escolherPagador(aluno);
  try {
    if (!pagador.cpf || !pagador.nome) throw new ErroAsaas("Falta CPF do responsável (ou do aluno) para gerar o Pix.");
    const servico = criarClienteServico();
    const { data: cache } = await servico.from("asaas_clientes").select("customer_id").eq("escolinha_id", escolinhaId).eq("cpf_cnpj", pagador.cpf).maybeSingle();
    let customer = cache?.customer_id as string | undefined;
    if (!customer) {
      const c = await criarCliente(cred.api_key, {
        name: pagador.nome,
        cpfCnpj: pagador.cpf,
        email: pagador.email,
        mobilePhone: pagador.telefone?.replace(/^55/, ""),
        externalReference: pagador.responsavelId ?? aluno.id,
      });
      customer = c.id;
      await servico.from("asaas_clientes").upsert({ escolinha_id: escolinhaId, cpf_cnpj: pagador.cpf, customer_id: customer });
    }
    const pg = await criarCobrancaPix(cred.api_key, {
      customer,
      value: Number(cobranca.valor),
      dueDate: cobranca.vencimento,
      description: cobranca.descricao,
      externalReference: cobranca.id,
      split: splitDe(config),
    });
    // Grava o id antes do QR: se o QR falhar, a cobrança já está ligada ao Asaas
    await db.from("cobrancas").update({ asaas_payment_id: pg.id, asaas_fatura_url: pg.invoiceUrl, responsavel_id: pagador.responsavelId, erro_asaas: null }).eq("id", cobranca.id);
    const qr = await qrCodePix(cred.api_key, pg.id);
    await db.from("cobrancas").update({ pix_copia_cola: qr.payload, pix_qr_base64: qr.encodedImage, pix_expira_em: qr.expirationDate ? new Date(qr.expirationDate.replace(" ", "T") + "-03:00").toISOString() : null }).eq("id", cobranca.id);
    return null;
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Erro ao falar com o Asaas";
    await db.from("cobrancas").update({ erro_asaas: msg.slice(0, 500), responsavel_id: pagador.responsavelId }).eq("id", cobranca.id);
    return msg;
  }
}

/** Busca de novo o QR de uma cobrança (quando o salvo expirou). Usa a service role: chamado na tela do responsável. */
export async function renovarQr(escolinhaId: string, cobrancaId: string, paymentId: string) {
  try {
    const cred = await credencialDa(escolinhaId);
    if (!cred) return null;
    const qr = await qrCodePix(cred.api_key, paymentId);
    const dados = { pix_copia_cola: qr.payload, pix_qr_base64: qr.encodedImage, pix_expira_em: qr.expirationDate ? new Date(qr.expirationDate.replace(" ", "T") + "-03:00").toISOString() : null };
    await criarClienteServico().from("cobrancas").update(dados).eq("id", cobrancaId);
    return dados;
  } catch {
    return null;
  }
}

/** Seleção padrão de um aluno com responsáveis, para montar AlunoCobranca. */
export const SELECT_ALUNO_COBRANCA =
  "id, nome, cpf, desconto_percentual, aluno_responsaveis(principal, responsaveis(id, nome, cpf, email, telefone))";

type AlunoBruto = {
  id: string;
  nome: string;
  cpf: string | null;
  desconto_percentual: number;
  aluno_responsaveis: { principal: boolean; responsaveis: Responsavel | Responsavel[] | null }[];
};

export function paraAlunoCobranca(a: AlunoBruto): AlunoCobranca & { desconto_percentual: number } {
  return {
    id: a.id,
    nome: a.nome,
    cpf: a.cpf,
    desconto_percentual: Number(a.desconto_percentual ?? 0),
    responsaveis: (a.aluno_responsaveis ?? [])
      .map((ar) => ({ principal: ar.principal, responsavel: Array.isArray(ar.responsaveis) ? ar.responsaveis[0] : ar.responsaveis }))
      .filter((x): x is { principal: boolean; responsavel: Responsavel } => !!x.responsavel),
  };
}
