import { revalidatePath } from "next/cache";
import { exigirPapel, obterContexto } from "@/lib/contexto";
import { criarClienteServidor } from "@/lib/supabase/server";
import { formatarTelefone, normalizarTelefone } from "@/lib/telefone";

async function adicionar(form: FormData) {
  "use server";
  const ctx = await exigirPapel("admin");
  const tel = normalizarTelefone(String(form.get("telefone") ?? ""));
  const nome = String(form.get("nome") ?? "").trim();
  if (!tel || !nome) return;
  const supabase = await criarClienteServidor();
  await supabase.from("equipe").insert({ escolinha_id: ctx.escolinha.id, nome, telefone: tel, papel: form.get("papel") === "admin" ? "admin" : "treinador" });
  revalidatePath("/admin/equipe");
}

async function alternar(form: FormData) {
  "use server";
  await exigirPapel("admin");
  const supabase = await criarClienteServidor();
  await supabase.from("equipe").update({ ativo: form.get("ativo") === "true" }).eq("id", String(form.get("id")));
  revalidatePath("/admin/equipe");
}

export default async function Equipe() {
  const ctx = await obterContexto();
  const supabase = await criarClienteServidor();
  const { data } = await supabase.from("equipe").select("id, nome, telefone, papel, ativo, user_id").eq("escolinha_id", ctx.escolinha.id).order("nome");
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Equipe</h1>
      <p className="text-sm text-zinc-600">Cadastre o celular de cada treinador. No primeiro login com esse número, o acesso é liberado automaticamente.</p>
      <ul className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white">
        {(data ?? []).map((p) => (
          <li key={p.id} className="flex items-center gap-3 p-3">
            <span className="flex-1">
              <span className={`block font-medium ${p.ativo ? "" : "text-zinc-400 line-through"}`}>{p.nome}</span>
              <span className="text-sm text-zinc-500">{p.papel === "admin" ? "Admin" : "Treinador"} · {formatarTelefone(p.telefone)} · {p.user_id ? "já entrou" : "ainda não entrou"}</span>
            </span>
            <form action={alternar}>
              <input type="hidden" name="id" value={p.id} />
              <input type="hidden" name="ativo" value={String(!p.ativo)} />
              <button className="text-sm text-zinc-500 underline">{p.ativo ? "Desativar" : "Reativar"}</button>
            </form>
          </li>
        ))}
      </ul>
      <form action={adicionar} className="cartao grid gap-3 sm:grid-cols-4">
        <input name="nome" className="campo sm:col-span-1" placeholder="Nome" required />
        <input name="telefone" className="campo" inputMode="tel" placeholder="(48) 99999-9999" required />
        <select name="papel" className="campo"><option value="treinador">Treinador</option><option value="admin">Admin</option></select>
        <button className="botao">Adicionar</button>
      </form>
    </div>
  );
}
