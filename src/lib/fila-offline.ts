"use client";
import { openDB } from "idb";
import { criarClienteNavegador } from "./supabase/client";
import type { StatusPresenca } from "./tipos";

export type ChamadaPendente = {
  chave: string; // turmaId:data
  turmaId: string;
  data: string;
  presencas: { aluno_id: string; status: StatusPresenca }[];
  salvaEm: number;
};

const banco = () =>
  openDB("escolinha", 1, {
    upgrade(db) {
      db.createObjectStore("chamadas_pendentes", { keyPath: "chave" });
    },
  });

export async function enfileirar(c: Omit<ChamadaPendente, "chave" | "salvaEm">) {
  const db = await banco();
  await db.put("chamadas_pendentes", { ...c, chave: `${c.turmaId}:${c.data}`, salvaEm: Date.now() });
}

export async function pendentes(): Promise<ChamadaPendente[]> {
  return (await banco()).getAll("chamadas_pendentes");
}

/** Envia ao servidor. Devolve true se gravou; se falhar, deixa na fila. */
export async function enviarChamada(c: Omit<ChamadaPendente, "chave" | "salvaEm">): Promise<boolean> {
  await enfileirar(c);
  return sincronizar().then((r) => r.falhas.every((f) => f !== `${c.turmaId}:${c.data}`));
}

export async function sincronizar(): Promise<{ enviadas: number; falhas: string[] }> {
  const db = await banco();
  const lista = await db.getAll("chamadas_pendentes");
  const supabase = criarClienteNavegador();
  let enviadas = 0;
  const falhas: string[] = [];
  for (const c of lista) {
    if (typeof navigator !== "undefined" && !navigator.onLine) { falhas.push(c.chave); continue; }
    const { error } = await supabase.rpc("salvar_chamada", { p_turma: c.turmaId, p_data: c.data, p_presencas: c.presencas });
    if (error) falhas.push(c.chave);
    else { await db.delete("chamadas_pendentes", c.chave); enviadas++; }
  }
  return { enviadas, falhas };
}
