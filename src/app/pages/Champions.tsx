import { Link } from 'react-router-dom';
import { leaderboard, loadChampions } from '../../game/history';
import { Page } from '../components/ui';

const LEVELS: Record<string, string> = { debutant: 'Débutant', intermediaire: 'Intermédiaire', expert: 'Expert' };

function Empty() {
  return (
    <div className="rounded-2xl border border-white/10 bg-nuit-800/50 p-8 text-center text-white/70">
      Aucun champion pour l’instant.{' '}
      <Link to="/solo" className="text-or-300 underline">
        Joue une émission
      </Link>{' '}
      pour inscrire le premier nom !
    </div>
  );
}

export function Leaderboard() {
  const rows = leaderboard();
  return (
    <Page title="Classement général">
      <p className="mb-4 text-sm text-white/60">Classement des Maîtres de la Parole sur cet appareil. Le classement en ligne arrivera avec le mode multijoueur.</p>
      {rows.length === 0 ? (
        <Empty />
      ) : (
        <ol className="space-y-2">
          {rows.map((r, i) => (
            <li key={`${r.isHuman}-${r.name}`} className={`flex items-center gap-4 rounded-2xl px-4 py-3 ${i === 0 ? 'gold-border' : 'border border-white/10 bg-nuit-800/50'}`}>
              <span className="w-8 text-center font-display text-2xl font-bold text-or-300">{i + 1}</span>
              <span className="text-3xl">{r.avatar}</span>
              <div className="flex-1">
                <p className="font-semibold">
                  {r.name} {!r.isHuman && <span className="text-xs text-white/50">(candidat virtuel)</span>}
                </p>
                <p className="text-xs text-white/60">{r.correctAnswers} bonnes réponses cumulées</p>
              </div>
              <span className="font-display text-xl font-bold text-or-300">
                {r.wins} 👑
              </span>
            </li>
          ))}
        </ol>
      )}
    </Page>
  );
}

export function ChampionsHistory() {
  const list = loadChampions();
  return (
    <Page title="Historique des champions">
      {list.length === 0 ? (
        <Empty />
      ) : (
        <ul className="space-y-2">
          {list.map((c) => (
            <li key={c.id} className="flex items-center gap-4 rounded-2xl border border-white/10 bg-nuit-800/50 px-4 py-3">
              <span className="text-3xl">{c.avatar}</span>
              <div className="flex-1">
                <p className="font-semibold">
                  {c.name} {!c.isHuman && <span className="text-xs text-white/50">(candidat virtuel)</span>}
                </p>
                <p className="text-xs text-white/60">
                  {new Date(c.date).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })} · {c.mode === 'solo' ? 'Solo' : 'Multijoueur'}
                  {c.level ? ` · adversaires ${LEVELS[c.level] ?? c.level}` : ''}
                </p>
              </div>
              <div className="text-right text-sm">
                <p className="text-or-300">{c.wins}ᵉ victoire</p>
                <p className="text-white/60">{c.correctAnswers} bonnes · {c.wrongAnswers} erreurs</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Page>
  );
}
