"use server";
import { redirect } from "next/navigation";
import { COOKIE_ESCOLINHA, COOKIE_PERFIL, listarPerfis, rotaInicial } from "@/lib/contexto";
import { gravarEscolha } from "@/lib/cookies-escolha";

export async function escolherPerfil(form: FormData) {
  const { perfis } = await listarPerfis();
  const perfil = perfis.find((p) => p.chave === String(form.get("chave") ?? ""));
  if (!perfil) redirect("/escolher-perfil");
  await gravarEscolha(COOKIE_PERFIL, perfil.chave);
  if (perfil.papel === "super_admin") redirect("/plataforma");
  await gravarEscolha(COOKIE_ESCOLINHA, perfil.escolinhaId!);
  redirect(rotaInicial(perfil.papel));
}
