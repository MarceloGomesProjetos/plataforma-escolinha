import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { criarClienteServidor } from "./supabase/server";
import type { Escolinha, Papel } from "./tipos";

/** Cookies com o perfil e a escolinha escolhidos (só guardam a escolha; o acesso é sempre conferido no banco). */
export const COOKIE_PERFIL = "perfil";
export const COOKIE_ESCOLINHA = "escolinha";

/** Um jeito de entrar no app. Uma pessoa pode ter vários (ex.: treinador e pai de aluno). */
export type Perfil = {
  chave: string; // "super_admin", "equipe:<id>" ou "responsavel:<id>"
  papel: Papel;
  escolinhaId: string | null; // nulo para o superusuário, que escolhe a escolinha no painel da plataforma
  escolinhaNome: string | null;
  equipeId: string | null;
  responsavelId: string | null;
};

export type Contexto = {
  userId: string;
  papel: Papel;
  escolinha: Escolinha;
  equipeId: string | null;
  responsavelId: string | null;
  multiplosPerfis: boolean;
};

type ComEscolinha = { escolinhas: { nome: string } | { nome: string }[] | null };
const nomeEscolinha = (r: ComEscolinha) => (Array.isArray(r.escolinhas) ? r.escolinhas[0]?.nome : r.escolinhas?.nome) ?? null;

/** Todos os perfis do usuário logado. */
export const listarPerfis = cache(async (): Promise<{ userId: string; perfis: Perfil[] }> => {
  const supabase = await criarClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  await supabase.rpc("vincular_meu_telefone");

  const [{ data: sa }, { data: eq }, { data: resp }] = await Promise.all([
    supabase.from("super_admins").select("user_id").eq("user_id", user.id).maybeSingle(),
    supabase.from("equipe").select("id, papel, escolinha_id, escolinhas(nome)").eq("user_id", user.id).eq("ativo", true),
    supabase.from("responsaveis").select("id, escolinha_id, escolinhas(nome)").eq("user_id", user.id),
  ]);

  const perfis: Perfil[] = [];
  if (sa) perfis.push({ chave: "super_admin", papel: "super_admin", escolinhaId: null, escolinhaNome: null, equipeId: null, responsavelId: null });
  for (const e of eq ?? []) {
    perfis.push({ chave: `equipe:${e.id}`, papel: e.papel as Papel, escolinhaId: e.escolinha_id, escolinhaNome: nomeEscolinha(e as ComEscolinha), equipeId: e.id, responsavelId: null });
  }
  for (const r of resp ?? []) {
    perfis.push({ chave: `responsavel:${r.id}`, papel: "responsavel", escolinhaId: r.escolinha_id, escolinhaNome: nomeEscolinha(r as ComEscolinha), equipeId: null, responsavelId: r.id });
  }
  return { userId: user.id, perfis };
});

/** Perfil em uso: o do cookie, ou o único que a pessoa tem. Nulo quando ela precisa escolher. */
export async function perfilAtual(perfis: Perfil[]): Promise<Perfil | null> {
  const chave = (await cookies()).get(COOKIE_PERFIL)?.value;
  return perfis.find((p) => p.chave === chave) ?? (perfis.length === 1 ? perfis[0] : null);
}

/** Descobre quem está logado, com qual perfil e em qual escolinha. */
export const obterContexto = cache(async (): Promise<Contexto> => {
  const { userId, perfis } = await listarPerfis();
  if (perfis.length === 0) redirect("/sem-acesso");

  const perfil = await perfilAtual(perfis);
  if (!perfil) redirect("/escolher-perfil");

  // O superusuário entra numa escolinha pelo painel da plataforma, que grava o cookie
  const escolinhaId = perfil.papel === "super_admin" ? (await cookies()).get(COOKIE_ESCOLINHA)?.value : perfil.escolinhaId;
  if (!escolinhaId) redirect("/plataforma");

  const supabase = await criarClienteServidor();
  const { data: escolinha } = await supabase
    .from("escolinhas")
    .select("id, nome, slug, logo_url, cor_primaria, cor_secundaria, ajuste_categoria")
    .eq("id", escolinhaId)
    .maybeSingle();
  if (!escolinha) redirect(perfil.papel === "super_admin" ? "/plataforma" : "/sem-acesso");

  return {
    userId,
    papel: perfil.papel,
    escolinha: escolinha as Escolinha,
    equipeId: perfil.equipeId,
    responsavelId: perfil.responsavelId,
    multiplosPerfis: perfis.length > 1,
  };
});

export async function exigirPapel(...papeis: Papel[]): Promise<Contexto> {
  const ctx = await obterContexto();
  const permitidos: Papel[] = [...papeis, "super_admin"];
  if (!permitidos.includes(ctx.papel)) redirect("/");
  return ctx;
}

/** Só o superusuário da plataforma (FloripaShort). Não depende de escolinha escolhida. */
export async function exigirSuperusuario(): Promise<void> {
  const { perfis } = await listarPerfis();
  if (!perfis.some((p) => p.papel === "super_admin")) redirect("/");
}

export function rotaInicial(papel: Papel): string {
  if (papel === "treinador") return "/treinador";
  if (papel === "responsavel") return "/responsavel";
  return "/admin";
}
