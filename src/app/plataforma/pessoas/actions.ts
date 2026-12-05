"use server";
import { revalidatePath } from "next/cache";
import { exigirSuperusuario } from "@/lib/contexto";
import { criarClienteServidor } from "@/lib/supabase/server";
import { normalizarEmail } from "@/lib/email";
import { normalizarTelefone } from "@/lib/telefone";

export type EstadoPessoa = { erro?: string; ok?: string };

const papelValido = (v: FormDataEntryValue | null) => (v === "admin" ? "admin" : "treinador");

/** Autoriza uma pessoa numa escolinha como admin ou treinador. O acesso libera no primeiro login com o e-mail. */
export async function autorizarPessoa(_: EstadoPessoa, form: FormData): Promise<EstadoPessoa> {
  await exigirSuperusuario();
  const escolinhaId = String(form.get("escolinha_id") ?? "");
  const nome = String(form.get("nome") ?? "").trim();
  const email = normalizarEmail(String(form.get("email") ?? ""));
  const telBruto = String(form.get("telefone") ?? "").trim();
  const telefone = telBruto ? normalizarTelefone(telBruto) : null;
  if (!escolinhaId || !nome) return { erro: "Escolha a escolinha e preencha o nome." };
  if (!email) return { erro: "E-mail inválido." };
  if (telBruto && !telefone) return { erro: "Celular inválido." };
  const supabase = await criarClienteServidor();
  const { error } = await supabase.from("equipe").insert({ escolinha_id: escolinhaId, nome, email, telefone, papel: papelValido(form.get("papel")) });
  if (error) return { erro: error.code === "23505" ? "Esse e-mail ou celular já está na equipe dessa escolinha. Mude o perfil na lista." : "Não foi possível autorizar." };
  revalidatePath("/plataforma/pessoas");
  return { ok: `${nome} autorizado. O acesso libera no primeiro login com esse e-mail.` };
}

/** Define o e-mail de quem foi cadastrado só com celular (antes do login por e-mail). */
export async function definirEmail(form: FormData) {
  await exigirSuperusuario();
  const email = normalizarEmail(String(form.get("email") ?? ""));
  if (!email) return;
  const supabase = await criarClienteServidor();
  await supabase.from("equipe").update({ email }).eq("id", String(form.get("id")));
  revalidatePath("/plataforma/pessoas");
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
