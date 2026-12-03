import { redirect } from "next/navigation";
import { obterContexto, rotaInicial } from "@/lib/contexto";

export default async function Inicio() {
  const ctx = await obterContexto();
  redirect(rotaInicial(ctx.papel));
}
