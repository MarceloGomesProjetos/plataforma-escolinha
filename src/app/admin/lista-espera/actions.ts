"use server";
import { revalidatePath } from "next/cache";
import { exigirPapel } from "@/lib/contexto";
import { criarClienteServidor } from "@/lib/supabase/server";

const STATUS = ["aguardando", "chamado", "matriculado", "desistiu"] as const;

export async function mudarStatus(form: FormData) {
  const ctx = await exigirPapel("admin");
  const id = String(form.get("id") ?? "");
  const status = String(form.get("status") ?? "");
  if (!id || !(STATUS as readonly string[]).includes(status)) return;
  const supabase = await criarClienteServidor();
  await supabase.from("lista_espera").update({ status }).eq("id", id).eq("escolinha_id", ctx.escolinha.id);
  revalidatePath("/admin/lista-espera");
}

export async function salvarCapacidade(form: FormData) {
  const ctx = await exigirPapel("admin");
  const capacidade = Number(form.get("capacidade"));
  if (!Number.isInteger(capacidade) || capacidade < 1 || capacidade > 5000) return;
  const supabase = await criarClienteServidor();
  await supabase.from("escolinhas").update({ capacidade }).eq("id", ctx.escolinha.id);
  revalidatePath("/admin/lista-espera");
}
