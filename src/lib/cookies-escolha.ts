import { cookies } from "next/headers";

const UM_ANO = 60 * 60 * 24 * 365;

/** Grava uma escolha de navegação (perfil ou escolinha). Não dá acesso: o banco confere tudo de novo. */
export async function gravarEscolha(nome: string, valor: string) {
  (await cookies()).set(nome, valor, { httpOnly: true, sameSite: "lax", secure: true, path: "/", maxAge: UM_ANO });
}
