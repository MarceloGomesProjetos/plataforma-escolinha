import Link from "next/link";
import type { Escolinha } from "@/lib/tipos";
import { BotaoSair } from "./botao-sair";

/**
 * Cabeçalho com a marca da escolinha (white-label) e as cores aplicadas por variável CSS.
 * Para o super admin (dono da plataforma) mostra a marca ApitoNaBase e, abaixo, a escolinha que está vendo.
 */
export function Cabecalho({
  escolinha,
  links,
  plataforma = false,
  trocarPerfil = false,
}: {
  escolinha: Escolinha | null;
  links: { href: string; rotulo: string }[];
  plataforma?: boolean;
  trocarPerfil?: boolean;
}) {
  return (
    <>
      {escolinha && <style>{`:root{--cor-primaria:${escolinha.cor_primaria};--cor-secundaria:${escolinha.cor_secundaria}}`}</style>}
      <header className="sticky top-0 z-10 border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center gap-3 px-4 py-3">
          {plataforma ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/apitonabase-logo.webp" alt="" className="h-8 w-auto rounded-md bg-apito-navy object-contain p-0.5" />
              <span className="flex flex-col leading-tight">
                <span className="font-semibold">ApitoNaBase</span>
                <span className="text-xs text-zinc-500">{escolinha ? escolinha.nome : "Painel da plataforma"}</span>
              </span>
            </>
          ) : escolinha && (
            <>
              {escolinha.logo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={escolinha.logo_url} alt="" className="h-8 w-8 rounded-full object-contain" />
              ) : (
                <div className="h-8 w-8 rounded-full bg-marca" />
              )}
              <span className="font-semibold">{escolinha.nome}</span>
            </>
          )}
          <span className="ml-auto flex items-center gap-3">
            {plataforma && escolinha && <Link href="/plataforma" className="text-sm text-zinc-500 underline">Escolinhas</Link>}
            {trocarPerfil && <Link href="/escolher-perfil" className="text-sm text-zinc-500 underline">Trocar perfil</Link>}
            <BotaoSair />
          </span>
        </div>
        {links.length > 1 && (
          <nav className="mx-auto flex max-w-4xl gap-1 overflow-x-auto px-2 pb-2">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="whitespace-nowrap rounded-full px-3 py-1 text-sm text-zinc-700 hover:bg-zinc-100">
                {l.rotulo}
              </Link>
            ))}
          </nav>
        )}
      </header>
    </>
  );
}
