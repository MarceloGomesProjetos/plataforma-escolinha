import { redirect } from "next/navigation";
import { cache } from "react";
import { criarClienteServidor } from "./supabase/server";
import type { Escolinha, Papel } from "./tipos";

export type Contexto = {
  userId: string;
  papel: Papel;
  escolinha: Escolinha;
  equipeId: string | null;
  responsavelId: string | null;
};

/**
 * Descobre quem está logado e em qual escolinha. Na Fase 1 cada usuário pertence a uma escolinha;
 * o super admin usa a primeira (ou a do cookie, em fase futura).
 */
export const obterContexto = cache(async (): Promise<Contexto> => {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  await supabase.rpc("vincular_meu_telefone");

  const [{ data: sa }, { data: eq }, { data: resp }] = await Promise.all([
    supabase.from("super_admins").select("user_id").eq("user_id", user.id).maybeSingle(),
    supabase.from("equipe").select("id, papel, escolinha_id").eq("user_id", user.id).eq("ativo", true).limit(1).maybeSingle(),
    supabase.from("responsaveis").select("id, escolinha_id").eq("user_id", user.id).limit(1).maybeSingle(),
  ]);

  let papel: Papel | null = null;
  let escolinhaId: string | null = null;
  if (eq) {
    papel = eq.papel as Papel;
    escolinhaId = eq.escolinha_id;
  } else if (resp) {
    papel = "responsavel";
    escolinhaId = resp.escolinha_id;
  }
  if (sa) {
    papel = "super_admin";
    if (!escolinhaId) {
      const { data } = await supabase.from("escolinhas").select("id").order("criado_em").limit(1).maybeSingle();
      escolinhaId = data?.id ?? null;
    }
  }
  if (!papel || !escolinhaId) redirect("/sem-acesso");

  const { data: escolinha } = await supabase
    .from("escolinhas")
    .select("id, nome, slug, logo_url, cor_primaria, cor_secundaria, ajuste_categoria")
    .eq("id", escolinhaId)
    .single();
  if (!escolinha) redirect("/sem-acesso");

  return {
    userId: user.id,
    papel,
    escolinha: escolinha as Escolinha,
    equipeId: eq?.id ?? null,
    responsavelId: resp?.id ?? null,
  };
});

export async function exigirPapel(...papeis: Papel[]): Promise<Contexto> {
  const ctx = await obterContexto();
  const permitidos: Papel[] = [...papeis, "super_admin"];
  if (!permitidos.includes(ctx.papel)) redirect("/");
  return ctx;
}

export function rotaInicial(papel: Papel): string {
  if (papel === "treinador") return "/treinador";
  if (papel === "responsavel") return "/responsavel";
  return "/admin";
}
