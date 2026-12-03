import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ApitoNaBase",
    short_name: "ApitoNaBase",
    description: "Gestão de escolinhas e projetos esportivos: alunos, turmas, chamada e mensalidades",
    start_url: "/",
    display: "standalone",
    background_color: "#051a39",
    theme_color: "#051a39",
    lang: "pt-BR",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
