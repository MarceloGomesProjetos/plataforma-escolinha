import { Cabecalho } from "@/components/cabecalho";
import { exigirSuperusuario, listarPerfis } from "@/lib/contexto";

export default async function PlataformaLayout({ children }: { children: React.ReactNode }) {
  await exigirSuperusuario();
  const { perfis } = await listarPerfis();
  return (
    <>
      <Cabecalho
        escolinha={null}
        plataforma
        trocarPerfil={perfis.length > 1}
        links={[
          { href: "/plataforma", rotulo: "Escolinhas" },
          { href: "/plataforma/pessoas", rotulo: "Pessoas e perfis" },
        ]}
      />
      <main className="mx-auto max-w-4xl space-y-4 p-4">{children}</main>
    </>
  );
}
