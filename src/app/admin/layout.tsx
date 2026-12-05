import { Cabecalho } from "@/components/cabecalho";
import { exigirPapel } from "@/lib/contexto";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const ctx = await exigirPapel("admin");
  return (
    <>
      <Cabecalho
        escolinha={ctx.escolinha}
        plataforma={ctx.papel === "super_admin"}
        trocarPerfil={ctx.multiplosPerfis}
        links={[
          { href: "/admin", rotulo: "Início" },
          { href: "/admin/alunos", rotulo: "Alunos" },
          { href: "/admin/turmas", rotulo: "Turmas" },
          { href: "/admin/financeiro", rotulo: "Mensalidades" },
          { href: "/admin/equipe", rotulo: "Equipe" },
          { href: "/admin/lista-espera", rotulo: "Lista de espera" },
          { href: "/treinador", rotulo: "Chamada" },
        ]}
      />
      <main className="mx-auto max-w-4xl p-4">{children}</main>
    </>
  );
}
