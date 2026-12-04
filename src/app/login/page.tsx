"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { criarClienteNavegador } from "@/lib/supabase/client";
import { normalizarTelefone } from "@/lib/telefone";
import { TelaPlataforma } from "@/components/tela-plataforma";

/** Traduz os erros do Supabase Auth para algo que a pessoa (ou o suporte) entenda. */
function mensagemDeErro(e: { code?: string; message?: string; status?: number }): string {
  switch (e.code) {
    case "phone_provider_disabled":
      return "O login por celular ainda não foi ativado nesta plataforma. Avise a coordenação.";
    case "over_sms_send_rate_limit":
    case "over_request_rate_limit":
      return "Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo.";
    case "sms_send_failed":
      return "O SMS não pôde ser enviado para este número. Confira o celular e tente de novo.";
    case "otp_expired":
      return "Código vencido. Peça um novo código.";
    case "invalid_credentials":
      return "Código inválido. Confira os números e tente de novo.";
    default:
      return `Não foi possível concluir agora (${e.code ?? e.status ?? "erro"}). Tente de novo em instantes.`;
  }
}

export default function Login() {
  const router = useRouter();
  const [etapa, setEtapa] = useState<"telefone" | "codigo">("telefone");
  const [telefone, setTelefone] = useState("");
  const [codigo, setCodigo] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  async function enviarCodigo(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    const tel = normalizarTelefone(telefone);
    if (!tel) return setErro("Digite o celular com DDD, por exemplo (48) 99999-9999.");
    setCarregando(true);
    const { error } = await criarClienteNavegador().auth.signInWithOtp({ phone: "+" + tel });
    setCarregando(false);
    if (error) {
      console.error("signInWithOtp", error);
      return setErro(mensagemDeErro(error));
    }
    setEtapa("codigo");
  }

  async function confirmar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    const tel = normalizarTelefone(telefone)!;
    setCarregando(true);
    const { error } = await criarClienteNavegador().auth.verifyOtp({ phone: "+" + tel, token: codigo, type: "sms" });
    setCarregando(false);
    if (error) {
      console.error("verifyOtp", error);
      return setErro(error.code === "otp_expired" || error.code === "invalid_credentials" ? mensagemDeErro(error) : "Código inválido ou vencido.");
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <TelaPlataforma>
      <h1 className="text-2xl font-semibold">Entrar</h1>
      <p className="mt-1 text-white/70">Use o celular cadastrado na escolinha.</p>

      {etapa === "telefone" ? (
        <form onSubmit={enviarCodigo} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-white/80" htmlFor="tel">Celular</label>
            <input id="tel" className="campo text-zinc-900" inputMode="tel" autoComplete="tel" placeholder="(48) 99999-9999"
              value={telefone} onChange={(e) => setTelefone(e.target.value)} />
          </div>
          <button className="botao-apito w-full" disabled={carregando}>{carregando ? "Enviando..." : "Receber código por SMS"}</button>
        </form>
      ) : (
        <form onSubmit={confirmar} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-white/80" htmlFor="cod">Código de 6 dígitos</label>
            <input id="cod" className="campo tracking-widest text-zinc-900" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
              value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ""))} />
          </div>
          <button className="botao-apito w-full" disabled={carregando || codigo.length < 6}>{carregando ? "Confirmando..." : "Entrar"}</button>
          <button type="button" className="w-full text-sm text-white/60 underline" onClick={() => setEtapa("telefone")}>Trocar número</button>
        </form>
      )}
      {erro && <p className="mt-4 text-sm text-red-300">{erro}</p>}
    </TelaPlataforma>
  );
}
