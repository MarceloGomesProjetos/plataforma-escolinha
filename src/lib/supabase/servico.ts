import { createClient } from "@supabase/supabase-js";

/**
 * Cliente com a service role: ignora RLS. Só no servidor, e só para o que o usuário logado não pode
 * ler (credenciais do Asaas) ou quando não há usuário (webhook do Asaas).
 * Variável do Worker (segredo, nunca NEXT_PUBLIC_): SUPABASE_SERVICE_ROLE_KEY.
 */
export function criarClienteServico() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave) throw new Error("Falta a variável SUPABASE_SERVICE_ROLE_KEY no Worker.");
  return createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } });
}
