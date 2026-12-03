import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Escolinha de Futebol",
    short_name: "Escolinha",
    description: "Alunos, turmas, chamada e mensalidades",
    start_url: "/",
    display: "standalone",
    background_color: "#fafafa",
    theme_color: "#15803d",
    lang: "pt-BR",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
