import { Cabecalho } from "@/components/cabecalho";
import { exigirSuperusuario, listarPerfis } from "@/lib/contexto";
import { criarClienteServidor } from "@/lib/supabase/server";
import { entrarNaEscolinha } from "./actions";
import { NovaEscolinha } from "./nova-escolinha";

/** Painel do superusuário (FloripaShort): todas as escolinhas da plataforma. */
export default async function Plataforma() {
  await exigirSuperusuario();
  const { perfis } = await listarPerfis();
  const supabase = await criarClienteServidor();
  const { data: escolinhas } = await supabase
    .from("escolinhas")
    .select("id, nome, slug, esporte, cidade, capacidade, alunos(count)")
    .eq("alunos.ativo", true)
    .order("nome");
  type E = { id: string; nome: string; slug: string; esporte: string; cidade: string | null; capacidade: number; alunos: { count: number }[] };
  const lista = (escolinhas ?? []) as unknown as E[];

  return (
    <>
      <Cabecalho escolinha={null} plataforma trocarPerfil={perfis.length > 1} links={[]} />
      <main className="mx-auto max-w-4xl space-y-4 p-4">
        <h1 className="text-xl font-semibold">Escolinhas</h1>
        <ul className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white">
          {lista.map((e) => (
            <li key={e.id} className="flex items-center gap-3 p-3">
              <span className="flex-1">
                <span className="block font-medium">{e.nome}</span>
                <span className="text-sm text-zinc-500">
                  {e.esporte}{e.cidade ? ` · ${e.cidade}` : ""} · {e.alunos[0]?.count ?? 0}/{e.capacidade} alunos · /{e.slug}
                </span>
              </span>
              <form action={entrarNaEscolinha}>
                <input type="hidden" name="id" value={e.id} />
                <button className="botao">Entrar como admin</button>
              </form>
            </li>
          ))}
          {lista.length === 0 && <li className="p-3 text-sm text-zinc-500">Nenhuma escolinha cadastrada.</li>}
        </ul>
        <NovaEscolinha />
      </main>
    </>
  );
}
