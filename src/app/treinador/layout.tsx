import { Cabecalho } from "@/components/cabecalho";
import { exigirPapel } from "@/lib/contexto";

export default async function TreinadorLayout({ children }: { children: React.ReactNode }) {
  const ctx = await exigirPapel("treinador", "admin");
  const links = ctx.papel === "treinador" ? [] : [{ href: "/admin", rotulo: "Voltar ao painel" }, { href: "/treinador", rotulo: "Chamada" }];
  return (
    <>
      <Cabecalho escolinha={ctx.escolinha} plataforma={ctx.papel === "super_admin"}
        trocarPerfil={ctx.multiplosPerfis} links={links} />
      <main className="mx-auto max-w-xl p-4">{children}</main>
    </>
  );
}
