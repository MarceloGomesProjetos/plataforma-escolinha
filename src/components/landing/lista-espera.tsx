"use client";
import { useActionState } from "react";
import { entrarNaLista, type EstadoEspera } from "./actions";

const campo =
  "w-full rounded-xl border border-zinc-300 bg-white px-4 py-3 text-base text-zinc-900 outline-none focus:border-lp-destaque-2 focus:ring-2 focus:ring-lp-destaque-2/30";

export function FormListaEspera({ slug, nome }: { slug: string; nome: string }) {
  const [estado, enviar, enviando] = useActionState<EstadoEspera, FormData>(entrarNaLista.bind(null, slug), undefined);

  if (estado?.posicao) {
    return (
      <div className="rounded-2xl bg-white p-8 text-center text-zinc-800 shadow-xl">
        <p className="text-sm font-bold uppercase tracking-widest text-lp-destaque-2">Você está na fila</p>
        <p className="mt-3 text-6xl font-black text-lp-fundo">{estado.posicao}º</p>
        <p className="mt-3 text-zinc-600">
          {estado.crianca} entrou na lista de espera do {nome}. Quando abrir uma vaga, a gente chama no WhatsApp pela ordem de
          chegada.
        </p>
      </div>
    );
  }

  return (
    <form action={enviar} className="space-y-4 rounded-2xl bg-white p-6 text-zinc-800 shadow-xl sm:p-8">
      <div>
        <label htmlFor="le-crianca" className="mb-1 block text-sm font-semibold">Nome da criança</label>
        <input id="le-crianca" name="crianca" required maxLength={120} autoComplete="off" className={campo} />
      </div>
      <div>
        <label htmlFor="le-nasc" className="mb-1 block text-sm font-semibold">Data de nascimento</label>
        <input id="le-nasc" name="nascimento" type="date" required className={campo} />
      </div>
      <div>
        <label htmlFor="le-resp" className="mb-1 block text-sm font-semibold">Nome do responsável</label>
        <input id="le-resp" name="responsavel" required maxLength={120} autoComplete="name" className={campo} />
      </div>
      <div>
        <label htmlFor="le-tel" className="mb-1 block text-sm font-semibold">WhatsApp do responsável</label>
        <input id="le-tel" name="telefone" required inputMode="tel" autoComplete="tel" placeholder="(47) 99999-9999" className={campo} />
      </div>
      {/* Armadilha para robôs */}
      <input name="site" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      <label className="flex items-start gap-3 text-sm text-zinc-600">
        <input type="checkbox" name="lgpd" required className="mt-1 h-4 w-4 accent-lp-destaque-2" />
        <span>Autorizo o {nome} a guardar estes dados para me chamar quando abrir uma vaga.</span>
      </label>
      <button
        disabled={enviando}
        className="w-full rounded-full bg-lp-fundo px-6 py-4 text-base font-bold text-lp-destaque transition hover:scale-[1.01] disabled:opacity-60"
      >
        {enviando ? "Enviando..." : "Entrar na lista de espera"}
      </button>
      {estado?.erro && <p className="text-sm font-medium text-red-600">{estado.erro}</p>}
    </form>
  );
}
