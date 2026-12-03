import { BotaoSair } from "@/components/botao-sair";

export default function SemAcesso() {
  return (
    <main className="mx-auto max-w-md p-6 text-center">
      <h1 className="text-xl font-semibold">Cadastro não encontrado</h1>
      <p className="mt-2 text-zinc-600">
        Seu celular ainda não está cadastrado em nenhuma escolinha. Peça à coordenação para cadastrar este número.
      </p>
      <div className="mt-6">
        <BotaoSair />
      </div>
    </main>
  );
}
