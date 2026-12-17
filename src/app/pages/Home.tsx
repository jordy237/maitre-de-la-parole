import { Link, useNavigate } from 'react-router-dom';
import { play } from '../audio/sound';
import { Logo, SoundToggle } from '../components/ui';
import { HostAvatar } from '../components/Host';
import { currentSoloChampion } from '../../game/history';

const LINKS = [
  { to: '/regles', label: 'Règles du jeu', icon: '📜' },
  { to: '/classement', label: 'Classement général', icon: '🏆' },
  { to: '/champions', label: 'Historique des champions', icon: '👑' },
  { to: '/questions', label: 'Banque de questions', icon: '📖' },
  { to: '/parametres', label: 'Profil et paramètres', icon: '⚙️' },
];

export function Home() {
  const nav = useNavigate();
  const champion = currentSoloChampion();

  return (
    <div className="relative flex min-h-screen flex-col items-center overflow-hidden px-4 pb-12 pt-8">
      <div className="plateau-lights" />
      <div className="pointer-events-none absolute left-1/2 top-24 h-[640px] w-[640px] -translate-x-1/2 rounded-full opacity-30 [background:conic-gradient(from_0deg,transparent,rgba(246,201,69,0.35),transparent_30%,rgba(96,140,255,0.3),transparent_60%)] animate-sweep blur-2xl" />

      <div className="relative z-10 flex w-full max-w-5xl justify-end">
        <SoundToggle />
      </div>

      <main className="relative z-10 mt-4 flex w-full max-w-5xl flex-col items-center">
        <Logo />
        <p className="mt-4 text-center text-lg text-white/85 sm:text-xl">Le grand jeu de culture biblique</p>
        <p className="mt-1 text-center text-sm uppercase tracking-[0.35em] text-or-300/80">Une question. Une réponse. Un champion.</p>

        <div className="mt-10 grid w-full gap-5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => {
              play('generique');
              nav('/solo');
            }}
            className="group gold-border animate-glow rounded-3xl p-6 text-left transition hover:-translate-y-1"
          >
            <div className="mb-3 flex -space-x-3 text-4xl">
              <span>🙂</span>
              <span>🧑🏾</span>
              <span>👩🏽</span>
              <span>👨🏿</span>
            </div>
            <h3 className="font-display text-2xl font-bold tracking-wider text-or-gradient">JOUER EN SOLO</h3>
            <p className="mt-2 text-white/80">Affronte trois candidats virtuels sur le plateau, du Coup d’envoi jusqu’au Coup Fatal.</p>
            <span className="mt-4 inline-block rounded-full bg-or-400 px-4 py-1.5 text-sm font-bold uppercase text-nuit-900 group-hover:brightness-110">Entrer sur le plateau →</span>
          </button>

          <div className="rounded-3xl border border-white/10 bg-nuit-800/60 p-6 text-left" aria-disabled>
            <div className="mb-3 text-4xl">📲</div>
            <h3 className="font-display text-2xl font-bold tracking-wider text-white/70">JOUER EN MULTIJOUEUR</h3>
            <p className="mt-2 text-white/60">Crée une émission et invite les candidats par WhatsApp, SMS ou lien. Chacun joue depuis son téléphone.</p>
            <span className="mt-4 inline-block rounded-full border border-white/20 px-4 py-1.5 text-sm text-white/60">En préparation : nécessite le serveur en ligne</span>
          </div>
        </div>

        {champion && (
          <div className="mt-8 flex items-center gap-3 rounded-2xl border border-or-400/30 bg-nuit-800/60 px-5 py-3">
            <span className="text-3xl">{champion.avatar}</span>
            <div>
              <p className="text-xs uppercase tracking-widest text-or-400">Maître de la Parole en titre</p>
              <p className="font-semibold">
                {champion.name} · {champion.wins} victoire{champion.wins > 1 ? 's' : ''}
              </p>
            </div>
          </div>
        )}

        <nav className="mt-10 grid w-full grid-cols-2 gap-3 sm:grid-cols-5">
          {LINKS.map((l) => (
            <Link key={l.to} to={l.to} className="flex flex-col items-center gap-1 rounded-2xl border border-white/10 bg-nuit-800/50 px-3 py-4 text-center text-sm text-white/85 transition hover:border-or-400/60 hover:text-or-300">
              <span className="text-2xl">{l.icon}</span>
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="mt-12 flex items-center gap-3 text-white/60">
          <HostAvatar talking={false} size={44} />
          <p className="text-sm">Pour les activités et événements de la CMCI.</p>
        </div>
      </main>
    </div>
  );
}
