import { BotaoSair } from "@/components/botao-sair";
import { TelaPlataforma } from "@/components/tela-plataforma";

export default function SemAcesso() {
  return (
    <TelaPlataforma>
      <div className="text-center">
        <h1 className="text-xl font-semibold">Cadastro não encontrado</h1>
        <p className="mt-2 text-white/70">
          Seu celular ainda não está cadastrado em nenhuma escolinha. Peça à coordenação para cadastrar este número.
        </p>
        <div className="mt-6 [&_button]:text-white/60">
          <BotaoSair />
        </div>
      </div>
    </TelaPlataforma>
  );
}
