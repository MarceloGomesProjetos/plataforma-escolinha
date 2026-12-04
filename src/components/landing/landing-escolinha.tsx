import Link from "next/link";
import type { Landing, Vagas } from "@/lib/landing";
import { FormListaEspera } from "./lista-espera";

/*
 * Landing pública de uma escolinha: vitrine para atletas e famílias.
 * Todo o conteúdo vem do banco (escolinha_publica + escolinhas.landing, ver src/lib/landing.ts);
 * as cores da marca entram como variáveis CSS (--lp-fundo, --lp-destaque, --lp-destaque-2).
 */

const APP_LINK = "/login"; // app ApitoNaBase (mesmo endereço desta página)

const app = (apelido: string) => [
  { titulo: "Chamada no celular", texto: `O treinador marca presença na hora, e você acompanha a frequência do seu ${apelido}.` },
  { titulo: "Mensalidade por Pix", texto: "QR Code todo mês, baixa automática. Sem papelzinho, sem fila." },
  { titulo: "Convocação de jogos", texto: "Aviso de jogo e torneio direto no app, com confirmação em um toque." },
  { titulo: "Lojinha de uniformes", texto: "Peça o uniforme pelo tamanho e acompanhe o pedido." },
];

function Icone({ nome, className = "h-7 w-7" }: { nome: string; className?: string }) {
  const comum = { className, fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, viewBox: "0 0 24 24", "aria-hidden": true };
  switch (nome) {
    case "bola":
      return (
        <svg {...comum}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7.5l4 2.9-1.5 4.7h-5L8 10.4z" />
          <path d="M12 3v4.5M16 10.4l4.3-1.4M14.5 15.1l2.6 3.8M9.5 15.1l-2.6 3.8M8 10.4L3.7 9" />
        </svg>
      );
    case "bola-basquete":
      return (
        <svg {...comum}>
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3v18M5.6 5.6a9 9 0 0 1 0 12.8M18.4 5.6a9 9 0 0 0 0 12.8" />
        </svg>
      );
    case "apito":
      return (
        <svg {...comum}>
          <path d="M3 10h9l3-3h5v3l-3 1a6 6 0 1 1-14 0z" />
          <circle cx="9" cy="14" r="1.5" />
        </svg>
      );
    case "estrela":
      return (
        <svg {...comum}>
          <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />
        </svg>
      );
    case "aperto":
      return (
        <svg {...comum}>
          <path d="M8 12l3 3a1.5 1.5 0 0 0 2.1-2.1M11 9l3.5 3.5a1.5 1.5 0 0 0 2.1-2.1L13 6.8a3 3 0 0 0-3.6-.4L7 8M2 11l4-4M22 11l-4-4M18 13l-3 3M6 7l-1 9 3 3" />
        </svg>
      );
    case "whats":
      return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.5-.3z" />
        </svg>
      );
    default:
      return null;
  }
}

function BotaoWhats({ href, children, className = "" }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center justify-center gap-2 rounded-full bg-lp-destaque px-6 py-3.5 text-base font-bold text-lp-fundo shadow-[0_0_30px_-6px_var(--color-lp-destaque)] transition hover:scale-[1.03] hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lp-destaque-2 ${className}`}
    >
      <Icone nome="whats" className="h-5 w-5" />
      {children}
    </a>
  );
}

function Titulo({ selo, children, claro = false }: { selo: string; children: React.ReactNode; claro?: boolean }) {
  return (
    <div className="mb-10 max-w-2xl">
      <p className="text-sm font-bold uppercase tracking-[0.2em] text-lp-destaque-2">{selo}</p>
      <h2 className={`mt-2 text-3xl font-black leading-tight sm:text-4xl ${claro ? "text-white" : "text-lp-fundo"}`}>{children}</h2>
    </div>
  );
}

export function LandingEscolinha({ e, vagas: v }: { e: Landing; vagas: Vagas | null }) {
  const linkWhats = (texto: string) =>
    e.whatsapp ? `https://wa.me/${e.whatsapp}?text=${encodeURIComponent(texto)}` : "#vagas";
  const MSG_AULA = `Olá! Quero agendar uma aula experimental no ${e.nome}.`;
  const bola = e.esporte === "basquete" ? "bola-basquete" : "bola";
  const capacidade = v?.capacidade ?? 0;
  const lotado = v ? v.vagas === 0 : null;
  const numeros = [
    v ? { valor: String(capacidade), rotulo: "vagas no total" } : null,
    v
      ? lotado
        ? { valor: "Lotado", rotulo: "entre na lista de espera" }
        : { valor: String(v.vagas), rotulo: v.vagas === 1 ? "vaga aberta" : "vagas abertas" }
      : null,
    e.semFinsLucrativos
      ? { valor: "100%", rotulo: "sem fins lucrativos" }
      : e.turmas.length
        ? { valor: String(e.turmas.length), rotulo: e.turmas.length === 1 ? "turma" : "turmas" }
        : null,
  ].filter((n): n is { valor: string; rotulo: string } => n !== null);

  return (
    <div
      className="bg-white text-zinc-800"
      style={{ "--lp-fundo": e.cores.fundo, "--lp-destaque": e.cores.destaque, "--lp-destaque-2": e.cores.destaque2 } as React.CSSProperties}
    >
      {/* Topo */}
      <header className="absolute inset-x-0 top-0 z-10">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <a href="#inicio" className="flex items-center gap-2 font-black text-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={e.logo} alt="" width={40} height={40} className="h-10 w-10 rounded-xl bg-white object-contain p-0.5" />
            <span className="leading-tight">{e.nome}</span>
          </a>
          <nav className="hidden items-center gap-6 text-sm font-medium text-white/80 md:flex">
            <a href="#valores" className="hover:text-white">Valores</a>
            <a href="#turmas" className="hover:text-white">Turmas</a>
            <a href="#vagas" className="hover:text-white">Lista de espera</a>
            <a href="#app" className="hover:text-white">App</a>
            <a href="#duvidas" className="hover:text-white">Dúvidas</a>
          </nav>
          <Link href={APP_LINK} className="rounded-full border border-lp-destaque/60 px-4 py-2 text-sm font-bold text-lp-destaque transition hover:bg-lp-destaque hover:text-lp-fundo">
            Entrar no app
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section id="inicio" className="relative overflow-hidden bg-lp-fundo text-white">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute -right-32 -top-32 h-[28rem] w-[28rem] rounded-full bg-lp-destaque-2/25 blur-3xl" />
          <div className="absolute -bottom-40 -left-24 h-[26rem] w-[26rem] rounded-full bg-lp-destaque/20 blur-3xl" />
          {/* linhas da quadra */}
          <svg className="absolute inset-0 h-full w-full opacity-[0.07]" preserveAspectRatio="xMidYMid slice" viewBox="0 0 1200 700" fill="none" stroke="white" strokeWidth="3">
            <rect x="40" y="40" width="1120" height="620" />
            <line x1="600" y1="40" x2="600" y2="660" />
            <circle cx="600" cy="350" r="110" />
            <rect x="40" y="200" width="160" height="300" />
            <rect x="1000" y="200" width="160" height="300" />
          </svg>
        </div>

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-28 md:grid-cols-[1.15fr_0.85fr] md:pb-28 md:pt-36">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-lp-destaque/40 bg-lp-destaque/10 px-3 py-1 text-sm font-semibold text-lp-destaque">
              <span className="h-2 w-2 animate-pulse rounded-full bg-lp-destaque" />
              {lotado ? "Turmas lotadas: lista de espera aberta" : `Inscrições ${e.anoInscricoes} abertas`}
            </span>
            <h1 className="mt-5 text-5xl font-black leading-[0.95] tracking-tight sm:text-6xl lg:text-7xl">
              {e.heroTitulo}
              <br />
              <span className="bg-gradient-to-r from-lp-destaque to-lp-destaque-2 bg-clip-text text-transparent">{e.heroDestaque}</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-white/75">
              {e.heroTexto}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              {lotado ? (
                <a href="#vagas" className="inline-flex items-center justify-center rounded-full bg-lp-destaque px-6 py-3.5 text-base font-bold text-lp-fundo transition hover:scale-[1.03]">
                  Entrar na lista de espera
                </a>
              ) : (
                <BotaoWhats href={linkWhats(MSG_AULA)}>Agendar aula experimental</BotaoWhats>
              )}
              <a href="#turmas" className="inline-flex items-center justify-center rounded-full border border-white/25 px-6 py-3.5 font-semibold text-white transition hover:bg-white/10">
                Ver turmas e horários
              </a>
            </div>
          </div>

          {/* Cartão do atleta */}
          <div className="relative mx-auto w-full max-w-xs">
            <div className="absolute inset-0 rotate-6 rounded-3xl bg-gradient-to-br from-lp-destaque to-lp-destaque-2 opacity-80" />
            <div className="relative rounded-3xl border border-white/15 bg-zinc-900 p-6 shadow-2xl">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-5xl font-black text-lp-destaque">99</p>
                  <p className="text-xs font-bold uppercase tracking-widest text-white/60">{e.apelido}</p>
                </div>
                <Icone nome="estrela" className="h-8 w-8 text-lp-destaque-2" />
              </div>
              <div className="my-6 grid aspect-square place-items-center rounded-2xl bg-white p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={e.logo} alt={`Escudo do ${e.nome}`} width={640} height={639} className="h-full w-full object-contain" />
              </div>
              <p className="text-center text-xl font-black uppercase tracking-wide">Seu filho aqui</p>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
                {[["RIT", "90"], ["DRI", "88"], ["AMI", "99"]].map(([k, v]) => (
                  <div key={k} className="rounded-lg bg-white/5 py-2">
                    <p className="font-black text-lp-destaque">{v}</p>
                    <p className="text-white/60">{k}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Números */}
        <div className="relative border-t border-white/10 bg-white/[0.03]">
          <dl className={`mx-auto grid max-w-6xl ${numeros.length === 3 ? "grid-cols-3" : numeros.length === 2 ? "grid-cols-2" : "grid-cols-1"} divide-x divide-white/10 px-5 py-6 text-center`}>
            {numeros.map((n) => (
              <div key={n.rotulo} className="px-2">
                <dt className="sr-only">{n.rotulo}</dt>
                <dd className="text-3xl font-black text-lp-destaque sm:text-4xl">{n.valor}</dd>
                <dd className="mt-1 text-xs text-white/70 sm:text-sm">{n.rotulo}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Valores */}
      <section id="valores" className="mx-auto max-w-6xl px-5 py-20 md:py-28">
        <Titulo selo="O que a gente ensina">Mais que {e.vocab.nome.toLowerCase()}: formamos gente boa de bola e de caráter.</Titulo>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {e.valores.map((v, i) => (
            <div key={v.titulo} className="group rounded-2xl border border-zinc-200 p-6 transition hover:-translate-y-1 hover:border-lp-destaque-2 hover:shadow-lg">
              <div className="grid h-12 w-12 place-items-center rounded-xl bg-lp-fundo text-lp-destaque transition group-hover:bg-lp-destaque group-hover:text-lp-fundo">
                <Icone nome={(["aperto", "apito", "estrela", bola] as const)[i % 4]} />
              </div>
              <h3 className="mt-5 text-xl font-black text-lp-fundo">{v.titulo}</h3>
              <p className="mt-2 text-zinc-600">{v.texto}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Turmas */}
      <section id="turmas" className="bg-zinc-50 py-20 md:py-28">
        <div className="mx-auto max-w-6xl px-5">
          <Titulo selo="Turmas e horários">Encontre a categoria do seu {e.apelido}.</Titulo>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {e.turmas.map((t) => (
              <div key={t.categoria} className="relative overflow-hidden rounded-2xl bg-white p-6 shadow-sm ring-1 ring-zinc-200">
                <div aria-hidden className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-lp-destaque/30" />
                <p className="relative text-3xl font-black text-lp-fundo">{t.categoria}</p>
                {t.nascidos && <p className="relative mt-1 text-sm font-medium text-zinc-500">Nascidos em {t.nascidos}</p>}
                <dl className="mt-5 space-y-2 text-sm">
                  <div className="flex justify-between gap-4 border-t border-zinc-100 pt-2">
                    <dt className="text-zinc-500">Dias</dt>
                    <dd className="font-semibold text-zinc-800">{t.dias}</dd>
                  </div>
                  <div className="flex justify-between gap-4 border-t border-zinc-100 pt-2">
                    <dt className="text-zinc-500">Horário</dt>
                    <dd className="font-semibold text-zinc-800">{t.horario}</dd>
                  </div>
                </dl>
                <a
                  href={linkWhats(`Olá! Quero uma aula experimental para a turma ${t.categoria} do ${e.nome}.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 inline-flex items-center gap-1 text-sm font-bold text-lp-destaque-2 hover:underline"
                >
                  Quero essa turma →
                </a>
              </div>
            ))}
            <div className="flex flex-col justify-center rounded-2xl bg-lp-fundo p-6 text-white">
              <p className="text-lg font-black">Não sabe a categoria?</p>
              <p className="mt-2 text-sm text-white/70">Mande o ano de nascimento no WhatsApp que a gente indica a turma certa.</p>
              <BotaoWhats href={linkWhats(MSG_AULA)} className="mt-5 px-5 py-3 text-sm">Perguntar agora</BotaoWhats>
            </div>
          </div>
        </div>
      </section>

      {/* Vagas e lista de espera */}
      <section id="vagas" className="relative overflow-hidden bg-gradient-to-br from-lp-destaque to-lp-destaque-2 py-20 md:py-28">
        <Icone nome={bola} className="absolute -right-16 -top-16 h-72 w-72 text-white/20" />
        <div className="relative mx-auto grid max-w-6xl items-start gap-10 px-5 md:grid-cols-2">
          <div className="text-lp-fundo">
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-lp-fundo/70">Vagas e lista de espera</p>
            <h2 className="mt-2 text-3xl font-black leading-tight sm:text-4xl">
              {lotado ? "As turmas estão lotadas, mas sempre abre vaga." : v ? `Atendemos até ${capacidade} ${e.apelidoPlural} por vez.` : "Garanta a vaga do seu filho."}
            </h2>
            <p className="mt-4 text-lg text-lp-fundo/80">
              Para manter a qualidade do treino, o {e.nome} trabalha com turmas de tamanho limitado. Quando as turmas
              enchem, abrimos a lista de espera: as vagas que surgem são oferecidas por ordem de chegada.
            </p>
            {v && (
              <div className="mt-8">
                <div className="flex justify-between text-sm font-bold">
                  <span>{v.ativos} de {capacidade} vagas ocupadas</span>
                  {v.na_fila > 0 && <span>{v.na_fila} na fila</span>}
                </div>
                <div className="mt-2 h-4 overflow-hidden rounded-full bg-lp-fundo/15">
                  <div className="h-full rounded-full bg-lp-fundo" style={{ width: `${Math.min(100, (v.ativos / capacidade) * 100)}%` }} />
                </div>
              </div>
            )}
            <ol className="mt-8 space-y-3 text-lp-fundo/85">
              <li><b>1.</b> Preencha o formulário e veja sua posição na fila.</li>
              <li><b>2.</b> Quando abrir vaga na categoria, a gente chama no WhatsApp.</li>
              <li><b>3.</b> Seu {e.apelido} faz a aula experimental e começa a treinar.</li>
            </ol>
          </div>
          <FormListaEspera slug={e.slug} nome={e.nome} />
        </div>
      </section>

      {/* App */}
      <section id="app" className="relative overflow-hidden bg-lp-fundo py-20 text-white md:py-28">
        <div aria-hidden className="absolute -left-40 top-1/3 h-96 w-96 rounded-full bg-lp-destaque-2/15 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 md:grid-cols-2">
          <div>
            <Titulo selo="Bônus para a família" claro>A escolinha inteira no seu celular.</Titulo>
            <p className="-mt-4 mb-8 text-white/70">
              Pais e responsáveis acompanham tudo pelo app ApitoNaBase. Entra com o celular, sem senha para decorar.
            </p>
            <ul className="space-y-5">
              {app(e.apelido).map((a, i) => (
                <li key={a.titulo} className="flex gap-4">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-lp-destaque font-black text-lp-fundo">{i + 1}</span>
                  <div>
                    <p className="font-bold">{a.titulo}</p>
                    <p className="text-sm text-white/65">{a.texto}</p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link href={APP_LINK} className="inline-flex items-center justify-center rounded-full bg-lp-destaque px-6 py-3.5 font-bold text-lp-fundo transition hover:scale-[1.03]">
                Abrir o app ApitoNaBase
              </Link>
              <p className="text-xs text-white/55">Entre com o celular cadastrado na escolinha.</p>
            </div>
          </div>

          {/* Celular ilustrativo */}
          <div className="mx-auto w-64 rounded-[2.5rem] border-[10px] border-zinc-800 bg-zinc-50 p-4 shadow-[0_30px_80px_-20px_rgba(233,168,43,0.45)]">
            <div className="mx-auto mb-4 h-1.5 w-16 rounded-full bg-zinc-300" />
            <p className="text-xs font-semibold text-zinc-500">Olá, família!</p>
            <p className="text-lg font-black capitalize text-lp-fundo">Seu {e.apelido}</p>
            <div className="mt-4 rounded-xl bg-white p-3 shadow-sm ring-1 ring-zinc-200">
              <p className="text-xs text-zinc-500">Frequência no mês</p>
              <div className="mt-2 flex gap-1">
                {[1, 1, 1, 0, 1, 1, 1, 1].map((p, i) => (
                  <span key={i} className={`h-6 flex-1 rounded ${p ? "bg-emerald-500" : "bg-zinc-200"}`} />
                ))}
              </div>
            </div>
            <div className="mt-3 rounded-xl bg-white p-3 shadow-sm ring-1 ring-zinc-200">
              <p className="text-xs text-zinc-500">Mensalidade</p>
              <p className="font-bold text-emerald-600">Paga via Pix ✓</p>
            </div>
            <div className="mt-3 rounded-xl bg-lp-fundo p-3 text-white">
              <p className="text-xs text-lp-destaque-2">Convocação</p>
              <p className="text-sm font-bold">Torneio de sábado</p>
              <span className="mt-2 inline-block rounded-full bg-lp-destaque px-3 py-1 text-xs font-bold text-lp-fundo">Confirmar presença</span>
            </div>
          </div>
        </div>
      </section>

      {/* Galeria */}
      <section className="mx-auto max-w-6xl px-5 py-20 md:py-28">
        <Titulo selo={`Mural dos ${e.apelidoPlural}`}>Treino, jogo, resenha e muita festa.</Titulo>
        {/* TROCAR: substitua os blocos por <img> com fotos autorizadas pelos responsáveis */}
        <div className="grid auto-rows-[9rem] grid-cols-2 gap-3 md:auto-rows-[11rem] md:grid-cols-4">
          {[
            { t: "Treino", c: "md:col-span-2 md:row-span-2 from-lp-fundo to-[#262626]" },
            { t: "Gol!", c: "from-lp-destaque to-amber-500" },
            { t: "Torneio", c: "from-lp-destaque-2 to-orange-500" },
            { t: "Time unido", c: "from-[#262626] to-lp-destaque-2" },
            { t: "Medalhas", c: "from-zinc-700 to-lp-fundo" },
          ].map((g) => (
            <div key={g.t} className={`relative grid place-items-center overflow-hidden rounded-2xl bg-gradient-to-br ${g.c}`}>
              <Icone nome={bola} className="absolute -bottom-6 -right-6 h-32 w-32 text-white/15" />
              <span className="relative rounded-full bg-black/25 px-3 py-1 text-sm font-bold text-white backdrop-blur">{g.t}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Dúvidas */}
      <section id="duvidas" className="bg-zinc-50 py-20 md:py-28">
        <div className="mx-auto max-w-3xl px-5">
          <Titulo selo="Dúvidas">Perguntas que os pais sempre fazem.</Titulo>
          <div className="space-y-3">
            {e.faq.map((f) => (
              <details key={f.p} className="group rounded-2xl bg-white p-5 ring-1 ring-zinc-200 open:ring-lp-destaque-2">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold text-lp-fundo">
                  {f.p}
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-lp-fundo text-lp-destaque transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-zinc-600">{f.r}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Chamada final */}
      <section className="px-5 py-20">
        <div className="relative mx-auto max-w-5xl overflow-hidden rounded-[2rem] bg-gradient-to-br from-lp-destaque to-lp-destaque-2 px-6 py-14 text-center text-lp-fundo">
          <Icone nome={bola} className="absolute -left-10 -top-10 h-48 w-48 text-white/25" />
          <h2 className="relative text-3xl font-black sm:text-5xl">{e.chamadaFinal}</h2>
          <p className="relative mx-auto mt-4 max-w-xl text-lg font-medium text-lp-fundo/80">
            A primeira aula é por nossa conta. Chame no WhatsApp e escolha o melhor dia.
          </p>
          <a
            href={linkWhats(MSG_AULA)}
            target="_blank"
            rel="noopener noreferrer"
            className="relative mt-8 inline-flex items-center gap-2 rounded-full bg-lp-fundo px-7 py-4 text-lg font-bold text-white transition hover:scale-[1.03]"
          >
            <Icone nome="whats" className="h-6 w-6 text-lp-destaque" />
            Falar no WhatsApp
          </a>
        </div>
      </section>

      {/* Rodapé */}
      <footer className="bg-lp-fundo text-white/70">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 text-sm md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-base font-black text-white">{e.nome}</p>
            {(e.endereco || e.cidade) && <p className="mt-1">{[e.endereco, e.cidade].filter(Boolean).join(" · ")}</p>}
            <p className="mt-1 flex flex-wrap gap-x-4">
              {e.whatsapp && (
                <a href={linkWhats(MSG_AULA)} target="_blank" rel="noopener noreferrer" className="hover:text-white">WhatsApp {e.whatsappExibir}</a>
              )}
              {e.instagram && (
                <a href={`https://www.instagram.com/${e.instagram}/`} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                  Instagram @{e.instagram}
                </a>
              )}
            </p>
            {(e.razaoSocial || e.cnpj) && (
              <p className="mt-3 text-xs text-white/45">{[e.razaoSocial, e.cnpj && `CNPJ ${e.cnpj}`].filter(Boolean).join(" · ")}</p>
            )}
          </div>
          <div className="flex items-center gap-4">
            <Link href={APP_LINK} className="rounded-full border border-white/20 px-4 py-2 font-semibold text-white hover:bg-white/10">App ApitoNaBase</Link>
            <p className="text-xs">
              Feito com <span className="font-bold text-lp-destaque">ApitoNaBase</span>
            </p>
          </div>
        </div>
      </footer>

      {/* Botão flutuante */}
      {e.whatsapp && (
      <a
        href={linkWhats(MSG_AULA)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Falar no WhatsApp"
        className="fixed bottom-5 right-5 z-20 grid h-14 w-14 place-items-center rounded-full bg-[#25d366] text-white shadow-xl transition hover:scale-110"
      >
        <Icone nome="whats" className="h-7 w-7" />
      </a>
      )}
    </div>
  );
}
