import { obterContexto } from "@/lib/contexto";
import { criarClienteServidor } from "@/lib/supabase/server";
import { FormAluno } from "../form-aluno";

export default async function NovoAluno() {
  const ctx = await obterContexto();
  const supabase = await criarClienteServidor();
  const { data: turmas } = await supabase.from("turmas").select("id, nome, categoria").eq("escolinha_id", ctx.escolinha.id).eq("ativa", true).order("nome");
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Novo aluno</h1>
      <FormAluno turmas={turmas ?? []} ajuste={ctx.escolinha.ajuste_categoria} />
    </div>
  );
}
