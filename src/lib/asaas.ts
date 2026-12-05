// Cliente da API do Asaas (v3). Só para uso no servidor: recebe chaves de API.
// Variáveis do Worker: ASAAS_API_KEY (conta raiz da FloripaShort, cria subcontas),
// ASAAS_WALLET_ID (carteira da FloripaShort que recebe o split) e ASAAS_AMBIENTE (sandbox | producao).

export class ErroAsaas extends Error {}

export function ambienteAsaas(): "sandbox" | "producao" {
  const v = (process.env.ASAAS_AMBIENTE ?? "sandbox").toLowerCase();
  return v === "producao" || v === "production" || v === "prod" ? "producao" : "sandbox";
}

function baseUrl() {
  return ambienteAsaas() === "producao" ? "https://api.asaas.com/v3" : "https://api-sandbox.asaas.com/v3";
}

export function chaveRaiz(): string {
  const k = process.env.ASAAS_API_KEY;
  if (!k) throw new ErroAsaas("Falta a variável ASAAS_API_KEY no Worker.");
  return k;
}

async function chamar<T>(apiKey: string, metodo: string, caminho: string, corpo?: unknown): Promise<T> {
  const r = await fetch(baseUrl() + caminho, {
    method: metodo,
    headers: { access_token: apiKey, "Content-Type": "application/json", "User-Agent": "ApitoNaBase" },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
    cache: "no-store",
  });
  const texto = await r.text();
  let json: Record<string, unknown> = {};
  try {
    json = texto ? JSON.parse(texto) : {};
  } catch {
    // resposta sem JSON
  }
  if (!r.ok) {
    const erros = (json.errors as { description?: string }[] | undefined)?.map((e) => e.description).filter(Boolean).join(" ");
    throw new ErroAsaas(erros || `Asaas respondeu ${r.status}`);
  }
  return json as T;
}

// ---------------------------------------------------------------------------
// Conta e subcontas
// ---------------------------------------------------------------------------
export type DadosSubconta = {
  name: string;
  email: string;
  cpfCnpj: string;
  companyType?: "MEI" | "LIMITED" | "INDIVIDUAL" | "ASSOCIATION";
  birthDate?: string;
  mobilePhone: string;
  address: string;
  addressNumber: string;
  province: string;
  postalCode: string;
  incomeValue: number;
};

export async function criarSubconta(dados: DadosSubconta) {
  return chamar<{ id: string; walletId: string; apiKey: string }>(chaveRaiz(), "POST", "/accounts", dados);
}

/** Carteira (walletId) da conta dona da chave. Usado ao ligar uma conta Asaas que já existe. */
export async function carteiraDaConta(apiKey: string): Promise<string | null> {
  const r = await chamar<{ data: { id: string }[] }>(apiKey, "GET", "/wallets");
  return r.data?.[0]?.id ?? null;
}

export const EVENTOS_WEBHOOK = [
  "PAYMENT_CONFIRMED",
  "PAYMENT_RECEIVED",
  "PAYMENT_OVERDUE",
  "PAYMENT_DELETED",
  "PAYMENT_RESTORED",
  "PAYMENT_REFUNDED",
  "PAYMENT_RECEIVED_IN_CASH_UNDONE",
];

export async function criarWebhook(apiKey: string, url: string, email: string, authToken: string) {
  return chamar<{ id: string }>(apiKey, "POST", "/webhooks", {
    name: "ApitoNaBase",
    url,
    email,
    enabled: true,
    interrupted: false,
    apiVersion: 3,
    authToken,
    sendType: "SEQUENTIALLY",
    events: EVENTOS_WEBHOOK,
  });
}

// ---------------------------------------------------------------------------
// Clientes e cobranças
// ---------------------------------------------------------------------------
export async function criarCliente(
  apiKey: string,
  c: { name: string; cpfCnpj: string; email?: string | null; mobilePhone?: string | null; externalReference?: string },
) {
  return chamar<{ id: string }>(apiKey, "POST", "/customers", {
    name: c.name,
    cpfCnpj: c.cpfCnpj,
    email: c.email || undefined,
    mobilePhone: c.mobilePhone || undefined,
    externalReference: c.externalReference,
    // O app avisa a família; e-mail/SMS do Asaas ficam desligados (SMS e WhatsApp têm custo)
    notificationDisabled: true,
  });
}

export type Split = { walletId: string; percentualValue?: number; fixedValue?: number };

export async function criarCobrancaPix(
  apiKey: string,
  c: { customer: string; value: number; dueDate: string; description: string; externalReference: string; split?: Split[] },
) {
  return chamar<{ id: string; invoiceUrl: string; status: string }>(apiKey, "POST", "/payments", {
    ...c,
    billingType: "PIX",
    split: c.split?.length ? c.split : undefined,
  });
}

export async function qrCodePix(apiKey: string, paymentId: string) {
  return chamar<{ encodedImage: string; payload: string; expirationDate: string }>(apiKey, "GET", `/payments/${paymentId}/pixQrCode`);
}

export async function receberEmDinheiro(apiKey: string, paymentId: string, paymentDate: string, value: number) {
  return chamar(apiKey, "POST", `/payments/${paymentId}/receiveInCash`, { paymentDate, value, notifyCustomer: false });
}

export async function desfazerRecebimentoEmDinheiro(apiKey: string, paymentId: string) {
  return chamar(apiKey, "POST", `/payments/${paymentId}/undoReceivedInCash`);
}

export async function removerCobranca(apiKey: string, paymentId: string) {
  return chamar(apiKey, "DELETE", `/payments/${paymentId}`);
}

/** Token aleatório para autenticar o webhook (header asaas-access-token). */
export function novoToken(): string {
  const b = new Uint8Array(32);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}
