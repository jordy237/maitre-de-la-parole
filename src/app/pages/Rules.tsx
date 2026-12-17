import { Page } from '../components/ui';

const STEPS = [
  {
    title: '1. Le Coup d’envoi',
    body: [
      'Quatre candidats : le Maître de la Parole en titre (s’il existe) et trois challengers. Tous commencent au VERT.',
      'Chacun à son tour répond à une question biblique à quatre propositions (15 secondes).',
      'Première erreur : ORANGE. Deuxième erreur : ROUGE. Une bonne réponse ne fait jamais revenir en arrière.',
      'Ne pas répondre à temps compte comme une erreur.',
    ],
  },
  {
    title: '2. Le premier duel',
    body: [
      'Le candidat au rouge choisit lui-même son adversaire. Il ne répond pas au duel : seul le candidat désigné répond.',
      'Bonne réponse : le désigné reste, le candidat rouge est éliminé.',
      'Mauvaise réponse ou temps écoulé : le désigné est éliminé, le candidat rouge est sauvé.',
      'Après le duel, tous les candidats restants reviennent au VERT.',
    ],
  },
  {
    title: '3. Le Coup par Coup',
    body: [
      'Trois candidats. Une question, sept propositions : six sont bonnes, une seule est l’intruse.',
      'Chacun son tour choisit une proposition (10 secondes). Une proposition ne peut être choisie qu’une fois.',
      'Tomber sur l’intruse ou ne pas répondre fait avancer la couleur. Au rouge : deuxième duel, même règle que le premier.',
    ],
  },
  {
    title: '4. Le Coup Fatal',
    body: [
      'Les deux finalistes ont chacun 60 secondes. Seul le chrono de celui qui a la main tourne.',
      'Bonne réponse : le chrono s’arrête et la main passe. Mauvaise réponse ou question passée : le chrono continue.',
      'Celui dont le chrono atteint zéro perd. L’autre devient le Maître de la Parole !',
    ],
  },
];

export function Rules() {
  return (
    <Page title="Règles du jeu">
      <div className="grid gap-5 md:grid-cols-2">
        {STEPS.map((s) => (
          <section key={s.title} className="gold-border rounded-2xl p-5">
            <h3 className="mb-3 font-display text-xl font-bold text-or-300">{s.title}</h3>
            <ul className="space-y-2 text-white/85">
              {s.body.map((b) => (
                <li key={b} className="flex gap-2">
                  <span className="text-or-400">◆</span>
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-4 rounded-2xl border border-white/10 bg-nuit-800/50 p-5">
        <span className="flex items-center gap-2"><span className="h-4 w-4 rounded-full bg-vert" /> Vert : aucune erreur</span>
        <span className="flex items-center gap-2"><span className="h-4 w-4 rounded-full bg-orange" /> Orange : une erreur</span>
        <span className="flex items-center gap-2"><span className="h-4 w-4 rounded-full bg-rouge" /> Rouge : deux erreurs, duel</span>
      </div>
    </Page>
  );
}
