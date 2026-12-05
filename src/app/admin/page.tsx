import Link from "next/link";
import { obterContexto } from "@/lib/contexto";
import { criarClienteServidor } from "@/lib/supabase/server";
import { hojeSP } from "@/lib/financeiro";

export default async function PainelAdmin() {
  const ctx = await obterContexto();
  const supabase = await criarClienteServidor();
  const esc = ctx.escolinha.id;
  const [alunos, turmas, semTurma, atrasadas] = await Promise.all([
    supabase.from("alunos").select("id", { count: "exact", head: true }).eq("escolinha_id", esc).eq("ativo", true),
    supabase.from("turmas").select("id", { count: "exact", head: true }).eq("escolinha_id", esc).eq("ativa", true),
    supabase.from("alunos").select("id, turma_alunos(turma_id)").eq("escolinha_id", esc).eq("ativo", true),
    supabase.from("cobrancas").select("aluno_id").eq("escolinha_id", esc).eq("status", "pendente").lt("vencimento", hojeSP()),
  ]);
  const qtdAtraso = new Set((atrasadas.data ?? []).map((c) => c.aluno_id)).size;
  const qtdSemTurma = (semTurma.data ?? []).filter((a) => (a.turma_alunos as unknown[]).length === 0).length;

  const cards = [
    { rotulo: "Alunos ativos", valor: alunos.count ?? 0, href: "/admin/alunos" },
    { rotulo: "Turmas", valor: turmas.count ?? 0, href: "/admin/turmas" },
    { rotulo: "Alunos sem turma", valor: qtdSemTurma, href: "/admin/alunos?sem_turma=1" },
    { rotulo: "Mensalidade em atraso", valor: qtdAtraso, href: "/admin/financeiro/inadimplentes" },
  ];
  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Painel</h1>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <Link key={c.rotulo} href={c.href} className="cartao block">
            <div className="text-sm text-zinc-500">{c.rotulo}</div>
            <div className="text-3xl font-semibold">{c.valor}</div>
          </Link>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href="/admin/alunos/novo" className="botao">Novo aluno</Link>
        <Link href="/admin/alunos/importar" className="botao-sec">Importar planilha</Link>
        <Link href="/admin/turmas/nova" className="botao-sec">Nova turma</Link>
      </div>
    </div>
  );
}
