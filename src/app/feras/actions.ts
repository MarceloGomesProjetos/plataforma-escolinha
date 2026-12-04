"use server";
import { criarClientePublico } from "@/lib/supabase/publico";
import { normalizarTelefone } from "@/lib/telefone";

export type EstadoEspera = { erro?: string; posicao?: number; crianca?: string } | undefined;

export async function entrarNaLista(slug: string, _: EstadoEspera, form: FormData): Promise<EstadoEspera> {
  // Campo escondido: robôs preenchem, pessoas não
  if (String(form.get("site") ?? "")) return { posicao: 0 };

  const crianca = String(form.get("crianca") ?? "").trim();
  const nascimento = String(form.get("nascimento") ?? "");
  const responsavel = String(form.get("responsavel") ?? "").trim();
  const telefone = normalizarTelefone(String(form.get("telefone") ?? ""));
  if (crianca.length < 2 || responsavel.length < 2) return { erro: "Preencha o nome da criança e do responsável." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(nascimento)) return { erro: "Informe a data de nascimento da criança." };
  if (!telefone) return { erro: "Digite o WhatsApp com DDD, por exemplo (47) 99999-9999." };
  if (form.get("lgpd") !== "on") return { erro: "Para entrar na lista, autorize o uso dos dados para contato." };

  const supabase = criarClientePublico();
  if (!supabase) return { erro: "Lista de espera indisponível no momento. Chame a gente no WhatsApp." };
  const { data, error } = await supabase.rpc("entrar_lista_espera", {
    p_slug: slug,
    p_crianca: crianca,
    p_nascimento: nascimento,
    p_responsavel: responsavel,
    p_telefone: telefone,
  });
  if (error) {
    console.error("entrar_lista_espera", error.message);
    return { erro: "Não foi possível registrar agora. Tente de novo ou chame a gente no WhatsApp." };
  }
  return { posicao: Number(data), crianca };
}
