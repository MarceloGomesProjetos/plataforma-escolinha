"use client";
import { useState } from "react";

/** QR Code do Pix e botão de copiar o código copia e cola. */
export function PagarPix({ qrBase64, copiaCola, faturaUrl }: { qrBase64: string | null; copiaCola: string | null; faturaUrl: string | null }) {
  const [aberto, setAberto] = useState(false);
  const [copiado, setCopiado] = useState(false);
  if (!copiaCola && !faturaUrl) return <p className="text-sm text-zinc-500">O Pix desta mensalidade ainda não está disponível. Fale com a escolinha.</p>;

  async function copiar() {
    if (!copiaCola) return;
    try {
      await navigator.clipboard.writeText(copiaCola);
    } catch {
      const t = document.createElement("textarea");
      t.value = copiaCola;
      document.body.appendChild(t);
      t.select();
      document.execCommand("copy");
      t.remove();
    }
    setCopiado(true);
    setTimeout(() => setCopiado(false), 3000);
  }

  return (
    <div className="space-y-2">
      {copiaCola && (
        <button className="botao w-full sm:w-auto" onClick={copiar}>{copiado ? "Código copiado ✓" : "Copiar código Pix (copia e cola)"}</button>
      )}
      <div className="flex flex-wrap gap-3 text-sm">
        {qrBase64 && (
          <button className="font-medium text-marca underline" onClick={() => setAberto((v) => !v)}>{aberto ? "Esconder QR Code" : "Mostrar QR Code"}</button>
        )}
        {faturaUrl && <a className="text-zinc-500 underline" href={faturaUrl} target="_blank" rel="noopener noreferrer">Abrir fatura</a>}
      </div>
      {aberto && qrBase64 && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`data:image/png;base64,${qrBase64}`} alt="QR Code do Pix" className="h-56 w-56 rounded-lg border border-zinc-200 bg-white p-2" />
      )}
      {copiaCola && <p className="text-xs text-zinc-500">No app do banco, escolha Pix &gt; Pix copia e cola e cole o código. A baixa aparece aqui sozinha depois do pagamento.</p>}
    </div>
  );
}
