import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { criarClienteServidor } from "@/lib/supabase/server";

/**
 * Plano B do login por e-mail: se o modelo do Supabase mandar link em vez do código,
 * o link cai aqui e a sessão é aberta do mesmo jeito.
 * Aceita ?code= (fluxo PKCE) e ?token_hash=&type= (link montado no modelo).
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = (url.searchParams.get("type") ?? "email") as EmailOtpType;
  const supabase = await criarClienteServidor();

  let ok = false;
  if (code) ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  else if (tokenHash) ok = !(await supabase.auth.verifyOtp({ token_hash: tokenHash, type })).error;

  const destino = url.clone();
  destino.search = "";
  destino.pathname = ok ? "/" : "/login";
  if (!ok) destino.searchParams.set("erro", "link");
  return NextResponse.redirect(destino);
}
