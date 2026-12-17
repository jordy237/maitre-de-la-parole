import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { currentSoloChampion } from '../../game/history';
import { LEVEL_LABEL, type BotLevel } from '../../solo/bots';
import { updateSettings, useSettings } from '../settings';
import { AVATARS, GoldButton, Page } from '../components/ui';
import { SoloStudio, type SoloSetupResult } from './SoloStudio';

const LEVEL_HINT: Record<BotLevel, string> = {
  debutant: 'Des candidats sympathiques qui se trompent souvent.',
  intermediaire: 'Des candidats solides : il faudra être régulier.',
  expert: 'Des connaisseurs redoutables, rapides et stratèges.',
};

export function SoloPage() {
  const nav = useNavigate();
  const s = useSettings();
  const [level, setLevel] = useState<BotLevel>('intermediaire');
  const [running, setRunning] = useState<SoloSetupResult | null>(null);
  const [round, setRound] = useState(0);
  const champion = currentSoloChampion();
  const name = s.playerName.trim();
  const canDefend = !!champion && champion.isHuman && champion.name === name;

  if (running) {
    return (
      <SoloStudio
        key={round}
        setup={running}
        onHome={() => nav('/')}
        onReplay={() => {
          const c = currentSoloChampion();
          setRunning({ ...running, isChampion: !!c && c.isHuman && c.name === running.name });
          setRound((r) => r + 1);
        }}
      />
    );
  }

  return (
    <Page title="Mode solo">
      <form
        className="grid gap-5 md:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name) return;
          // En développement, ?finale=1 lance directement un Coup Fatal contre un seul adversaire (vérification visuelle).
          const finale = import.meta.env.DEV && new URLSearchParams(window.location.search).has('finale');
          setRunning({ name, avatar: s.playerAvatar, level, isChampion: canDefend, botCount: finale ? 1 : 3 });
        }}
      >
        <section className="gold-border rounded-2xl p-5">
          <h3 className="mb-3 font-display text-lg font-bold text-or-300">Ton candidat</h3>
          <label htmlFor="solo-name" className="mb-1 block text-sm text-white/70">
            Pseudonyme
          </label>
          <input
            id="solo-name"
            required
            maxLength={20}
            value={s.playerName}
            onChange={(e) => updateSettings({ playerName: e.target.value })}
            className="mb-4 w-full rounded-xl border border-white/15 bg-nuit-900 px-3 py-3 text-lg"
            placeholder="Ton prénom"
            autoFocus
          />
          <p className="mb-2 text-sm text-white/70">Avatar</p>
          <div className="grid grid-cols-8 gap-2">
            {AVATARS.map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => updateSettings({ playerAvatar: a })}
                className={`rounded-xl p-1 text-2xl ${s.playerAvatar === a ? 'bg-or-400/30 ring-2 ring-or-400' : 'hover:bg-white/10'}`}
                aria-label={`Avatar ${a}`}
              >
                {a}
              </button>
            ))}
          </div>
          {canDefend && <p className="mt-4 rounded-xl bg-or-400/15 p-3 text-sm text-or-200">👑 Tu es le Maître de la Parole en titre : tu reviens défendre ton titre !</p>}
        </section>

        <section className="gold-border rounded-2xl p-5">
          <h3 className="mb-3 font-display text-lg font-bold text-or-300">Tes adversaires</h3>
          <div className="space-y-2">
            {(Object.keys(LEVEL_LABEL) as BotLevel[]).map((l) => (
              <label key={l} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${level === l ? 'border-or-400 bg-or-400/10' : 'border-white/10 hover:border-white/30'}`}>
                <input type="radio" name="level" value={l} checked={level === l} onChange={() => setLevel(l)} className="mt-1 accent-[#f6c945]" />
                <span>
                  <span className="font-semibold">{LEVEL_LABEL[l]}</span>
                  <span className="block text-sm text-white/60">{LEVEL_HINT[l]}</span>
                </span>
              </label>
            ))}
          </div>
          <p className="mt-4 text-xs text-white/50">
            Les candidats virtuels suivent des probabilités de réussite fixées par niveau : aucun tirage du gagnant, tu peux réellement gagner ou perdre.
          </p>
        </section>

        <div className="md:col-span-2 flex justify-center">
          <GoldButton type="submit" disabled={!name} className="px-10 py-4 text-lg">
            Lancer l’émission
          </GoldButton>
        </div>
      </form>
    </Page>
  );
}
