"use client";
import { useState } from "react";
import Link from "next/link";
import { importarAlunos, type LinhaImportacao } from "../actions";
import { lerCsv, lerData } from "@/lib/csv";
import { normalizarTelefone } from "@/lib/telefone";

const MODELO = "nome;data_nascimento;responsavel;telefone;email;observacoes_saude\nJoão da Silva;15/03/2017;Maria da Silva;(48) 99999-0000;maria@email.com;Asma leve\n";

type Previa = { linha: LinhaImportacao; problema: string | null };

export default function Importar() {
  const [previa, setPrevia] = useState<Previa[]>([]);
  const [resultado, setResultado] = useState<{ criados: number; erros: string[] } | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function lerArquivo(f: File) {
    setResultado(null);
    const linhas = lerCsv(await f.text());
    const [cab, ...dados] = linhas;
    const idx = (nome: string) => cab.findIndex((c) => c.toLowerCase().replace(/\s/g, "_").startsWith(nome));
    const iNome = idx("nome"), iNasc = idx("data"), iResp = idx("respons"), iTel = idx("tel"), iEmail = idx("email"), iObs = idx("obs");
    setPrevia(dados.map((d) => {
      const nasc = lerData(d[iNasc] ?? "");
      const tel = normalizarTelefone(d[iTel] ?? "");
      const linha: LinhaImportacao = {
        nome: d[iNome] ?? "", data_nascimento: nasc ?? "", responsavel_nome: d[iResp] ?? "",
        responsavel_telefone: tel ?? "", responsavel_email: iEmail >= 0 ? d[iEmail] : "", observacoes_saude: iObs >= 0 ? d[iObs] : "",
      };
      const problema = !linha.nome ? "sem nome" : !nasc ? "data inválida" : !linha.responsavel_nome ? "sem responsável" : !tel ? "celular inválido" : null;
      return { linha, problema };
    }));
  }

  const validas = previa.filter((p) => !p.problema);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Importar alunos da planilha</h1>
      <div className="cartao space-y-3 text-sm text-zinc-700">
        <p>Salve a planilha como CSV com as colunas: <b>nome, data_nascimento, responsavel, telefone</b> e, se quiser, <b>email</b> e <b>observacoes_saude</b>. Datas no formato dd/mm/aaaa.</p>
        <a className="text-marca underline" download="modelo-alunos.csv" href={`data:text/csv;charset=utf-8,${encodeURIComponent(MODELO)}`}>Baixar modelo</a>
        <input type="file" accept=".csv,text/csv" className="block" onChange={(e) => e.target.files?.[0] && lerArquivo(e.target.files[0])} />
      </div>

      {previa.length > 0 && !resultado && (
        <>
          <p className="text-sm">{validas.length} de {previa.length} linhas prontas para importar.</p>
          <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
            <table className="w-full text-sm">
              <thead className="bg-zinc-50 text-left"><tr><th className="p-2">Aluno</th><th className="p-2">Nascimento</th><th className="p-2">Responsável</th><th className="p-2">Situação</th></tr></thead>
              <tbody>
                {previa.map((p, i) => (
                  <tr key={i} className="border-t border-zinc-100">
                    <td className="p-2">{p.linha.nome}</td>
                    <td className="p-2">{p.linha.data_nascimento}</td>
                    <td className="p-2">{p.linha.responsavel_nome}</td>
                    <td className={`p-2 ${p.problema ? "text-red-600" : "text-green-700"}`}>{p.problema ?? "ok"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button className="botao" disabled={enviando || validas.length === 0} onClick={async () => {
            setEnviando(true);
            setResultado(await importarAlunos(validas.map((v) => v.linha)));
            setEnviando(false);
          }}>{enviando ? "Importando..." : `Importar ${validas.length} alunos`}</button>
        </>
      )}

      {resultado && (
        <div className="cartao space-y-2">
          <p className="font-medium">{resultado.criados} alunos importados.</p>
          {resultado.erros.map((e) => <p key={e} className="text-sm text-red-600">{e}</p>)}
          <Link href="/admin/alunos" className="botao inline-flex">Ver alunos</Link>
        </div>
      )}
    </div>
  );
}
