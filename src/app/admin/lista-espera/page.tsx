import { obterContexto } from "@/lib/contexto";
import { criarClienteServidor } from "@/lib/supabase/server";
import { categoriaDe } from "@/lib/categoria";
import { formatarTelefone, linkWhatsApp } from "@/lib/telefone";
import { mudarStatus, salvarCapacidade } from "./actions";

type Item = {
  id: string;
  crianca_nome: string;
  data_nascimento: string;
  responsavel_nome: string;
  telefone: string;
  status: "aguardando" | "chamado" | "matriculado" | "desistiu";
  criado_em: string;
};

const ROTULO: Record<Item["status"], string> = {
  aguardando: "Aguardando",
  chamado: "Vaga oferecida",
  matriculado: "Matriculado",
  desistiu: "Desistiu",
};

export default async function ListaEspera({ searchParams }: { searchParams: Promise<{ todos?: string }> }) {
  const { todos } = await searchParams;
  const ctx = await obterContexto();
  const supabase = await criarClienteServidor();
  const esc = ctx.escolinha.id;
  const [{ data: escolinha }, ativos, { data: lista }] = await Promise.all([
    supabase.from("escolinhas").select("capacidade").eq("id", esc).single(),
    supabase.from("alunos").select("id", { count: "exact", head: true }).eq("escolinha_id", esc).eq("ativo", true),
    supabase
      .from("lista_espera")
      .select("id, crianca_nome, data_nascimento, responsavel_nome, telefone, status, criado_em")
      .eq("escolinha_id", esc)
      .order("criado_em"),
  ]);
  const capacidade = escolinha?.capacidade ?? 80;
  const ocupadas = ativos.count ?? 0;
  const vagas = Math.max(capacidade - ocupadas, 0);
  const itens = (lista ?? []) as Item[];
  // Posição = ordem de chegada entre quem está na fila (aguardando ou com vaga oferecida)
  let pos = 0;
  const comPosicao = itens.map((i) => ({ ...i, posicao: i.status === "aguardando" || i.status === "chamado" ? ++pos : null }));
  const visiveis = todos ? comPosicao : comPosicao.filter((i) => i.posicao !== null);

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Lista de espera</h1>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="cartao">
          <div className="text-sm text-zinc-500">Vagas ocupadas</div>
          <div className="text-3xl font-semibold">{ocupadas} / {capacidade}</div>
        </div>
        <div className="cartao">
          <div className="text-sm text-zinc-500">Vagas abertas</div>
          <div className="text-3xl font-semibold">{vagas}</div>
        </div>
        <div className="cartao">
          <div className="text-sm text-zinc-500">Na fila</div>
          <div className="text-3xl font-semibold">{pos}</div>
        </div>
      </div>

      <form action={salvarCapacidade} className="cartao flex flex-wrap items-end gap-3">
        <div>
          <label className="rotulo" htmlFor="cap">Capacidade máxima de alunos</label>
          <input id="cap" name="capacidade" type="number" min={1} defaultValue={capacidade} className="campo w-32" />
        </div>
        <button className="botao-sec">Salvar</button>
        <p className="text-sm text-zinc-500">A página pública mostra as vagas com base neste número e nos alunos ativos.</p>
      </form>

      <div className="flex items-center justify-between">
        <p className="text-sm text-zinc-500">Ordem de chegada. Ofereça cada vaga para o primeiro da fila da categoria.</p>
        <a href={todos ? "?" : "?todos=1"} className="text-sm font-medium text-marca underline">
          {todos ? "Só quem está na fila" : "Ver todos"}
        </a>
      </div>

      {visiveis.length === 0 ? (
        <p className="cartao text-zinc-500">Ninguém na lista de espera.</p>
      ) : (
        <ul className="space-y-2">
          {visiveis.map((i) => (
            <li key={i.id} className="cartao flex flex-wrap items-center gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-zinc-100 font-semibold">
                {i.posicao ? `${i.posicao}º` : "–"}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-medium">
                  {i.crianca_nome}{" "}
                  <span className="text-sm text-zinc-500">
                    · {categoriaDe(i.data_nascimento, undefined, ctx.escolinha.ajuste_categoria)}
                  </span>
                </div>
                <div className="text-sm text-zinc-500">
                  {i.responsavel_nome} ·{" "}
                  <a
                    className="underline"
                    target="_blank"
                    rel="noopener noreferrer"
                    href={linkWhatsApp(i.telefone, `Olá, ${i.responsavel_nome}! Aqui é do ${ctx.escolinha.nome}. Abriu uma vaga para ${i.crianca_nome}.`)}
                  >
                    {formatarTelefone(i.telefone)}
                  </a>{" "}
                  · desde {new Date(i.criado_em).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}
                </div>
              </div>
              <form action={mudarStatus} className="flex items-center gap-2">
                <input type="hidden" name="id" value={i.id} />
                <select name="status" defaultValue={i.status} className="campo w-auto py-1 text-sm">
                  {Object.entries(ROTULO).map(([k, r]) => (
                    <option key={k} value={k}>{r}</option>
                  ))}
                </select>
                <button className="botao-sec py-1 text-sm">Salvar</button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
