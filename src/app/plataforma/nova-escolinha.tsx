"use client";
import { useActionState } from "react";
import { criarEscolinha, type EstadoNovaEscolinha } from "./actions";

const ESPORTES = [
  ["futebol", "Futebol"],
  ["futsal", "Futsal"],
  ["basquete", "Basquete"],
  ["volei", "Vôlei"],
  ["handebol", "Handebol"],
  ["outro", "Outro"],
];

export function NovaEscolinha() {
  const [estado, acao, enviando] = useActionState<EstadoNovaEscolinha, FormData>(criarEscolinha, {});
  return (
    <form action={acao} className="cartao grid gap-3 sm:grid-cols-2">
      <h2 className="font-semibold sm:col-span-2">Nova escolinha</h2>
      <input name="nome" className="campo" placeholder="Nome da escolinha" required />
      <input name="slug" className="campo" placeholder="Endereço (ex.: feras-futsal)" pattern="[a-z0-9-]+" required />
      <select name="esporte" className="campo">
        {ESPORTES.map(([v, r]) => <option key={v} value={v}>{r}</option>)}
      </select>
      <span />
      <input name="admin_nome" className="campo" placeholder="Nome do admin" required />
      <input name="admin_email" type="email" className="campo" inputMode="email" autoCapitalize="none" placeholder="E-mail do admin" required />
      <input name="admin_telefone" className="campo" inputMode="tel" placeholder="Celular do admin (opcional)" />
      <button className="botao sm:col-span-2" disabled={enviando}>{enviando ? "Criando…" : "Criar escolinha"}</button>
      {estado.erro && <p className="text-sm text-red-600 sm:col-span-2">{estado.erro}</p>}
      {estado.ok && <p className="text-sm text-green-700 sm:col-span-2">{estado.ok}</p>}
    </form>
  );
}
