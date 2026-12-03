"use client";
import { useEffect, useState } from "react";
import { pendentes, sincronizar } from "@/lib/fila-offline";

/** Mostra chamadas feitas sem sinal e envia assim que a conexão volta. */
export function SincronizarPendentes() {
  const [qtd, setQtd] = useState(0);
  useEffect(() => {
    const rodar = async () => {
      await sincronizar().catch(() => {});
      setQtd((await pendentes()).length);
    };
    rodar();
    window.addEventListener("online", rodar);
    return () => window.removeEventListener("online", rodar);
  }, []);
  if (!qtd) return null;
  return (
    <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
      {qtd} chamada(s) salva(s) no celular, aguardando sinal para enviar.
    </div>
  );
}
