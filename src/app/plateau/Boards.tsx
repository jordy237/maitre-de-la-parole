import type { Candidate } from '../../engine';

const LETTERS = 'ABCDEFG';

type OptState = 'idle' | 'correct' | 'wrong' | 'picked' | 'dim';

function OptionButton({
  index,
  label,
  state,
  enabled,
  onClick,
  big,
}: {
  index: number;
  label: string;
  state: OptState;
  enabled: boolean;
  onClick: () => void;
  big?: boolean;
}) {
  const styles: Record<OptState, string> = {
    idle: 'border-or-400/40 bg-nuit-800/90 hover:border-or-300 hover:bg-nuit-700',
    correct: 'border-vert bg-vert/25 animate-pop shadow-[0_0_30px_rgba(34,197,94,0.55)]',
    wrong: 'border-rouge bg-rouge/25 animate-shake shadow-[0_0_30px_rgba(239,68,68,0.55)]',
    picked: 'border-vert/70 bg-vert/15 opacity-80',
    dim: 'border-white/10 bg-nuit-800/60 opacity-50',
  };
  return (
    <button
      type="button"
      disabled={!enabled}
      onClick={onClick}
      className={`group flex min-h-12 w-full items-center gap-3 rounded-2xl border-2 px-3 text-left transition active:scale-[0.98] disabled:cursor-default ${big ? 'py-3 text-base sm:py-4 sm:text-xl' : 'py-2.5 text-base'} ${styles[state]} ${enabled ? 'cursor-pointer' : ''}`}
    >
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display font-bold ${
          state === 'correct' || state === 'picked' ? 'bg-vert text-nuit-900' : state === 'wrong' ? 'bg-rouge text-white' : 'bg-or-400 text-nuit-900'
        }`}
      >
        {state === 'picked' ? '✓' : LETTERS[index]}
      </span>
      <span className="font-semibold">{label}</span>
    </button>
  );
}

export function QuestionText({ text, sub }: { text: string; sub?: string }) {
  return (
    <div key={text} className="animate-fade-in rounded-3xl border border-or-400/30 bg-gradient-to-b from-nuit-700/90 to-nuit-800/90 px-5 py-5 text-center shadow-[inset_0_0_40px_rgba(246,201,69,0.08)]">
      {sub && <p className="mb-2 text-xs font-bold uppercase tracking-[0.3em] text-or-400">{sub}</p>}
      <p className="text-xl font-semibold leading-snug sm:text-2xl">{text}</p>
    </div>
  );
}

/** Quatre propositions (coup d'envoi, duel, finale). */
export function ChoiceBoard({
  options,
  canAnswer,
  onAnswer,
  correctIndex,
  chosenIndex,
}: {
  options: string[];
  canAnswer: boolean;
  onAnswer: (i: number) => void;
  correctIndex?: number;
  chosenIndex?: number | null;
}) {
  const revealed = correctIndex !== undefined;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {options.map((o, i) => {
        let state: OptState = 'idle';
        if (revealed) state = i === correctIndex ? 'correct' : i === chosenIndex ? 'wrong' : 'dim';
        return <OptionButton key={`${o}-${i}`} index={i} label={o} state={state} enabled={canAnswer && !revealed} onClick={() => onAnswer(i)} big />;
      })}
    </div>
  );
}

/** Sept propositions du Coup par Coup. L'intruse n'est connue qu'une fois choisie. */
export function CoupParCoupBoard({
  options,
  picked,
  canAnswer,
  onAnswer,
  intruderIndex,
  justPicked,
}: {
  options: string[];
  picked: number[];
  canAnswer: boolean;
  onAnswer: (i: number) => void;
  intruderIndex?: number;
  justPicked?: number | null;
}) {
  return (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
      {options.map((o, i) => {
        let state: OptState = 'idle';
        if (i === intruderIndex) state = 'wrong';
        else if (i === justPicked) state = 'correct';
        else if (picked.includes(i)) state = 'picked';
        else if (intruderIndex !== undefined) state = 'dim';
        const taken = picked.includes(i) || intruderIndex !== undefined;
        return <OptionButton key={`${o}-${i}`} index={i} label={o} state={state} enabled={canAnswer && !taken} onClick={() => onAnswer(i)} />;
      })}
    </div>
  );
}

/** Le candidat rouge choisit son adversaire. */
export function OpponentPicker({ candidates, redId, onPick }: { candidates: Candidate[]; redId: string; onPick: (id: string) => void }) {
  const pool = candidates.filter((c) => !c.eliminated && c.id !== redId);
  return (
    <div className="animate-pop text-center">
      <p className="mb-1 font-display text-3xl font-bold tracking-wider text-rouge drop-shadow-[0_0_20px_rgba(239,68,68,0.7)] sm:text-4xl">TU ES AU ROUGE !</p>
      <p className="mb-6 font-display text-xl tracking-wider text-or-300">CHOISIS TON ADVERSAIRE !</p>
      <div className="grid gap-3 sm:grid-cols-3">
        {pool.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => onPick(c.id)}
            className="gold-border flex flex-col items-center rounded-2xl p-4 transition hover:-translate-y-1 hover:brightness-125 active:scale-95"
          >
            <span className="text-5xl">{c.avatar}</span>
            <span className="mt-2 font-semibold">{c.name}</span>
            <span className={`mt-2 h-3.5 w-3.5 rounded-full ${c.color === 'green' ? 'bg-vert' : c.color === 'orange' ? 'bg-orange' : 'bg-rouge'}`} />
            <span className="mt-1 text-xs text-white/60">
              {c.correctAnswers} bonne{c.correctAnswers > 1 ? 's' : ''} · {c.wrongAnswers} erreur{c.wrongAnswers > 1 ? 's' : ''}
            </span>
          </button>
        ))}
      </div>
      <p className="mt-4 text-sm text-white/60">Toi, tu ne réponds pas : seul le candidat désigné reçoit la question du duel.</p>
    </div>
  );
}
