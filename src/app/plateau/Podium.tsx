import type { Candidate } from '../../engine';

const COLOR_CLASS = {
  green: 'bg-vert shadow-[0_0_18px_rgba(34,197,94,0.8)]',
  orange: 'bg-orange shadow-[0_0_18px_rgba(249,115,22,0.8)]',
  red: 'bg-rouge shadow-[0_0_22px_rgba(239,68,68,0.9)] animate-pulse',
} as const;

const COLOR_LABEL = { green: 'Vert', orange: 'Orange', red: 'Rouge' } as const;

/** Pupitre virtuel d'un candidat : portrait, nom, couleur, état. */
export function Podium({
  c,
  active,
  isYou,
  subtitle,
  compact = false,
}: {
  c: Candidate;
  active: boolean;
  isYou: boolean;
  subtitle?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={`relative flex flex-col items-center rounded-2xl px-2 pb-3 pt-3 transition-all duration-500 ${
        c.eliminated ? 'scale-95 opacity-35 grayscale' : active ? 'gold-border -translate-y-1 animate-glow' : 'border border-white/10 bg-nuit-800/70'
      }`}
    >
      {c.isChampion && (
        <span className="absolute -top-3 rounded-full bg-or-400 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-nuit-900">👑 En titre</span>
      )}
      <div className={`${compact ? 'text-3xl' : 'text-4xl sm:text-5xl'} ${active ? 'animate-float' : ''}`}>{c.avatar}</div>
      <p className={`mt-1 max-w-full truncate font-semibold ${compact ? 'text-xs' : 'text-sm sm:text-base'}`}>
        {c.name}
        {isYou && <span className="text-or-300"> (toi)</span>}
      </p>
      {c.eliminated ? (
        <p className="mt-1 text-xs font-bold uppercase tracking-wider text-rouge">Éliminé</p>
      ) : (
        <div className="mt-2 flex items-center gap-1.5">
          <span className={`h-3.5 w-3.5 rounded-full ${COLOR_CLASS[c.color]}`} aria-label={COLOR_LABEL[c.color]} />
          {!compact && <span className="text-xs text-white/70">{COLOR_LABEL[c.color]}</span>}
        </div>
      )}
      {subtitle && <p className="mt-1 text-center text-[11px] text-white/50">{subtitle}</p>}
      {/* socle du pupitre */}
      <div className="absolute -bottom-1 left-2 right-2 h-1.5 rounded-full bg-gradient-to-r from-transparent via-or-400/60 to-transparent" />
    </div>
  );
}
