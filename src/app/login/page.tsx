"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { criarClienteNavegador } from "@/lib/supabase/client";
import { normalizarEmail } from "@/lib/email";
import { normalizarTelefone } from "@/lib/telefone";
import { TelaPlataforma } from "@/components/tela-plataforma";

/** Login por celular fica desligado até termos um envio barato (WhatsApp via Meta). Ligue com NEXT_PUBLIC_LOGIN_CELULAR=1. */
const CELULAR_LIGADO = process.env.NEXT_PUBLIC_LOGIN_CELULAR === "1";

type Canal = "email" | "celular";

/** Traduz os erros do Supabase Auth para algo que a pessoa (ou o suporte) entenda. */
function mensagemDeErro(e: { code?: string; message?: string; status?: number }): string {
  switch (e.code) {
    case "email_provider_disabled":
      return "O login por e-mail ainda não foi ativado nesta plataforma. Avise a coordenação.";
    case "phone_provider_disabled":
      return "O login por celular ainda não foi ativado nesta plataforma. Avise a coordenação.";
    case "over_email_send_rate_limit":
    case "over_sms_send_rate_limit":
    case "over_request_rate_limit":
      return "Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo.";
    case "email_address_invalid":
      return "Esse e-mail não parece válido. Confira e tente de novo.";
    case "sms_send_failed":
      return "O SMS não pôde ser enviado para este número. Confira o celular e tente de novo.";
    case "otp_expired":
      return "Código vencido ou inválido. Peça um novo código.";
    case "invalid_credentials":
      return "Código inválido. Confira os números e tente de novo.";
    default:
      return `Não foi possível concluir agora (${e.code ?? e.status ?? "erro"}). Tente de novo em instantes.`;
  }
}

export default function Login() {
  const router = useRouter();
  const [canal, setCanal] = useState<Canal>("email");
  const [etapa, setEtapa] = useState<"contato" | "codigo">("contato");
  const [contato, setContato] = useState("");
  const [codigo, setCodigo] = useState("");
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("erro") === "link")
      setErro("O link do e-mail venceu ou foi aberto em outro aparelho. Peça um código novo aqui.");
  }, []);
  const [carregando, setCarregando] = useState(false);

  /** Identificador no formato que o Supabase espera, ou nulo se o que foi digitado não serve. */
  function destino(): { email: string } | { phone: string } | null {
    if (canal === "email") {
      const email = normalizarEmail(contato);
      return email ? { email } : null;
    }
    const tel = normalizarTelefone(contato);
    return tel ? { phone: "+" + tel } : null;
  }

  async function enviarCodigo(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    const d = destino();
    if (!d) return setErro(canal === "email" ? "Digite um e-mail válido, por exemplo nome@gmail.com." : "Digite o celular com DDD, por exemplo (48) 99999-9999.");
    setCarregando(true);
    const auth = criarClienteNavegador().auth;
    const { error } =
      "email" in d
        ? await auth.signInWithOtp({ email: d.email, options: { emailRedirectTo: `${window.location.origin}/auth/confirmar` } })
        : await auth.signInWithOtp(d);
    setCarregando(false);
    if (error) {
      console.error("signInWithOtp", error);
      return setErro(mensagemDeErro(error));
    }
    setCodigo("");
    setEtapa("codigo");
  }

  async function confirmar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    const d = destino()!;
    setCarregando(true);
    const auth = criarClienteNavegador().auth;
    const { error } =
      "email" in d
        ? await auth.verifyOtp({ email: d.email, token: codigo, type: "email" })
        : await auth.verifyOtp({ phone: d.phone, token: codigo, type: "sms" });
    setCarregando(false);
    if (error) {
      console.error("verifyOtp", error);
      return setErro(error.code === "otp_expired" || error.code === "invalid_credentials" ? mensagemDeErro(error) : "Código inválido ou vencido.");
    }
    router.replace("/");
    router.refresh();
  }

  function trocarCanal() {
    setCanal(canal === "email" ? "celular" : "email");
    setContato("");
    setErro(null);
  }

  const porEmail = canal === "email";

  return (
    <TelaPlataforma>
      <h1 className="text-2xl font-semibold">Entrar</h1>
      <p className="mt-1 text-white/70">
        {etapa === "codigo"
          ? porEmail
            ? `Enviamos um código para ${contato.trim().toLowerCase()}. Confira também a caixa de spam.`
            : "Enviamos um código por SMS."
          : porEmail
            ? "Use o e-mail cadastrado na escolinha. Vamos mandar um código para você entrar."
            : "Use o celular cadastrado na escolinha."}
      </p>

      {etapa === "contato" ? (
        <form onSubmit={enviarCodigo} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-white/80" htmlFor="contato">{porEmail ? "E-mail" : "Celular"}</label>
            {porEmail ? (
              <input id="contato" type="email" className="campo text-zinc-900" inputMode="email" autoComplete="email" autoCapitalize="none"
                placeholder="nome@gmail.com" value={contato} onChange={(e) => setContato(e.target.value)} />
            ) : (
              <input id="contato" className="campo text-zinc-900" inputMode="tel" autoComplete="tel" placeholder="(48) 99999-9999"
                value={contato} onChange={(e) => setContato(e.target.value)} />
            )}
          </div>
          <button className="botao-apito w-full" disabled={carregando}>
            {carregando ? "Enviando..." : porEmail ? "Receber código por e-mail" : "Receber código por SMS"}
          </button>
          {CELULAR_LIGADO && (
            <button type="button" className="w-full text-sm text-white/60 underline" onClick={trocarCanal}>
              {porEmail ? "Entrar com o celular" : "Entrar com o e-mail"}
            </button>
          )}
        </form>
      ) : (
        <form onSubmit={confirmar} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-white/80" htmlFor="cod">Código recebido</label>
            <input id="cod" className="campo tracking-widest text-zinc-900" inputMode="numeric" autoComplete="one-time-code" maxLength={8}
              value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ""))} />
          </div>
          <button className="botao-apito w-full" disabled={carregando || codigo.length < 6}>{carregando ? "Confirmando..." : "Entrar"}</button>
          <button type="button" className="w-full text-sm text-white/60 underline" onClick={() => setEtapa("contato")}>
            {porEmail ? "Trocar e-mail ou reenviar" : "Trocar número ou reenviar"}
          </button>
        </form>
      )}
      {erro && <p className="mt-4 text-sm text-red-300">{erro}</p>}
    </TelaPlataforma>
  );
}
