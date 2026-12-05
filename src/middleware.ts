import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PUBLICAS = ["/login", "/auth/", "/feras", "/manifest.webmanifest", "/sw.js", "/offline", "/api/asaas/webhook"];

// Primeiros segmentos usados pelo app. Qualquer outro endereço de um segmento só (/<slug>)
// é a landing pública de uma escolinha.
const RESERVADAS = new Set(["admin", "treinador", "responsavel", "sem-acesso", "login", "offline", "api", "plataforma", "escolher-perfil", "auth"]);

function ehLanding(caminho: string) {
  const m = caminho.match(/^\/([a-z0-9-]+)\/?$/);
  return !!m && !RESERVADAS.has(m[1]);
}

const AVISO_CONFIG = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Configuração pendente</title><body style="font-family:system-ui;background:#051a39;color:#fff;display:grid;place-items:center;min-height:100vh;margin:0;padding:24px"><div style="max-width:28rem"><h1>Configuração pendente</h1><p>Faltam as variáveis <code>NEXT_PUBLIC_SUPABASE_URL</code> e/ou <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>. Cadastre as duas nas variáveis de build e nas variáveis do Worker e faça um novo deploy.</p></div></body></html>`;

export async function middleware(request: NextRequest) {
  // Landing pública (/feras e /<slug>): não depende de sessão
  if (ehLanding(request.nextUrl.pathname)) return NextResponse.next();
  // Webhook do Asaas: autenticado pelo token da escolinha, sem sessão
  if (request.nextUrl.pathname.startsWith("/api/asaas/webhook")) return NextResponse.next();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !chave) {
    console.error("Configuração ausente: NEXT_PUBLIC_SUPABASE_URL ou NEXT_PUBLIC_SUPABASE_ANON_KEY");
    return new NextResponse(AVISO_CONFIG, { status: 503, headers: { "content-type": "text/html; charset=utf-8" } });
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    url,
    chave,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(lista) {
          lista.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          lista.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Visitante sem login na raiz vê a landing da escolinha, se configurada
  // (variável do Worker PAGINA_INICIAL_PUBLICA, ex.: /feras). Sem ela, vai para o login.
  const inicial = process.env.PAGINA_INICIAL_PUBLICA;
  if (!user && request.nextUrl.pathname === "/" && inicial?.startsWith("/")) {
    const url = request.nextUrl.clone();
    url.pathname = inicial;
    return NextResponse.rewrite(url);
  }

  const publica = PUBLICAS.some((p) => request.nextUrl.pathname.startsWith(p));
  if (!user && !publica) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icons/|.*\\.(?:png|svg|jpg|jpeg|webp)$).*)"],
};
