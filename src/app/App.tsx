/** Socle provisoire : l'écran d'accueil complet arrive en phase 3. */
export function App() {
  return (
    <main className="flex min-h-full flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="font-[family-name:var(--font-display)] text-4xl font-bold tracking-widest text-or-gradient sm:text-6xl">
        LE MAÎTRE DE LA PAROLE
      </h1>
      <p className="text-lg text-white/80">Une question. Une réponse. Un champion.</p>
      <p className="text-sm text-white/50">Application en cours de construction.</p>
    </main>
  );
}
