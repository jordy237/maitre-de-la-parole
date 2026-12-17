import { useMemo } from 'react';
import type { Candidate } from '../../engine';
import { GhostButton, GoldButton } from '../components/ui';

function Confetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 70 }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 2.5,
        dur: 3 + Math.random() * 3,
        color: ['#f6c945', '#fde68a', '#ffffff', '#e3a71a', '#93c5fd'][i % 5],
      })),
    [],
  );
  return (
    <>
      {pieces.map((p, i) => (
        <span key={i} className="confetti rounded-sm" style={{ left: `${p.left}%`, background: p.color, animationDuration: `${p.dur}s`, animationDelay: `${p.delay}s` }} />
      ))}
    </>
  );
}

/** Écran de couronnement du nouveau Maître de la Parole. */
export function Coronation({
  winner,
  isYou,
  wins,
  onReplay,
  onHome,
}: {
  winner: Candidate;
  isYou: boolean;
  wins: number;
  onReplay: () => void;
  onHome: () => void;
}) {
  const total = winner.correctAnswers + winner.wrongAnswers;
  const rate = total ? Math.round((winner.correctAnswers / total) * 100) : 0;
  return (
    <div className="relative flex flex-col items-center py-6 text-center">
      <Confetti />
      <div className="pointer-events-none absolute top-0 h-80 w-80 rounded-full opacity-50 blur-3xl [background:radial-gradient(circle,rgba(246,201,69,0.6),transparent_70%)]" />
      <p className="relative animate-fade-in text-sm uppercase tracking-[0.4em] text-or-300">Le nouveau</p>
      <h2 className="relative animate-pop font-display text-4xl font-bold tracking-widest text-or-gradient sm:text-6xl">MAÎTRE DE LA PAROLE</h2>
      <div className="relative mt-6 animate-pop">
        <span className="absolute -top-10 left-1/2 -translate-x-1/2 text-5xl drop-shadow-[0_0_20px_rgba(246,201,69,0.8)]">👑</span>
        <div className="gold-border animate-glow flex h-36 w-36 items-center justify-center rounded-full text-7xl">{winner.avatar}</div>
      </div>
      <p className="relative mt-4 font-display text-3xl font-bold">{winner.name}</p>
      {isYou ? (
        <p className="relative mt-1 text-or-300">Félicitations, c’est toi !</p>
      ) : (
        <p className="relative mt-1 text-white/70">Ce sera pour la prochaine fois. Bravo pour ton parcours !</p>
      )}
      <div className="relative mt-6 grid w-full max-w-lg grid-cols-3 gap-3">
        <div className="rounded-2xl border border-white/10 bg-nuit-800/70 p-3">
          <p className="font-display text-3xl font-bold text-or-300">{wins}</p>
          <p className="text-xs text-white/60">victoire{wins > 1 ? 's' : ''}</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-nuit-800/70 p-3">
          <p className="font-display text-3xl font-bold text-or-300">{winner.correctAnswers}</p>
          <p className="text-xs text-white/60">bonnes réponses</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-nuit-800/70 p-3">
          <p className="font-display text-3xl font-bold text-or-300">{rate} %</p>
          <p className="text-xs text-white/60">de réussite</p>
        </div>
      </div>
      <div className="relative mt-8 flex flex-wrap justify-center gap-3">
        <GoldButton onClick={onReplay}>{isYou ? 'Défendre mon titre' : 'Rejouer'}</GoldButton>
        <GhostButton onClick={onHome}>Retour à l’accueil</GhostButton>
      </div>
    </div>
  );
}
