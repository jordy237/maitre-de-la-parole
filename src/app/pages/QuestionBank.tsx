import { useMemo, useState } from 'react';
import { CATEGORIES } from '../../data/categories';
import { INITIAL_BANK, type BankQuestion } from '../../data/questions';
import { LEVEL_NAMES, Page } from '../components/ui';

const TYPES = { qcm: 'QCM / Duel / Finale (4 propositions)', coup_par_coup: 'Coup par Coup (7 propositions)' } as const;

function Preview({ q }: { q: BankQuestion }) {
  const [show, setShow] = useState(false);
  const options = q.type === 'qcm' ? [q.correct, ...q.wrong] : [...q.correct, q.intruder];
  const isGood = (o: string) => (q.type === 'qcm' ? o === q.correct : o !== q.intruder);
  return (
    <li className="rounded-2xl border border-white/10 bg-nuit-800/50 p-4">
      <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded-full bg-white/10 px-2 py-0.5 font-mono">{q.id}</span>
        <span className="rounded-full bg-nuit-600 px-2 py-0.5">{q.category}</span>
        <span className="rounded-full bg-or-500/20 px-2 py-0.5 text-or-300">{LEVEL_NAMES[q.difficulty]}</span>
        <span className="rounded-full bg-white/5 px-2 py-0.5 text-white/60">{q.type === 'qcm' ? '4 propositions' : 'Coup par Coup'}</span>
      </div>
      <p className="font-semibold">{q.text}</p>
      <div className={`mt-3 grid gap-2 ${q.type === 'qcm' ? 'sm:grid-cols-2' : 'sm:grid-cols-4'}`}>
        {options.map((o) => (
          <span
            key={o}
            className={`rounded-lg border px-3 py-1.5 text-sm ${show ? (isGood(o) ? (q.type === 'qcm' ? 'border-vert bg-vert/15' : 'border-white/15') : 'border-rouge bg-rouge/15') : 'border-white/15'}`}
          >
            {o}
          </span>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="text-or-300">📖 {q.reference}</span>
        <button type="button" onClick={() => setShow((s) => !s)} className="text-white/70 underline hover:text-or-300">
          {show ? 'Masquer la réponse' : q.type === 'qcm' ? 'Voir la bonne réponse' : 'Voir l’intruse'}
        </button>
      </div>
      {show && q.explanation && <p className="mt-2 text-sm text-white/70">{q.explanation}</p>}
    </li>
  );
}

export function QuestionBank() {
  const [cat, setCat] = useState('');
  const [diff, setDiff] = useState('');
  const [type, setType] = useState('');
  const [search, setSearch] = useState('');

  const list = useMemo(
    () =>
      INITIAL_BANK.filter(
        (q) =>
          (!cat || q.category === cat) &&
          (!diff || q.difficulty === diff) &&
          (!type || q.type === type) &&
          (!search || `${q.text} ${q.reference}`.toLowerCase().includes(search.toLowerCase())),
      ),
    [cat, diff, type, search],
  );

  const select = 'rounded-xl border border-white/15 bg-nuit-800 px-3 py-2 text-sm';
  return (
    <Page title="Banque de questions">
      <p className="mb-4 text-sm text-white/60">
        {INITIAL_BANK.length} questions, chacune avec sa référence biblique (Louis Segond 1910). L’ajout, la modification et l’import CSV
        arrivent avec l’administration en ligne.
      </p>
      <div className="mb-5 flex flex-wrap gap-2">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher…" className={`${select} min-w-48 flex-1`} />
        <select value={cat} onChange={(e) => setCat(e.target.value)} className={select} aria-label="Catégorie">
          <option value="">Toutes les catégories</option>
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select value={diff} onChange={(e) => setDiff(e.target.value)} className={select} aria-label="Difficulté">
          <option value="">Toutes difficultés</option>
          {Object.entries(LEVEL_NAMES).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <select value={type} onChange={(e) => setType(e.target.value)} className={select} aria-label="Type">
          <option value="">Tous les types</option>
          {Object.entries(TYPES).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </div>
      <p className="mb-3 text-sm text-or-300">{list.length} question{list.length > 1 ? 's' : ''}</p>
      <ul className="space-y-3">
        {list.map((q) => (
          <Preview key={q.id} q={q} />
        ))}
      </ul>
    </Page>
  );
}
