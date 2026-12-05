# Financeiro com Pix (Asaas)

Mensalidade mensal por aluno com Pix dinâmico (QR Code + copia e cola), emitida na conta Asaas **da própria escolinha**. O pagamento dá baixa sozinho pelo webhook. O admin também dá baixa manual em dinheiro e vê quem está em atraso. O responsável vê e paga no app.

## Como funciona

- **Conta por escolinha.** O superusuário abre **Plataforma > Escolinhas > Financeiro** e cria a subconta Asaas no CNPJ da escolinha (modelo "Parceiro de indicação": a escolinha recebe e-mail do Asaas e acessa a conta dela). Se a escolinha já tem conta Asaas, dá para ligar pela chave de API.
- Ao ligar, o app guarda a chave na tabela `asaas_credenciais` (ninguém lê pelo app, só o servidor) e **cadastra sozinho o webhook** na conta da escolinha, com um token próprio. Não é preciso configurar webhook no painel do Asaas.
- **Taxa da plataforma (split):** por escolinha, em percentual ou valor fixo, vai para a carteira `ASAAS_WALLET_ID` (FloripaShort). Padrão 0.
- **Admin > Mensalidades:** valor padrão e dia de vencimento; gerar as mensalidades do mês (aplica o desconto de cada aluno, bolsista 100% não recebe); recebido x previsto; "Recebi em dinheiro" (avisa o Asaas), cancelar, gerar Pix de novo. **Em atraso** agrupa por aluno com botão de cobrar no WhatsApp.
- **Quem paga no Asaas:** o responsável com CPF válido (o principal primeiro). Sem isso, usa o CPF do aluno. Sem nenhum CPF, a mensalidade fica criada sem Pix (baixa manual) e aparece o aviso "Sem Pix".
- O Asaas não manda e-mail/SMS para as famílias (`notificationDisabled`), porque SMS e WhatsApp do Asaas são cobrados. O aviso é pelo app.

## Variáveis do Worker `apitonabase` (Settings > Variables and Secrets, só runtime)

| Nome | Tipo | Valor |
| --- | --- | --- |
| `ASAAS_API_KEY` | segredo | chave da conta raiz FloripaShort (cria subcontas) |
| `ASAAS_WALLET_ID` | texto | carteira da FloripaShort (recebe o split) |
| `ASAAS_AMBIENTE` | texto | `sandbox` ou `producao` |
| `SUPABASE_SERVICE_ROLE_KEY` | segredo | Supabase > Project Settings > API Keys > `service_role` (ou secret key). **Nunca** com prefixo `NEXT_PUBLIC_` e **não** nas variáveis de build. |

## Banco

Rodar `supabase/migrations/20261208000001_financeiro.sql` no SQL Editor.

## Testar no sandbox

1. Plataforma > Escolinhas > **Financeiro** da escolinha > criar subconta (no sandbox, até 20 por dia; aprovação automática).
2. Admin > Mensalidades: preencher valor e vencimento, gerar o mês.
3. Entrar como responsável e copiar o Pix. No painel sandbox do Asaas (conta da subconta), abrir a cobrança e usar **"Confirmar pagamento"** / pagar o QR de teste.
4. Em segundos a mensalidade aparece como **Pago** no app.

## Passar para produção

1. Conta Asaas de produção da FloripaShort aprovada, com criação de subcontas por API liberada.
2. Trocar `ASAAS_API_KEY` e `ASAAS_WALLET_ID` pelos de produção e `ASAAS_AMBIENTE=producao`.
3. As escolinhas ligadas no sandbox precisam ser ligadas de novo (as chaves de sandbox não valem em produção): apagar a linha em `asaas_credenciais` e `financeiro_config` da escolinha e refazer o passo 1.
