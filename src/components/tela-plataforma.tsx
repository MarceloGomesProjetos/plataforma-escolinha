/** Moldura com a identidade ApitoNaBase, usada nas telas antes do login (marca da plataforma, não da escolinha). */
export function TelaPlataforma({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-apito-navy text-white">
      <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center p-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/apitonabase-logo.webp" alt="ApitoNaBase, sistema para escolinhas" width={720} height={495} className="mx-auto mb-6 w-64 [mask-image:radial-gradient(ellipse_at_center,black_68%,transparent_100%)]" />
        {children}
        <p className="mt-10 text-center text-xs text-white/40">ApitoNaBase · versão 2026.12.05-financeiro</p>
      </main>
    </div>
  );
}
