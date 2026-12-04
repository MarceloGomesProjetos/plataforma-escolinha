import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LandingEscolinha } from "./landing-escolinha";
import { buscarLanding, buscarVagas } from "@/lib/landing";

export async function metadadosLanding(slug: string): Promise<Metadata> {
  const e = await buscarLanding(slug);
  if (!e) return { title: "Escolinha não encontrada" };
  const titulo = `${e.nome} | ${e.heroTitulo} ${e.heroDestaque.replace(/\.$/, "")}`;
  const onde = e.cidade ? ` em ${e.cidade}` : "";
  return {
    title: titulo,
    description: `${e.vocab.nome} infantil${onde}. Inscrições ${e.anoInscricoes} abertas. Agende uma aula experimental.`,
    openGraph: {
      title: titulo,
      description: `Inscrições ${e.anoInscricoes} abertas. Agende uma aula experimental.`,
      locale: "pt_BR",
      type: "website",
      images: e.logo ? [e.logo] : undefined,
    },
  };
}

export async function renderizarLanding(slug: string) {
  const [e, vagas] = await Promise.all([buscarLanding(slug), buscarVagas(slug)]);
  if (!e) notFound();
  return <LandingEscolinha e={e} vagas={vagas} />;
}
