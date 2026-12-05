"use server";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { exigirSuperusuario } from "@/lib/contexto";
import { criarClienteServidor } from "@/lib/supabase/server";
import { criarClienteServico } from "@/lib/supabase/servico";
import { carteiraDaConta, criarSubconta, criarWebhook, ErroAsaas, novoToken, type DadosSubconta } from "@/lib/asaas";
import { normalizarEmail } from "@/lib/email";

export type Estado = { erro?: string; ok?: string };

async function urlWebhook() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  return `https://${host}/api/asaas/webhook`;
}

function msg(e: unknown) {
  return e instanceof ErroAsaas || e instanceof Error ? e.message : "Erro inesperado";
}

/** Guarda a chave, cadastra o webhook na conta e liga o Pix para a escolinha. */
async function ligar(escolinhaId: string, apiKey: string, walletId: string | null, contaId: string | null, email: string) {
  const token = novoToken();
  const url = await urlWebhook();
  if (url.includes("localhost")) throw new Error("Ligue o Asaas pelo endereço público do app (o Asaas não alcança localhost).");
  await criarWebhook(apiKey, url, email, token);
  const servico = criarClienteServico();
  const { error } = await servico.from("asaas_credenciais").upsert({ escolinha_id: escolinhaId, api_key: apiKey, webhook_token: token });
  if (error) throw new Error("Não foi possível guardar a chave: " + error.message);
  const supabase = await criarClienteServidor();
  const { error: e2 } = await supabase.from("financeiro_config").upsert({
    escolinha_id: escolinhaId,
    asaas_status: "ativo",
    asaas_wallet_id: walletId,
    asaas_conta_id: contaId,
    asaas_email: email,
    atualizado_em: new Date().toISOString(),
  });
  if (e2) throw new Error("Não foi possível salvar a configuração: " + e2.message);
}

/** Cria a subconta Asaas da escolinha (no CNPJ dela) a partir da conta da FloripaShort. */
export async function criarSubcontaAsaas(_: Estado, form: FormData): Promise<Estado> {
  await exigirSuperusuario();
  const escolinhaId = String(form.get("escolinha_id") ?? "");
  const g = (k: string) => String(form.get(k) ?? "").trim();
  const email = normalizarEmail(g("email"));
  const cpfCnpj = g("cpfCnpj").replace(/\D/g, "");
  if (!email) return { erro: "E-mail inválido." };
  if (cpfCnpj.length !== 14 && cpfCnpj.length !== 11) return { erro: "Informe o CNPJ (ou CPF) da escolinha." };
  const dados: DadosSubconta = {
    name: g("name"),
    email,
    cpfCnpj,
    companyType: cpfCnpj.length === 14 ? (g("companyType") as DadosSubconta["companyType"]) : undefined,
    birthDate: cpfCnpj.length === 11 ? g("birthDate") || undefined : undefined,
    mobilePhone: g("mobilePhone").replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, ""),
    address: g("address"),
    addressNumber: g("addressNumber"),
    province: g("province"),
    postalCode: g("postalCode").replace(/\D/g, ""),
    incomeValue: Number(g("incomeValue").replace(/\./g, "").replace(",", ".")),
  };
  if (!dados.name || !dados.address || !dados.addressNumber || !dados.province || dados.postalCode.length !== 8 || !(dados.incomeValue > 0)) {
    return { erro: "Preencha nome, endereço completo, CEP e faturamento mensal." };
  }
  const supabase = await criarClienteServidor();
  const { data: esc } = await supabase.from("escolinhas").select("id").eq("id", escolinhaId).maybeSingle();
  if (!esc) return { erro: "Escolinha não encontrada." };
  const { data: jaTem } = await criarClienteServico().from("asaas_credenciais").select("escolinha_id").eq("escolinha_id", escolinhaId).maybeSingle();
  if (jaTem) return { erro: "Esta escolinha já tem conta Asaas ligada." };

  let sub;
  try {
    sub = await criarSubconta(dados);
  } catch (e) {
    return { erro: `Asaas: ${msg(e)}` };
  }
  try {
    await ligar(escolinhaId, sub.apiKey, sub.walletId, sub.id, email);
  } catch (e) {
    // A subconta existe: guarda a chave mesmo assim para não perder (ela só aparece na criação)
    await criarClienteServico().from("asaas_credenciais").upsert({ escolinha_id: escolinhaId, api_key: sub.apiKey, webhook_token: novoToken() });
    await supabase.from("financeiro_config").upsert({ escolinha_id: escolinhaId, asaas_wallet_id: sub.walletId, asaas_conta_id: sub.id, asaas_email: email });
    return { erro: `Subconta criada (${sub.id}), mas faltou ligar: ${msg(e)}. Use "Ligar conta existente" com a chave da subconta ou fale com o suporte.` };
  }
  revalidatePath(`/plataforma/financeiro/${escolinhaId}`);
  return { ok: "Subconta criada e Pix ligado. A escolinha recebe um e-mail do Asaas para criar a senha e acompanhar os recebimentos." };
}

/** Liga uma conta Asaas que a escolinha já tem, pela chave de API dela. */
export async function ligarContaExistente(_: Estado, form: FormData): Promise<Estado> {
  await exigirSuperusuario();
  const escolinhaId = String(form.get("escolinha_id") ?? "");
  const apiKey = String(form.get("api_key") ?? "").trim();
  const email = normalizarEmail(String(form.get("email") ?? ""));
  if (!apiKey.startsWith("$aact_")) return { erro: "A chave de API do Asaas começa com $aact_." };
  if (!email) return { erro: "Informe um e-mail para avisos do webhook." };
  try {
    const carteira = await carteiraDaConta(apiKey);
    await ligar(escolinhaId, apiKey, carteira, null, email);
  } catch (e) {
    return { erro: msg(e) };
  }
  revalidatePath(`/plataforma/financeiro/${escolinhaId}`);
  return { ok: "Conta ligada e webhook cadastrado." };
}

/** Taxa da plataforma por cobrança (split para a carteira da FloripaShort). */
export async function salvarSplit(_: Estado, form: FormData): Promise<Estado> {
  await exigirSuperusuario();
  const escolinhaId = String(form.get("escolinha_id") ?? "");
  const tipo = String(form.get("split_tipo")) === "fixo" ? "fixo" : "percentual";
  const valor = Number(String(form.get("split_valor") ?? "0").replace(",", "."));
  if (!(valor >= 0) || (tipo === "percentual" && valor > 50)) return { erro: "Valor inválido (percentual até 50%)." };
  if (valor > 0 && !process.env.ASAAS_WALLET_ID) return { erro: "Falta a variável ASAAS_WALLET_ID no Worker." };
  const supabase = await criarClienteServidor();
  const { error } = await supabase.from("financeiro_config").upsert({ escolinha_id: escolinhaId, split_tipo: tipo, split_valor: valor, atualizado_em: new Date().toISOString() });
  revalidatePath(`/plataforma/financeiro/${escolinhaId}`);
  return error ? { erro: error.message } : { ok: "Taxa salva. Vale para as próximas cobranças." };
}

/** Desliga o Pix (cobranças novas ficam só com baixa manual). A chave continua guardada. */
export async function alternarAsaas(form: FormData) {
  await exigirSuperusuario();
  const escolinhaId = String(form.get("escolinha_id") ?? "");
  const status = String(form.get("status")) === "ativo" ? "ativo" : "desligado";
  if (status === "ativo") {
    const { data } = await criarClienteServico().from("asaas_credenciais").select("escolinha_id").eq("escolinha_id", escolinhaId).maybeSingle();
    if (!data) return;
  }
  const supabase = await criarClienteServidor();
  await supabase.from("financeiro_config").upsert({ escolinha_id: escolinhaId, asaas_status: status, atualizado_em: new Date().toISOString() });
  revalidatePath(`/plataforma/financeiro/${escolinhaId}`);
}
