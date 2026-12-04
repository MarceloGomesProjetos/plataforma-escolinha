import { metadadosLanding, renderizarLanding } from "@/components/landing/pagina";

// Endereço antigo da landing da Feras Futsal. Mantido para links já divulgados
// e para PAGINA_INICIAL_PUBLICA=/feras; o conteúdo agora vem do banco.
export const dynamic = "force-dynamic";
export const generateMetadata = () => metadadosLanding("feras-futsal");

export default function Feras() {
  return renderizarLanding("feras-futsal");
}
