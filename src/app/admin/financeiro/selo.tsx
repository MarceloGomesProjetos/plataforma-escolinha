export type StatusCob = "pendente" | "pago" | "cancelado" | "estornado";

export function Selo({ status, atrasada }: { status: StatusCob; atrasada: boolean }) {
  const [txt, cor] =
    status === "pago" ? ["Pago", "bg-green-100 text-green-800"]
    : status === "estornado" ? ["Estornado", "bg-zinc-100 text-zinc-700"]
    : status === "cancelado" ? ["Cancelado", "bg-zinc-100 text-zinc-700"]
    : atrasada ? ["Em atraso", "bg-red-100 text-red-800"]
    : ["Em aberto", "bg-amber-100 text-amber-800"];
  return <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${cor}`}>{txt}</span>;
}
