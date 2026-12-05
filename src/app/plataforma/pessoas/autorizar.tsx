"use client";
import { useActionState } from "react";
import { autorizarPessoa, type EstadoPessoa } from "./actions";

export function AutorizarPessoa({ escolinhas }: { escolinhas: { id: string; nome: string }[] }) {
  const [estado, acao, enviando] = useActionState<EstadoPessoa, FormData>(autorizarPessoa, {});
  return (
    <form action={acao} className="cartao grid gap-3 sm:grid-cols-2">
      <h2 className="font-semibold sm:col-span-2">Autorizar pessoa</h2>
      <select name="escolinha_id" className="campo" required defaultValue="">
        <option value="" disabled>Escolinha</option>
        {escolinhas.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
      </select>
      <select name="papel" className="campo">
        <option value="admin">Admin</option>
        <option value="treinador">Treinador</option>
      </select>
      <input name="nome" className="campo" placeholder="Nome" required />
      <input name="email" type="email" className="campo" inputMode="email" autoCapitalize="none" placeholder="E-mail" required />
      <input name="telefone" className="campo sm:col-span-2" inputMode="tel" placeholder="Celular (opcional)" />
      <button className="botao sm:col-span-2" disabled={enviando}>{enviando ? "Autorizando…" : "Autorizar"}</button>
      {estado.erro && <p className="text-sm text-red-600 sm:col-span-2">{estado.erro}</p>}
      {estado.ok && <p className="text-sm text-green-700 sm:col-span-2">{estado.ok}</p>}
    </form>
  );
}
