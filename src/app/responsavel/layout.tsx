import { Cabecalho } from "@/components/cabecalho";
import { exigirPapel } from "@/lib/contexto";

export default async function RespLayout({ children }: { children: React.ReactNode }) {
  const ctx = await exigirPapel("responsavel");
  return (
    <>
      <Cabecalho escolinha={ctx.escolinha} plataforma={ctx.papel === "super_admin"}
        trocarPerfil={ctx.multiplosPerfis} links={[]} />
      <main className="mx-auto max-w-xl p-4">{children}</main>
    </>
  );
}
