/** Deixa só os dígitos do CPF. */
export function limparCpf(v: string | null | undefined): string {
  return (v ?? "").replace(/\D/g, "");
}

/** Valida os dígitos verificadores do CPF (espera 11 dígitos). */
export function cpfValido(v: string): boolean {
  const d = limparCpf(v);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  for (const n of [9, 10]) {
    let soma = 0;
    for (let i = 0; i < n; i++) soma += Number(d[i]) * (n + 1 - i);
    if (((soma * 10) % 11) % 10 !== Number(d[n])) return false;
  }
  return true;
}

export function formatarCpf(v: string | null | undefined): string {
  const d = limparCpf(v);
  return d.length === 11 ? `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}` : d;
}
