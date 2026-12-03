import type { Metadata, Viewport } from "next";
import "./globals.css";
import { RegistrarSW } from "@/components/registrar-sw";

export const metadata: Metadata = {
  title: "ApitoNaBase",
  description: "Gestão de escolinhas e projetos esportivos",
  appleWebApp: { capable: true, title: "ApitoNaBase", statusBarStyle: "black-translucent" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: "#051a39",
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
