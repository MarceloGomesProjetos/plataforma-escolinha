import type { Metadata, Viewport } from "next";
import "./globals.css";
import { RegistrarSW } from "@/components/registrar-sw";

export const metadata: Metadata = {
  title: "Escolinha",
  description: "Gestão de alunos, turmas, chamada e mensalidades",
  appleWebApp: { capable: true, title: "Escolinha", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#15803d",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-dvh bg-zinc-50 text-zinc-900 antialiased">
        {children}
        <RegistrarSW />
      </body>
    </html>
  );
}
