import Link from "next/link";
import { obterContexto } from "@/lib/contexto";
import { criarClienteServidor } from "@/lib/supabase/server";
import { formatarTelefone } from "@/lib/telefone";

type Linha = {
  id: string; nome: string; categoria: string; ativo: boolean; data_nascimento: string;
  turma_alunos: { turmas: { nome: string } | null }[];
  aluno_responsaveis: { principal: boolean; responsaveis: { nome: string; telefone: string } | null }[];
};

export default async function Alunos({ searchParams }: { searchParams: Promise<{ q?: string; cat?: string; sem_turma?: string; sem_resp?: string; inativos?: string }> }) {
  const sp = await searchParams;
  const ctx = await obterContexto();
  const supabase = await criarClienteServidor();
  let query = supabase
    .from("alunos_com_categoria")
    .select("id, nome, categoria, ativo, data_nascimento, turma_alunos(turmas(nome)), aluno_responsaveis(principal, responsaveis(nome, telefone))")
    .eq("escolinha_id", ctx.escolinha.id)
    .order("data_nascimento", { ascending: false })
    .order("nome");
  if (!sp.inativos) query = query.eq("ativo", true);
  if (sp.q) query = query.ilike("nome", `%${sp.q}%`);
  if (sp.cat) query = query.eq("categoria", sp.cat);
  const { data } = await query;
  let alunos = (data ?? []) as unknown as Linha[];
  if (sp.sem_turma) alunos = alunos.filter((a) => a.turma_alunos.length === 0);
  if (sp.sem_resp) alunos = alunos.filter((a) => a.aluno_responsaveis.length === 0);
  const categorias = [...new Set(alunos.map((a) => a.categoria))].sort((a, b) => parseInt(a.slice(4)) - parseInt(b.slice(4)));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="mr-auto text-xl font-semibold">Alunos ({alunos.length})</h1>
        <Link href="/admin/alunos/importar" className="botao-sec">Importar</Link>
        <Link href="/admin/alunos/novo" className="botao">Novo aluno</Link>
      </div>
      <form className="flex flex-wrap gap-2">
        <input name="q" defaultValue={sp.q} placeholder="Buscar por nome" className="campo max-w-xs" />
        <select name="cat" defaultValue={sp.cat ?? ""} className="campo max-w-[10rem]">
          <option value="">Todas as categorias</option>
          {categorias.map((c) => <option key={c}>{c}</option>)}
        </select>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="inativos" value="1" defaultChecked={!!sp.inativos} /> Mostrar inativos</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="sem_resp" value="1" defaultChecked={!!sp.sem_resp} /> Só sem responsável</label>
        <button className="botao-sec">Filtrar</button>
      </form>
      <ul className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white">
        {alunos.map((a) => {
          const resp = a.aluno_responsaveis.find((r) => r.principal)?.responsaveis ?? a.aluno_responsaveis[0]?.responsaveis;
          return (
            <li key={a.id}>
              <Link href={`/admin/alunos/${a.id}`} className="flex items-center gap-3 p-3 hover:bg-zinc-50">
                <span className="rounded-md bg-marca/10 px-2 py-0.5 text-xs font-semibold text-marca">{a.categoria}</span>
                <span className="min-w-0 flex-1">
                  <span className={`block truncate font-medium ${a.ativo ? "" : "text-zinc-400 line-through"}`}>{a.nome}</span>
                  <span className="block truncate text-sm text-zinc-500">
                    {resp ? `${resp.nome} · ${formatarTelefone(resp.telefone)}` : "Sem responsável"}
                  </span>
                </span>
                <span className="hidden text-sm text-zinc-500 sm:block">
                  {a.turma_alunos.map((t) => t.turmas?.nome).filter(Boolean).join(", ") || "Sem turma"}
                </span>
              </Link>
            </li>
          );
        })}
        {alunos.length === 0 && <li className="p-6 text-center text-zinc-500">Nenhum aluno encontrado.</li>}
      </ul>
    </div>
  );
}
