import { obterContexto } from "@/lib/contexto";
import { FormTurma } from "../form-turma";
import { dadosDoForm } from "../dados";

export default async function NovaTurma() {
  const ctx = await obterContexto();
  const { treinadores, categorias } = await dadosDoForm(ctx.escolinha.id);
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Nova turma</h1>
      <FormTurma treinadores={treinadores} categorias={categorias} />
    </div>
  );
}
