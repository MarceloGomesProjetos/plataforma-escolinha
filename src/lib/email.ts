/** Normaliza um e-mail para o formato salvo no banco (minúsculas, sem espaços). Nulo se for inválido. */
export function normalizarEmail(entrada: string): string | null {
  const e = entrada.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : null;
}
