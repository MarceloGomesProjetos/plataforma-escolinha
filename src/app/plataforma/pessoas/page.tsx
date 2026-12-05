import { exigirSuperusuario } from "@/lib/contexto";
import { criarClienteServidor } from "@/lib/supabase/server";
import { formatarTelefone } from "@/lib/telefone";
import { alternarAtivo, definirEmail, mudarPapel } from "./actions";
import { AutorizarPessoa } from "./autorizar";

/** Superusuário: quem tem acesso a cada escolinha (admins e treinadores), com troca de perfil. */
export default async function Pessoas({ searchParams }: { searchParams: Promise<{ escolinha?: string }> }) {
  await exigirSuperusuario();
  const { escolinha: filtro } = await searchParams;
  const supabase = await criarClienteServidor();
  const [{ data: escolinhas }, { data: equipe }, { count: responsaveis }] = await Promise.all([
    supabase.from("escolinhas").select("id, nome").order("nome"),
    (() => {
      let q = supabase.from("equipe").select("id, nome, email, telefone, papel, ativo, user_id, escolinha_id, escolinhas(nome)").order("nome");
      if (filtro) q = q.eq("escolinha_id", filtro);
      return q;
    })(),
    (() => {
      let q = supabase.from("responsaveis").select("id", { count: "exact", head: true });
      if (filtro) q = q.eq("escolinha_id", filtro);
      return q;
    })(),
  ]);
  type P = { id: string; nome: string; email: string | null; telefone: string | null; papel: string; ativo: boolean; user_id: string | null; escolinhas: { nome: string } | null };
  const lista = (equipe ?? []) as unknown as P[];

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Pessoas e perfis</h1>
      <form className="flex flex-wrap items-center gap-2">
        <select name="escolinha" defaultValue={filtro ?? ""} className="campo max-w-xs">
          <option value="">Todas as escolinhas</option>
          {(escolinhas ?? []).map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
        </select>
        <button className="botao">Filtrar</button>
      </form>
      <ul className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white">
        {lista.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-3 p-3">
            <span className="min-w-48 flex-1">
              <span className={`block font-medium ${p.ativo ? "" : "text-zinc-400 line-through"}`}>{p.nome}</span>
              <span className="text-sm text-zinc-500">
                {[p.escolinhas?.nome, p.email, p.telefone && formatarTelefone(p.telefone)].filter(Boolean).join(" · ")} · {p.user_id ? "já entrou" : "ainda não entrou"}
              </span>
            </span>
            {!p.email && (
              <form action={definirEmail} className="flex items-center gap-2">
                <input type="hidden" name="id" value={p.id} />
                <input name="email" type="email" className="campo py-1 text-sm" placeholder="E-mail para entrar" required />
                <button className="text-sm text-zinc-500 underline">Salvar</button>
              </form>
            )}
            <form action={mudarPapel} className="flex items-center gap-2">
              <input type="hidden" name="id" value={p.id} />
              <select name="papel" defaultValue={p.papel} className="campo py-1 text-sm">
                <option value="admin">Admin</option>
                <option value="treinador">Treinador</option>
              </select>
              <button className="text-sm text-zinc-500 underline">Salvar</button>
            </form>
            <form action={alternarAtivo}>
              <input type="hidden" name="id" value={p.id} />
              <input type="hidden" name="ativo" value={String(!p.ativo)} />
              <button className="text-sm text-zinc-500 underline">{p.ativo ? "Desativar" : "Reativar"}</button>
            </form>
          </li>
        ))}
        {lista.length === 0 && <li className="p-3 text-sm text-zinc-500">Ninguém na equipe.</li>}
      </ul>
      <p className="text-sm text-zinc-500">
        Responsáveis ({responsaveis ?? 0}) ganham acesso quando são cadastrados junto com o aluno, dentro do painel da escolinha.
      </p>
      <AutorizarPessoa escolinhas={escolinhas ?? []} />
    </div>
  );
}
