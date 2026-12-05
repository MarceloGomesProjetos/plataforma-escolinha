"use client";
import { useActionState } from "react";
import { criarSubcontaAsaas, ligarContaExistente, salvarSplit, type Estado } from "./actions";

function Aviso({ e }: { e: Estado }) {
  return (
    <>
      {e.erro && <p className="text-sm text-red-600 sm:col-span-2">{e.erro}</p>}
      {e.ok && <p className="text-sm text-green-700 sm:col-span-2">{e.ok}</p>}
    </>
  );
}

export type Prefill = { nome: string; cnpj: string; endereco: string; email: string; telefone: string };

export function FormSubconta({ escolinhaId, p }: { escolinhaId: string; p: Prefill }) {
  const [estado, acao, enviando] = useActionState<Estado, FormData>(criarSubcontaAsaas, {});
  return (
    <form action={acao} className="cartao grid gap-3 sm:grid-cols-2">
      <h2 className="font-semibold sm:col-span-2">Criar subconta Asaas da escolinha</h2>
      <p className="text-sm text-zinc-500 sm:col-span-2">
        A conta fica no CNPJ da escolinha: o dinheiro das mensalidades cai direto nela. O Asaas manda um e-mail para a escolinha criar a senha.
      </p>
      <input type="hidden" name="escolinha_id" value={escolinhaId} />
      <input name="name" className="campo sm:col-span-2" placeholder="Razão social" defaultValue={p.nome} required />
      <input name="cpfCnpj" className="campo" placeholder="CNPJ" inputMode="numeric" defaultValue={p.cnpj} required />
      <select name="companyType" className="campo" defaultValue="ASSOCIATION">
        <option value="ASSOCIATION">Associação</option>
        <option value="MEI">MEI</option>
        <option value="LIMITED">Limitada</option>
        <option value="INDIVIDUAL">Individual</option>
      </select>
      <input name="email" type="email" className="campo" placeholder="E-mail da escolinha (login no Asaas)" defaultValue={p.email} required />
      <input name="mobilePhone" className="campo" inputMode="tel" placeholder="Celular (DDD + número)" defaultValue={p.telefone} required />
      <input name="address" className="campo" placeholder="Rua" defaultValue={p.endereco} required />
      <input name="addressNumber" className="campo" placeholder="Número" required />
      <input name="province" className="campo" placeholder="Bairro" required />
      <input name="postalCode" className="campo" inputMode="numeric" placeholder="CEP" required />
      <input name="incomeValue" className="campo" inputMode="decimal" placeholder="Faturamento mensal (R$)" required />
      <input name="birthDate" type="date" className="campo" title="Só se for CPF" />
      <button className="botao sm:col-span-2" disabled={enviando}>{enviando ? "Criando…" : "Criar subconta e ligar Pix"}</button>
      <Aviso e={estado} />
    </form>
  );
}

export function FormContaExistente({ escolinhaId, email }: { escolinhaId: string; email: string }) {
  const [estado, acao, enviando] = useActionState<Estado, FormData>(ligarContaExistente, {});
  return (
    <form action={acao} className="cartao grid gap-3 sm:grid-cols-2">
      <h2 className="font-semibold sm:col-span-2">Ou ligar uma conta Asaas que a escolinha já tem</h2>
      <input type="hidden" name="escolinha_id" value={escolinhaId} />
      <input name="api_key" className="campo sm:col-span-2" placeholder="Chave de API da conta ($aact_...)" autoComplete="off" required />
      <input name="email" type="email" className="campo" placeholder="E-mail para avisos do webhook" defaultValue={email} required />
      <button className="botao-sec" disabled={enviando}>{enviando ? "Ligando…" : "Ligar conta"}</button>
      <Aviso e={estado} />
    </form>
  );
}

export function FormSplit({ escolinhaId, tipo, valor }: { escolinhaId: string; tipo: string; valor: number }) {
  const [estado, acao, enviando] = useActionState<Estado, FormData>(salvarSplit, {});
  return (
    <form action={acao} className="cartao grid gap-3 sm:grid-cols-2">
      <h2 className="font-semibold sm:col-span-2">Taxa da plataforma (split para a FloripaShort)</h2>
      <p className="text-sm text-zinc-500 sm:col-span-2">Descontada de cada mensalidade paga e enviada para a carteira da FloripaShort. 0 = sem taxa.</p>
      <input type="hidden" name="escolinha_id" value={escolinhaId} />
      <select name="split_tipo" className="campo" defaultValue={tipo}>
        <option value="percentual">Percentual (%)</option>
        <option value="fixo">Valor fixo (R$)</option>
      </select>
      <input name="split_valor" className="campo" inputMode="decimal" defaultValue={String(valor).replace(".", ",")} />
      <button className="botao-sec sm:col-span-2" disabled={enviando}>{enviando ? "Salvando…" : "Salvar taxa"}</button>
      <Aviso e={estado} />
    </form>
  );
}
