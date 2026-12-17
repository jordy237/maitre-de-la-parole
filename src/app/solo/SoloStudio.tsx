import { useEffect, useMemo, useRef, useState } from 'react';
import type { Reveal } from '../../engine';
import { INITIAL_BANK } from '../../data/questions';
import { BankQuestionSource } from '../../game/bankSource';
import { recordChampion } from '../../game/history';
import { LinePicker, narrate, PHASE_LABEL } from '../../host/dialogues';
import { speak, stopSpeaking } from '../../host/voice';
import { SoloGameAdapter, type SoloSnapshot } from '../../solo/SoloGameAdapter';
import { LEVEL_LABEL, type BotLevel } from '../../solo/bots';
import { play } from '../audio/sound';
import { HostBubble } from '../components/Host';
import { GhostButton, GoldButton, SoundToggle } from '../components/ui';
import { ChoiceBoard, CoupParCoupBoard, OpponentPicker, QuestionText } from '../plateau/Boards';
import { Coronation } from '../plateau/Coronation';
import { Podium } from '../plateau/Podium';
import { RingTimer } from '../plateau/Timer';

export interface SoloSetupResult {
  name: string;
  avatar: string;
  level: BotLevel;
  isChampion: boolean;
  /** Mode de vérification (développement) : moins d'adversaires. */
  botCount?: number;
}

const PREFERRED = {
  debutant: ['facile', 'intermediaire'],
  intermediaire: ['intermediaire', 'facile', 'expert'],
  expert: ['expert', 'intermediaire'],
} as const;

export function SoloStudio({ setup, onReplay, onHome }: { setup: SoloSetupResult; onReplay: () => void; onHome: () => void }) {
  const seed = useMemo(() => (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0, []);
  const [game, setGame] = useState<SoloGameAdapter | null>(null);
  const [snap, setSnap] = useState<SoloSnapshot | null>(null);
  const [snapAt, setSnapAt] = useState(Date.now());
  const [now, setNow] = useState(Date.now());
  const [host, setHost] = useState<string | null>(null);
  const [reveal, setReveal] = useState<Reveal | null>(null);
  const [flash, setFlash] = useState<{ text: string; until: number } | null>(null);
  const [intro, setIntro] = useState(true);
  const [wins, setWins] = useState(0);
  const recorded = useRef(false);
  const picker = useMemo(() => new LinePicker(seed), [seed]);

  // Création de l'émission (une par montage).
  useEffect(() => {
    const g = new SoloGameAdapter({
      human: { name: setup.name, avatar: setup.avatar, isChampion: setup.isChampion },
      level: setup.level,
      botCount: setup.botCount,
      seed,
      questions: new BankQuestionSource(INITIAL_BANK, { seed, preferred: [...PREFERRED[setup.level]] }),
    });
    setGame(g);
    setSnap(g.snapshot);
    const names = (id: string) => g.fullState.candidates.find((c) => c.id === id)?.name ?? '';
    const off = g.subscribe((s) => {
      setSnap(s);
      setSnapAt(Date.now());
      setReveal(s.reveal);
      if (s.reveal && s.reveal.kind === 'fatal' && s.reveal.outcome !== 'correct') {
        setFlash({ text: s.reveal.outcome === 'pass' ? 'Question passée' : s.reveal.outcome === 'timeout' ? 'Temps écoulé' : 'Faux !', until: Date.now() + 1_100 });
      }
      const line = narrate(s.events, names, picker);
      if (line) {
        setHost(line.text);
        speak(line.text);
        for (const c of line.cues) play(c);
      }
    });
    return () => {
      off();
      g.dispose();
      stopSpeaking();
    };
  }, [seed, setup, picker]);

  // Présentation des candidats par l'animateur, puis lancement.
  useEffect(() => {
    if (!game || !intro) return;
    const cands = game.fullState.candidates;
    const champion = cands.find((c) => c.isChampion);
    const others = cands.filter((c) => !c.isChampion).map((c) => c.name);
    const lines = [
      picker.pick('bienvenue'),
      champion ? picker.pick('presentationChampion', { nom: champion.name }) : 'Ce soir, pas de champion en titre : la couronne est à prendre !',
      picker.pick('presentation', { noms: others.join(', ').replace(/, ([^,]*)$/, ' et $1') }),
    ];
    const timers: ReturnType<typeof setTimeout>[] = [];
    play('generique');
    lines.forEach((l, i) =>
      timers.push(
        setTimeout(() => {
          setHost(l);
          speak(l);
          if (i > 0) play('presentation');
        }, i * 3_200),
      ),
    );
    timers.push(setTimeout(() => setIntro(false), lines.length * 3_200));
    return () => timers.forEach(clearTimeout);
  }, [game, intro, picker]);

  useEffect(() => {
    if (game && !intro && game.fullState.phase === 'lobby') game.start();
  }, [game, intro]);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, []);

  const view = snap?.view;

  // Inscription du vainqueur au palmarès.
  useEffect(() => {
    if (!view || view.phase !== 'finished' || recorded.current || !game) return;
    recorded.current = true;
    const w = view.candidates.find((c) => c.id === view.winnerId);
    if (!w) return;
    const rec = recordChampion({
      name: w.name,
      avatar: w.avatar,
      isHuman: w.id === game.humanId,
      date: new Date().toISOString(),
      mode: 'solo',
      level: setup.level,
      correctAnswers: w.correctAnswers,
      wrongAnswers: w.wrongAnswers,
    });
    setWins(rec.wins);
  }, [view, game, setup.level]);

  if (!game || !view) return null;

  const humanId = game.humanId;
  const t = view.turn;
  const nameOf = (id: string) => view.candidates.find((c) => c.id === id)?.name ?? '';
  const opensAt = t?.opensAt ?? 0;
  const isOpen = !!t && now >= opensAt;
  const showReveal = !!reveal && !!t && !isOpen && view.phase !== 'finished';
  const myTurn = !!t && t.playerId === humanId && isOpen && !view.paused;
  const activeId = t?.playerId;

  const fatalLive = (id: string) => {
    const base = view.fatalClocks[id] ?? 0;
    if (view.paused || !t || t.type !== 'fatal' || t.playerId !== id) return base;
    const from = Math.max(snapAt, t.clockStartedAt ?? snapAt);
    return Math.max(0, base - Math.max(0, now - from));
  };

  let center: React.ReactNode;
  if (intro) {
    center = (
      <div className="flex flex-col items-center gap-6 py-6 text-center">
        <p className="font-display text-3xl font-bold tracking-widest text-or-gradient sm:text-5xl">CE SOIR SUR LE PLATEAU</p>
        <p className="text-white/70">Adversaires de niveau {LEVEL_LABEL[setup.level]}</p>
        <GhostButton onClick={() => setIntro(false)}>Passer la présentation</GhostButton>
      </div>
    );
  } else if (view.phase === 'finished') {
    const w = view.candidates.find((c) => c.id === view.winnerId)!;
    center = <Coronation winner={w} isYou={w.id === humanId} wins={wins} onReplay={onReplay} onHome={onHome} />;
  } else if (showReveal && reveal) {
    center = (
      <div className="space-y-4">
        <QuestionText text={reveal.text} sub={`Réponse de ${nameOf(reveal.playerId)}`} />
        {reveal.kind === 'coup_par_coup' ? (
          <CoupParCoupBoard
            options={reveal.options}
            picked={reveal.picked ?? []}
            canAnswer={false}
            onAnswer={() => {}}
            intruderIndex={reveal.intruderIndex}
            justPicked={reveal.outcome === 'correct' ? reveal.chosenIndex : null}
          />
        ) : (
          <ChoiceBoard options={reveal.options} canAnswer={false} onAnswer={() => {}} correctIndex={reveal.correctIndex} chosenIndex={reveal.chosenIndex} />
        )}
        {(reveal.correctIndex !== undefined || reveal.intruderIndex !== undefined) && (
          <p className="animate-fade-in text-center text-sm text-or-300">
            📖 {reveal.reference}
            {reveal.explanation ? <span className="text-white/70"> · {reveal.explanation}</span> : null}
          </p>
        )}
      </div>
    );
  } else if (t?.type === 'opponent_choice') {
    center =
      t.playerId === humanId ? (
        <OpponentPicker candidates={view.candidates} redId={humanId} onPick={(id) => game.chooseOpponent(id)} />
      ) : (
        <div className="animate-pop py-8 text-center">
          <p className="font-display text-3xl font-bold text-rouge drop-shadow-[0_0_18px_rgba(239,68,68,0.6)]">{nameOf(t.playerId).toUpperCase()} EST AU ROUGE</p>
          <p className="mt-3 text-lg text-white/80">Il choisit son adversaire…</p>
        </div>
      );
  } else if (t && t.options && t.text) {
    const sub =
      view.phase === 'duel'
        ? `Duel ${view.duel?.number ?? ''} · seul ${nameOf(t.playerId)} répond`
        : view.phase === 'coup_fatal'
          ? `Coup Fatal · ${nameOf(t.playerId)}`
          : `Question pour ${nameOf(t.playerId)}`;
    center = (
      <div className="space-y-4">
        <QuestionText text={isOpen ? t.text : '…'} sub={isOpen ? sub : `Préparation · ${nameOf(t.playerId)}`} />
        {isOpen ? (
          t.type === 'coup_par_coup' ? (
            <CoupParCoupBoard options={t.options} picked={t.picked ?? []} canAnswer={myTurn} onAnswer={(i) => game.answer(i)} />
          ) : (
            <ChoiceBoard options={t.options} canAnswer={myTurn} onAnswer={(i) => game.answer(i)} />
          )
        ) : (
          <p className="py-6 text-center font-display text-5xl font-bold text-or-300 animate-pulse">{Math.max(1, Math.ceil((opensAt - now) / 1000))}</p>
        )}
        {isOpen && t.playerId !== humanId && <p className="text-center text-sm text-white/60 animate-pulse">{nameOf(t.playerId)} réfléchit…</p>}
        {myTurn && t.type === 'fatal' && (
          <div className="text-center">
            <GhostButton onClick={() => game.pass()}>Passer la question</GhostButton>
          </div>
        )}
      </div>
    );
  }

  const timer =
    !intro && t && view.phase !== 'finished' && t.type !== 'fatal' && t.deadline ? (
      <RingTimer
        remainingMs={view.paused ? t.deadline - (snapAt > opensAt ? snapAt : opensAt) : isOpen ? t.deadline - now : t.deadline - opensAt}
        totalMs={t.deadline - opensAt}
        running={isOpen && !view.paused}
        alertKey={t.playerId === humanId ? view.turnNo : undefined}
        label={t.type === 'opponent_choice' ? 'Choix' : 'Temps'}
      />
    ) : null;

  const finalists = view.phase === 'coup_fatal' ? view.candidates.filter((c) => !c.eliminated) : [];

  return (
    <div className="relative mx-auto flex min-h-screen max-w-6xl flex-col px-3 pb-6 pt-3 sm:px-5">
      <div className="plateau-lights" />
      <header className="relative z-10 flex items-center justify-between gap-3">
        <span className="hidden font-display text-sm font-bold tracking-[0.2em] text-or-gradient sm:inline sm:text-base">LE MAÎTRE DE LA PAROLE</span>
        <span className="whitespace-nowrap rounded-full border border-or-400/40 bg-nuit-800/80 px-4 py-1 text-xs font-bold uppercase tracking-widest text-or-300 sm:text-sm">
          {intro ? 'Présentation' : PHASE_LABEL[view.phase]}
        </span>
        <div className="flex gap-2">
          <SoundToggle />
          {!intro && view.phase !== 'finished' && (
            <button
              type="button"
              onClick={() => (view.paused ? game.resume() : game.pause())}
              className="rounded-full border border-white/15 px-3 py-2 text-sm hover:border-or-400"
              aria-label={view.paused ? 'Reprendre' : 'Pause'}
            >
              {view.paused ? '▶' : '⏸'}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (view.phase === 'finished' || window.confirm('Quitter l’émission en cours ?')) onHome();
            }}
            className="rounded-full border border-white/15 px-3 py-2 text-sm hover:border-rouge"
            aria-label="Quitter"
          >
            ✕
          </button>
        </div>
      </header>

      <div className="relative z-10 mt-3">
        <HostBubble text={host} compact />
      </div>

      <main className="relative z-10 mt-4 grid flex-1 gap-4 lg:grid-cols-[1fr_auto]">
        <section className="relative rounded-[2rem] border border-or-400/20 bg-nuit-900/60 p-4 shadow-[0_0_60px_rgba(30,47,107,0.6)] sm:p-6">
          {finalists.length === 2 && (
            <div className="mb-5 flex items-center justify-center gap-6 sm:gap-12">
              {finalists.map((f) => (
                <div key={f.id} className={`flex flex-col items-center transition ${activeId === f.id ? 'scale-110' : 'opacity-60'}`}>
                  <RingTimer
                    remainingMs={fatalLive(f.id)}
                    totalMs={60_000}
                    size={activeId === f.id ? 130 : 100}
                    running={activeId === f.id && isOpen && !view.paused}
                    alertKey={f.id === humanId && activeId === f.id ? `fatal-${f.id}` : undefined}
                  />
                  <p className="mt-1 font-semibold">
                    {f.avatar} {f.name}
                  </p>
                  {activeId === f.id && <p className="text-xs uppercase tracking-widest text-or-300">a la main</p>}
                </div>
              ))}
            </div>
          )}
          {center}
          {flash && now < flash.until && (
            <div className="pointer-events-none absolute inset-x-0 top-1/3 flex justify-center">
              <span className="animate-pop rounded-2xl bg-rouge/90 px-6 py-3 font-display text-2xl font-bold">{flash.text}</span>
            </div>
          )}
          {view.paused && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 rounded-[2rem] bg-nuit-950/85 backdrop-blur">
              <p className="font-display text-3xl font-bold text-or-300">PAUSE</p>
              <GoldButton onClick={() => game.resume()}>Reprendre</GoldButton>
            </div>
          )}
        </section>
        {timer && <aside className="flex items-start justify-center lg:pt-6">{timer}</aside>}
      </main>

      <footer className="relative z-10 mt-5 grid grid-cols-4 gap-2 sm:gap-4">
        {view.candidates.map((c) => (
          <Podium key={c.id} c={c} active={!intro && activeId === c.id && view.phase !== 'finished'} isYou={c.id === humanId} compact />
        ))}
      </footer>
    </div>
  );
}
