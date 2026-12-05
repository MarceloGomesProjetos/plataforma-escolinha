"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { COOKIE_ESCOLINHA, COOKIE_PERFIL, exigirSuperusuario } from "@/lib/contexto";
import { gravarEscolha } from "@/lib/cookies-escolha";
import { criarClienteServidor } from "@/lib/supabase/server";
import { normalizarEmail } from "@/lib/email";
import { normalizarTelefone } from "@/lib/telefone";

/** Superusuário entra no painel de admin de uma escolinha. */
export async function entrarNaEscolinha(form: FormData) {
  await exigirSuperusuario();
  const id = String(form.get("id") ?? "");
  const supabase = await criarClienteServidor();
  const { data } = await supabase.from("escolinhas").select("id").eq("id", id).maybeSingle();
  if (!data) redirect("/plataforma");
  await gravarEscolha(COOKIE_PERFIL, "super_admin");
  await gravarEscolha(COOKIE_ESCOLINHA, data.id);
  redirect("/admin");
}

export type EstadoNovaEscolinha = { erro?: string; ok?: string };

/** Cadastra uma escolinha nova e o primeiro admin dela (que entra com o e-mail informado). */
export async function criarEscolinha(_: EstadoNovaEscolinha, form: FormData): Promise<EstadoNovaEscolinha> {
  await exigirSuperusuario();
  const nome = String(form.get("nome") ?? "").trim();
  const slug = String(form.get("slug") ?? "").trim().toLowerCase();
  const esporte = String(form.get("esporte") ?? "futebol");
  const adminNome = String(form.get("admin_nome") ?? "").trim();
  const adminEmail = normalizarEmail(String(form.get("admin_email") ?? ""));
  const telBruto = String(form.get("admin_telefone") ?? "").trim();
  const adminTel = telBruto ? normalizarTelefone(telBruto) : null;
  if (!nome || !adminNome) return { erro: "Preencha o nome da escolinha e do admin." };
  if (!/^[a-z0-9-]+$/.test(slug)) return { erro: "Endereço só com letras minúsculas, números e hífen (ex.: feras-futsal)." };
  if (!adminEmail) return { erro: "E-mail do admin inválido." };
  if (telBruto && !adminTel) return { erro: "Celular do admin inválido." };

  const supabase = await criarClienteServidor();
  const { data: esc, error } = await supabase.from("escolinhas").insert({ nome, slug, esporte }).select("id").single();
  if (error || !esc) return { erro: error?.code === "23505" ? "Já existe uma escolinha com esse endereço." : "Não foi possível criar a escolinha." };
  const { error: erroAdmin } = await supabase.from("equipe").insert({ escolinha_id: esc.id, papel: "admin", nome: adminNome, email: adminEmail, telefone: adminTel });
  revalidatePath("/plataforma");
  if (erroAdmin) return { erro: "Escolinha criada, mas o admin não foi cadastrado. Cadastre em Equipe." };
  return { ok: `${nome} criada. ${adminNome} já pode entrar com o e-mail.` };
}
