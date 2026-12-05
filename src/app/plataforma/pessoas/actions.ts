"use server";
import { revalidatePath } from "next/cache";
import { exigirSuperusuario } from "@/lib/contexto";
import { criarClienteServidor } from "@/lib/supabase/server";
import { normalizarTelefone } from "@/lib/telefone";

export type EstadoPessoa = { erro?: string; ok?: string };

const papelValido = (v: FormDataEntryValue | null) => (v === "admin" ? "admin" : "treinador");

/** Autoriza uma pessoa numa escolinha como admin ou treinador. O acesso libera no primeiro login com o celular. */
export async function autorizarPessoa(_: EstadoPessoa, form: FormData): Promise<EstadoPessoa> {
  await exigirSuperusuario();
  const escolinhaId = String(form.get("escolinha_id") ?? "");
  const nome = String(form.get("nome") ?? "").trim();
  const telefone = normalizarTelefone(String(form.get("telefone") ?? ""));
  if (!escolinhaId || !nome) return { erro: "Escolha a escolinha e preencha o nome." };
  if (!telefone) return { erro: "Celular inválido." };
  const supabase = await criarClienteServidor();
  const { error } = await supabase.from("equipe").insert({ escolinha_id: escolinhaId, nome, telefone, papel: papelValido(form.get("papel")) });
  if (error) return { erro: error.code === "23505" ? "Esse celular já está na equipe dessa escolinha. Mude o perfil na lista." : "Não foi possível autorizar." };
  revalidatePath("/plataforma/pessoas");
  return { ok: `${nome} autorizado. O acesso libera no primeiro login com esse celular.` };
}

export async function mudarPapel(form: FormData) {
  await exigirSuperusuario();
  const supabase = await criarClienteServidor();
  await supabase.from("equipe").update({ papel: papelValido(form.get("papel")) }).eq("id", String(form.get("id")));
  revalidatePath("/plataforma/pessoas");
}

export async function alternarAtivo(form: FormData) {
  await exigirSuperusuario();
  const supabase = await criarClienteServidor();
  await supabase.from("equipe").update({ ativo: form.get("ativo") === "true" }).eq("id", String(form.get("id")));
  revalidatePath("/plataforma/pessoas");
}
