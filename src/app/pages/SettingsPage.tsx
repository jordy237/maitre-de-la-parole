import { play, type Cue } from '../audio/sound';
import { speak } from '../../host/voice';
import { updateSettings, useSettings } from '../settings';
import { AVATARS, Page } from '../components/ui';

const CUES: [Cue, string][] = [
  ['generique', 'Générique'],
  ['presentation', 'Présentation'],
  ['bonne', 'Bonne réponse'],
  ['mauvaise', 'Mauvaise réponse'],
  ['rouge', 'Passage au rouge'],
  ['duel', 'Duel'],
  ['elimination', 'Élimination'],
  ['finale', 'Finale'],
  ['couronnement', 'Couronnement'],
];

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-2">
      <span>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        onClick={() => onChange(!on)}
        className={`relative h-7 w-12 rounded-full transition ${on ? 'bg-or-400' : 'bg-white/20'}`}
      >
        <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition ${on ? 'left-6' : 'left-1'}`} />
      </button>
    </label>
  );
}

export function SettingsPage() {
  const s = useSettings();
  return (
    <Page title="Profil et paramètres">
      <div className="grid gap-5 md:grid-cols-2">
        <section className="gold-border rounded-2xl p-5">
          <h3 className="mb-3 font-display text-lg font-bold text-or-300">Profil</h3>
          <label className="mb-1 block text-sm text-white/70" htmlFor="pseudo">
            Pseudonyme
          </label>
          <input
            id="pseudo"
            maxLength={20}
            value={s.playerName}
            onChange={(e) => updateSettings({ playerName: e.target.value })}
            className="mb-4 w-full rounded-xl border border-white/15 bg-nuit-900 px-3 py-2"
            placeholder="Ton prénom ou pseudonyme"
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
          <p className="mt-4 text-xs text-white/50">La connexion avec un compte arrivera avec le mode multijoueur. Ton profil est enregistré sur cet appareil.</p>
        </section>

        <section className="gold-border rounded-2xl p-5">
          <h3 className="mb-3 font-display text-lg font-bold text-or-300">Son et voix</h3>
          <Toggle label="Effets sonores" on={s.sound} onChange={(v) => updateSettings({ sound: v })} />
          <label className="flex items-center justify-between gap-4 py-2">
            <span>Volume</span>
            <input type="range" min={0} max={1} step={0.05} value={s.volume} onChange={(e) => updateSettings({ volume: Number(e.target.value) })} />
          </label>
          <Toggle label="Voix de l’animateur (synthèse vocale)" on={s.voice} onChange={(v) => updateSettings({ voice: v })} />
          <button type="button" className="mb-3 text-sm text-or-300 underline" onClick={() => speak('Bienvenue dans Le Maître de la Parole !')}>
            Tester la voix
          </button>
          <p className="mb-2 text-sm text-white/70">Écouter les effets :</p>
          <div className="flex flex-wrap gap-2">
            {CUES.map(([c, label]) => (
              <button key={c} type="button" onClick={() => play(c)} className="rounded-full border border-white/15 px-3 py-1 text-sm hover:border-or-400">
                {label}
              </button>
            ))}
          </div>
        </section>
      </div>
    </Page>
  );
}
