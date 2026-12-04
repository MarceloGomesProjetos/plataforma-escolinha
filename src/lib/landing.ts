import { cache } from "react";
import { criarClientePublico } from "@/lib/supabase/publico";
import { categoriaDe, DIAS } from "@/lib/categoria";

/*
 * Conteúdo da landing pública de cada escolinha (/<slug>).
 * Vem da função escolinha_publica do banco; o que a escolinha não preencher
 * em escolinhas.landing é completado com os textos padrão do esporte.
 */

export type Esporte = "futebol" | "futsal" | "basquete" | "volei" | "handebol" | "outro";

type Vocab = { nome: string; local: string; calcado: string; jogada: string };

export const ESPORTES: Record<Esporte, Vocab> = {
  futebol: { nome: "Futebol", local: "campo", calcado: "chuteira", jogada: "muita bola no pé" },
  futsal: { nome: "Futsal", local: "quadra", calcado: "tênis de futsal", jogada: "muita bola no pé" },
  basquete: { nome: "Basquete", local: "quadra", calcado: "tênis", jogada: "muita cesta" },
  volei: { nome: "Vôlei", local: "quadra", calcado: "tênis", jogada: "muito saque e cortada" },
  handebol: { nome: "Handebol", local: "quadra", calcado: "tênis", jogada: "muito gol" },
  outro: { nome: "Esporte", local: "quadra", calcado: "tênis", jogada: "muito movimento" },
};

export type TurmaLanding = { categoria: string; nascidos: string; dias: string; horario: string };
type Item = { titulo: string; texto: string };
type Pergunta = { p: string; r: string };

export type Landing = {
  nome: string;
  slug: string;
  esporte: Esporte;
  vocab: Vocab;
  razaoSocial: string | null;
  cnpj: string | null;
  cidade: string | null;
  endereco: string | null;
  whatsapp: string | null;
  whatsappExibir: string | null;
  instagram: string | null;
  logo: string;
  apelido: string;
  apelidoPlural: string;
  heroTitulo: string;
  heroDestaque: string;
  heroTexto: string;
  anoInscricoes: number;
  semFinsLucrativos: boolean;
  cores: { fundo: string; destaque: string; destaque2: string };
  turmas: TurmaLanding[];
  valores: Item[];
  faq: Pergunta[];
  chamadaFinal: string;
};

type Bruto = {
  nome: string;
  slug: string;
  esporte: Esporte | null;
  razao_social: string | null;
  cnpj: string | null;
  cidade: string | null;
  endereco: string | null;
  whatsapp: string | null;
  instagram: string | null;
  logo_url: string | null;
  cor_primaria: string;
  cor_secundaria: string;
  ajuste_categoria: number;
  landing: Record<string, unknown> | null;
  turmas: { nome: string; categoria: string | null; dias_semana: number[]; inicio: string | null; fim: string | null }[];
};

const texto = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
const lista = <T,>(v: unknown, ok: (x: Record<string, unknown>) => boolean): T[] | null =>
  Array.isArray(v) && v.length ? (v.filter((x) => x && typeof x === "object" && ok(x)) as T[]) : null;
const cor = (v: unknown) => (typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v) ? v : null);

const NOMES_DIAS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

function formatarHora(h: string | null) {
  if (!h) return null;
  const [hh, mm] = h.split(":");
  return mm === "00" ? `${Number(hh)}h` : `${Number(hh)}h${mm}`;
}

function formatarDias(dias: number[]) {
  const nomes = [...dias].sort().map((d) => NOMES_DIAS[d] ?? DIAS[d]);
  if (nomes.length <= 1) return nomes[0] ?? "Consulte";
  return `${nomes.slice(0, -1).join(", ")} e ${nomes.at(-1)}`;
}

/** Anos de nascimento de uma categoria Sub-N no ano de referência (inverso de categoriaDe). */
function nascidosDe(categoria: string, ano: number, ajuste: number) {
  const n = Number(categoria.match(/^Sub-(\d+)$/i)?.[1]);
  if (!n) return null;
  const nascido = ano - n + 1 + ajuste;
  // Confere com a regra do app para não divergir
  return categoriaDe(`${nascido}-06-01`, ano, ajuste).toLowerCase() === categoria.toLowerCase() ? String(nascido) : null;
}

function formatarTelefoneBR(t: string) {
  const d = t.replace(/^55/, "");
  return d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
}

function plural(apelido: string) {
  if (/[aeiou]$/i.test(apelido)) return `${apelido}s`;
  if (/r$|z$/i.test(apelido)) return `${apelido}es`;
  return `${apelido}s`;
}

function valoresPadrao(v: Vocab, apelido: string): Item[] {
  return [
    { titulo: "Respeito", texto: `Pelo colega, pelo adversário, pelo treinador e pelo árbitro. Dentro e fora da ${v.local}.` },
    { titulo: "Disciplina", texto: `Chegar no horário, ouvir, treinar firme. É assim que o ${apelido} evolui.` },
    { titulo: "Amizade", texto: "Time é família. Aqui ninguém fica de fora da turma." },
    { titulo: "Diversão", texto: "Criança aprende brincando. Cada treino tem que terminar com sorriso." },
  ];
}

function faqPadrao(v: Vocab, apelido: string): Pergunta[] {
  return [
    { p: "Precisa saber jogar para entrar?", r: `Não. Temos turmas para quem está começando e para quem já joga. O treinador coloca cada ${apelido} no ritmo certo.` },
    { p: "Como funciona a aula experimental?", r: `Chame no WhatsApp, escolha o dia da turma da categoria do seu filho e venha com roupa leve, ${v.calcado} e garrafinha de água.` },
    { p: "E se as turmas estiverem lotadas?", r: "Entre na lista de espera aqui na página. As vagas que abrem são oferecidas por ordem de chegada, e a gente chama no WhatsApp." },
    { p: "Qual a idade mínima?", r: "A partir de 5 anos. A categoria é definida pelo ano de nascimento." },
    { p: "Meninas podem participar?", r: `Claro! O ${v.nome.toLowerCase()} é para todo mundo e as turmas são abertas para meninas e meninos.` },
    { p: "Como pago a mensalidade?", r: "Pelo app ApitoNaBase, com Pix. Todo mês chega o QR Code e o pagamento é confirmado sozinho." },
  ];
}

export function montarLanding(b: Bruto): Landing {
  const l = b.landing ?? {};
  const esporte: Esporte = b.esporte && b.esporte in ESPORTES ? b.esporte : "futebol";
  const v = ESPORTES[esporte];
  const apelido = texto(l.apelido) ?? "craque";
  const apelidoPlural = plural(apelido);
  const ano = Number(l.ano_inscricoes) || new Date().getFullYear() + (new Date().getMonth() >= 9 ? 1 : 0);
  const cores = (l.cores ?? {}) as Record<string, unknown>;

  // Turmas: as cadastradas no app têm prioridade; senão, a lista escrita em landing.turmas
  const doBanco: TurmaLanding[] = b.turmas
    .filter((t) => t.categoria || t.nome)
    .map((t) => {
      const categoria = t.categoria ?? t.nome;
      const ini = formatarHora(t.inicio);
      const fim = formatarHora(t.fim);
      return {
        categoria,
        nascidos: nascidosDe(categoria, ano, b.ajuste_categoria) ?? (t.categoria && t.nome !== t.categoria ? t.nome : ""),
        dias: formatarDias(t.dias_semana ?? []),
        horario: ini && fim ? `${ini} às ${fim}` : ini ?? "Consulte",
      };
    });
  const escritas = lista<TurmaLanding>(l.turmas, (x) => typeof x.categoria === "string") ?? [];

  return {
    nome: b.nome,
    slug: b.slug,
    esporte,
    vocab: v,
    razaoSocial: b.razao_social,
    cnpj: b.cnpj,
    cidade: b.cidade,
    endereco: b.endereco,
    whatsapp: b.whatsapp,
    whatsappExibir: b.whatsapp ? formatarTelefoneBR(b.whatsapp) : null,
    instagram: b.instagram?.replace(/^@/, "") ?? null,
    logo: b.logo_url ?? "/brand/apitonabase-logo.webp",
    apelido,
    apelidoPlural,
    heroTitulo: texto(l.hero_titulo) ?? "Aqui nascem",
    heroDestaque: texto(l.hero_destaque) ?? `os ${apelidoPlural}.`,
    heroTexto:
      texto(l.hero_texto) ??
      `${v.nome} infantil com treino de verdade, valores de verdade e ${v.jogada}. Seu filho joga, aprende a ser time e volta pra casa querendo o próximo treino.`,
    anoInscricoes: ano,
    semFinsLucrativos: l.sem_fins_lucrativos === true,
    cores: {
      fundo: cor(cores.fundo) ?? "#0b0b0b",
      destaque: cor(cores.destaque) ?? b.cor_secundaria,
      destaque2: cor(cores.destaque2) ?? b.cor_primaria,
    },
    turmas: doBanco.length ? doBanco : escritas,
    valores: lista<Item>(l.valores, (x) => typeof x.titulo === "string" && typeof x.texto === "string") ?? valoresPadrao(v, apelido),
    faq: lista<Pergunta>(l.faq, (x) => typeof x.p === "string" && typeof x.r === "string") ?? faqPadrao(v, apelido),
    chamadaFinal: texto(l.chamada_final) ?? `Bora virar ${apelido}?`,
  };
}

export const buscarLanding = cache(async (slug: string): Promise<Landing | null> => {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  const supabase = criarClientePublico();
  if (!supabase) return null;
  const { data, error } = await supabase.rpc("escolinha_publica", { p_slug: slug });
  if (error) {
    console.error("escolinha_publica", error.message);
    return null;
  }
  return data ? montarLanding(data as Bruto) : null;
});

export type Vagas = { capacidade: number; ativos: number; vagas: number; na_fila: number };

export async function buscarVagas(slug: string): Promise<Vagas | null> {
  const supabase = criarClientePublico();
  if (!supabase) return null;
  const { data, error } = await supabase.rpc("vagas_escolinha", { p_slug: slug });
  if (error || !data?.[0]) return null;
  return data[0] as Vagas;
}
