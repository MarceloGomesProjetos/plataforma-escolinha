import { redirect } from "next/navigation";
import { BotaoSair } from "@/components/botao-sair";
import { TelaPlataforma } from "@/components/tela-plataforma";
import { listarPerfis } from "@/lib/contexto";
import type { Papel } from "@/lib/tipos";
import { escolherPerfil } from "./actions";

const ROTULO: Record<Papel, string> = {
  super_admin: "Superusuário ApitoNaBase",
  admin: "Admin",
  treinador: "Treinador",
  responsavel: "Responsável",
};

/** Para quem tem mais de um perfil (ex.: treinador e pai de aluno): escolhe como quer entrar. */
export default async function EscolherPerfil() {
  const { perfis } = await listarPerfis();
  if (perfis.length === 0) redirect("/sem-acesso");
  return (
    <TelaPlataforma>
      <h1 className="text-center text-xl font-semibold">Entrar como</h1>
      <div className="mt-4 space-y-2">
        {perfis.map((p) => (
          <form key={p.chave} action={escolherPerfil}>
            <input type="hidden" name="chave" value={p.chave} />
            <button className="w-full rounded-xl bg-white/10 p-3 text-left hover:bg-white/20">
              <span className="block font-semibold">{ROTULO[p.papel]}</span>
              <span className="text-sm text-white/70">{p.escolinhaNome ?? "Todas as escolinhas"}</span>
            </button>
          </form>
        ))}
      </div>
      <div className="mt-6 text-center [&_button]:text-white/60">
        <BotaoSair />
      </div>
    </TelaPlataforma>
  );
}
