/** Mesma regra da função categoria_de no banco: Sub-(idade que completa no ano + 1 + ajuste). */
export function categoriaDe(dataNascimento: string, anoRef = new Date().getFullYear(), ajuste = 0): string {
  const ano = Number(dataNascimento.slice(0, 4));
  return `Sub-${anoRef - ano + 1 + ajuste}`;
}

export const DIAS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"] as const;
