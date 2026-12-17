import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { Home } from './pages/Home';
import { Rules } from './pages/Rules';
import { ChampionsHistory, Leaderboard } from './pages/Champions';
import { QuestionBank } from './pages/QuestionBank';
import { SettingsPage } from './pages/SettingsPage';
import { SoloPage } from './solo/SoloPage';
import { Page } from './components/ui';

function NotFound() {
  return (
    <Page title="Page introuvable">
      <p className="text-white/70">
        Cette page n’existe pas.{' '}
        <Link to="/" className="text-or-300 underline">
          Retour à l’accueil
        </Link>
      </p>
    </Page>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/solo" element={<SoloPage />} />
        <Route path="/regles" element={<Rules />} />
        <Route path="/classement" element={<Leaderboard />} />
        <Route path="/champions" element={<ChampionsHistory />} />
        <Route path="/questions" element={<QuestionBank />} />
        <Route path="/parametres" element={<SettingsPage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}
