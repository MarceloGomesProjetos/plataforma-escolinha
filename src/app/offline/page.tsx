import { TelaPlataforma } from "@/components/tela-plataforma";

export default function Offline() {
  return (
    <TelaPlataforma>
      <div className="text-center">
        <h1 className="text-xl font-semibold">Sem conexão</h1>
        <p className="mt-2 text-white/70">
          Esta página ainda não foi aberta neste celular. Abra a chamada da turma uma vez com sinal para usá-la offline.
        </p>
      </div>
    </TelaPlataforma>
  );
}
