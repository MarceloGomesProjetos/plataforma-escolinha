import { criarClienteServidor } from "@/lib/supabase/server";

export async function dadosDoForm(escolinhaId: string) {
  const supabase = await criarClienteServidor();
  const [{ data: treinadores }, { data: alunos }] = await Promise.all([
    supabase.from("equipe").select("id, nome").eq("escolinha_id", escolinhaId).eq("ativo", true).order("nome"),
    supabase.from("alunos_com_categoria").select("categoria").eq("escolinha_id", escolinhaId).eq("ativo", true),
  ]);
  const categorias = [...new Set((alunos ?? []).map((a) => a.categoria as string))].sort((a, b) => parseInt(a.slice(4)) - parseInt(b.slice(4)));
  return { treinadores: treinadores ?? [], categorias };
}
