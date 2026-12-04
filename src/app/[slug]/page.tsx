import type { Metadata } from "next";
import { metadadosLanding, renderizarLanding } from "@/components/landing/pagina";

// Landing pública de cada escolinha: apitonabase.../<slug>. Vagas calculadas na hora.
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return metadadosLanding((await params).slug);
}

export default async function PaginaEscolinha({ params }: Props) {
  return renderizarLanding((await params).slug);
}

