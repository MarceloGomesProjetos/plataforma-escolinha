import Link from "next/link";
import { notFound } from "next/navigation";
import { exigirSuperusuario } from "@/lib/contexto";
import { ambienteAsaas } from "@/lib/asaas";
import { criarClienteServidor } from "@/lib/supabase/server";
import { alternarAsaas } from "../actions";
import { FormContaExistente, FormSplit, FormSubconta } from "../formularios";

/** Superusuário liga o Asaas de uma escolinha e define a taxa da plataforma. */
export default async function FinanceiroEscolinha({ params }: { params: Promise<{ id: string }> }) {
  await exigirSuperusuario();
  const { id } = await params;
  const supabase = await criarClienteServidor();
  const [{ data: esc }, { data: config }, { data: admin }] = await Promise.all([
    supabase.from("escolinhas").select("id, nome, razao_social, cnpj, endereco, whatsapp").eq("id", id).maybeSingle(),
    supabase.from("financeiro_config").select("asaas_status, asaas_conta_id, asaas_wallet_id, asaas_email, split_tipo, split_valor").eq("escolinha_id", id).maybeSingle(),
    supabase.from("equipe").select("email, telefone").eq("escolinha_id", id).eq("papel", "admin").eq("ativo", true).limit(1).maybeSingle(),
  ]);
  if (!esc) notFound();
  const ligada = !!config?.asaas_wallet_id || !!config?.asaas_email;
  const ambiente = ambienteAsaas();

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-semibold">Financeiro · {esc.nome}</h1>
        <Link href="/plataforma" className="ml-auto text-sm text-zinc-500 underline">Escolinhas</Link>
      </div>
      <div className="cartao space-y-1 text-sm">
        <p>
          Ambiente Asaas: <b>{ambiente === "producao" ? "produção" : "sandbox (testes)"}</b> · Pix:{" "}
          <b className={config?.asaas_status === "ativo" ? "text-green-700" : "text-zinc-600"}>{config?.asaas_status === "ativo" ? "ligado" : "desligado"}</b>
        </p>
        {config?.asaas_conta_id && <p>Subconta: {config.asaas_conta_id}</p>}
        {config?.asaas_wallet_id && <p>Carteira (walletId): {config.asaas_wallet_id}</p>}
        {config?.asaas_email && <p>E-mail da conta: {config.asaas_email}</p>}
        {ligada && (
          <form action={alternarAsaas} className="pt-2">
            <input type="hidden" name="escolinha_id" value={esc.id} />
            <input type="hidden" name="status" value={config?.asaas_status === "ativo" ? "desligado" : "ativo"} />
            <button className="botao-sec py-1 text-sm">{config?.asaas_status === "ativo" ? "Desligar Pix" : "Ligar Pix de novo"}</button>
          </form>
        )}
      </div>
      {!ligada && (
        <>
          <FormSubconta
            escolinhaId={esc.id}
            p={{ nome: esc.razao_social ?? esc.nome, cnpj: esc.cnpj ?? "", endereco: esc.endereco ?? "", email: admin?.email ?? "", telefone: (admin?.telefone ?? esc.whatsapp ?? "").replace(/^55/, "") }}
          />
          <FormContaExistente escolinhaId={esc.id} email={admin?.email ?? ""} />
        </>
      )}
      <FormSplit escolinhaId={esc.id} tipo={config?.split_tipo ?? "percentual"} valor={Number(config?.split_valor ?? 0)} />
    </>
  );
}
