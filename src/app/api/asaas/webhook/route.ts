import { NextResponse, type NextRequest } from "next/server";
import { criarClienteServico } from "@/lib/supabase/servico";

/**
 * Webhook do Asaas (um endereço para todas as escolinhas): /api/asaas/webhook
 * O app cadastra este endereço em cada conta ao ligar o Asaas, com um token próprio da escolinha,
 * que chega no header asaas-access-token. Sempre responde 200 para eventos válidos, mesmo os que
 * ignora, para o Asaas não pausar a fila.
 */
type Pagamento = {
  id: string;
  status?: string;
  value?: number;
  netValue?: number;
  billingType?: string;
  paymentDate?: string | null;
  clientPaymentDate?: string | null;
  confirmedDate?: string | null;
  externalReference?: string | null;
};

export async function POST(req: NextRequest) {
  const token = req.headers.get("asaas-access-token") ?? "";
  if (token.length < 32) return NextResponse.json({ erro: "token" }, { status: 401 });

  const db = criarClienteServico();
  const { data: cred } = await db.from("asaas_credenciais").select("escolinha_id").eq("webhook_token", token).maybeSingle();
  if (!cred) return NextResponse.json({ erro: "token" }, { status: 401 });

  const corpo = (await req.json().catch(() => null)) as { event?: string; payment?: Pagamento } | null;
  const pg = corpo?.payment;
  if (!corpo?.event || !pg?.id) return NextResponse.json({ ok: true, ignorado: "sem pagamento" });

  let { data: cob } = await db
    .from("cobrancas")
    .select("id, status, forma_pagamento")
    .eq("escolinha_id", cred.escolinha_id)
    .eq("asaas_payment_id", pg.id)
    .maybeSingle();
  // Corrida rara: o webhook chegou antes de gravarmos o id. A cobrança vai no externalReference.
  if (!cob && pg.externalReference && /^[0-9a-f-]{36}$/.test(pg.externalReference)) {
    ({ data: cob } = await db
      .from("cobrancas")
      .select("id, status, forma_pagamento")
      .eq("escolinha_id", cred.escolinha_id)
      .eq("id", pg.externalReference)
      .maybeSingle());
  }
  if (!cob) return NextResponse.json({ ok: true, ignorado: "cobrança fora do app" });

  let mudanca: Record<string, unknown> | null = null;
  switch (corpo.event) {
    case "PAYMENT_CONFIRMED":
    case "PAYMENT_RECEIVED": {
      const dinheiro = pg.status === "RECEIVED_IN_CASH";
      const data = pg.clientPaymentDate || pg.paymentDate || pg.confirmedDate;
      mudanca = {
        status: "pago",
        asaas_payment_id: pg.id,
        forma_pagamento: dinheiro ? "dinheiro" : pg.billingType === "PIX" ? "pix" : cob.forma_pagamento ?? "outro",
        pago_em: data ? new Date(`${data.slice(0, 10)}T12:00:00-03:00`).toISOString() : new Date().toISOString(),
        valor_pago: pg.value ?? null,
        valor_liquido: dinheiro ? null : pg.netValue ?? null,
        erro_asaas: null,
      };
      // Baixa manual já feita no app: mantém quem deu baixa e quando
      if (cob.status === "pago" && cob.forma_pagamento === "dinheiro") mudanca = null;
      break;
    }
    case "PAYMENT_DELETED":
      if (cob.status !== "pago") mudanca = { status: "cancelado" };
      break;
    case "PAYMENT_RESTORED":
      mudanca = { status: "pendente" };
      break;
    case "PAYMENT_REFUNDED":
      mudanca = { status: "estornado" };
      break;
    case "PAYMENT_RECEIVED_IN_CASH_UNDONE":
      mudanca = { status: "pendente", forma_pagamento: null, pago_em: null, valor_pago: null, valor_liquido: null, baixa_por: null };
      break;
    // PAYMENT_OVERDUE: o app calcula atraso pela data de vencimento
  }
  if (mudanca) {
    const { error } = await db.from("cobrancas").update(mudanca).eq("id", cob.id);
    if (error) {
      console.error("webhook asaas: erro ao gravar", error.message);
      return NextResponse.json({ erro: "gravar" }, { status: 500 });
    }
  }
  return NextResponse.json({ ok: true });
}
