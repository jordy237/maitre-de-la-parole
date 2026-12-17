import { createRng, type GameEvent, type Phase, type Rng } from '../engine';
import type { Cue } from '../app/audio/sound';

/**
 * Bibliothèque de dialogues de l'animateur.
 * Ton : respectueux, enthousiaste, adapté à un cadre chrétien.
 * L'animateur ne cite jamais de verset ni d'explication théologique de lui-même :
 * les références affichées viennent uniquement de la banque de questions.
 */
const LINES = {
  bienvenue: [
    'Bonsoir à tous et bienvenue dans Le Maître de la Parole ! Une question, une réponse, un champion !',
    'Bienvenue sur le plateau du Maître de la Parole ! Que la meilleure connaissance de la Parole l’emporte !',
    'Bonsoir et bienvenue ! Ce soir, quatre candidats, un seul futur Maître de la Parole !',
  ],
  presentationChampion: [
    'Notre Maître de la Parole en titre, {nom}, revient défendre son titre !',
    'Applaudissons {nom}, notre champion en titre !',
  ],
  presentation: [
    'Face à lui, nos challengers : {noms}.',
    'Ils viennent pour la couronne : {noms} !',
    'Accueillons nos candidats : {noms} !',
  ],
  coupEnvoi: [
    'Place au Coup d’envoi ! Tout le monde est au vert. Deux erreurs, et c’est le rouge !',
    'C’est parti pour le Coup d’envoi ! Une erreur, l’orange. Deux erreurs, le rouge.',
  ],
  question: ['{nom}, à vous !', 'Question pour {nom}.', '{nom}, voici votre question.', 'On écoute {nom} !', 'À {nom} de jouer.'],
  bonne: ['Bonne réponse !', 'Exactement, bravo {nom} !', 'C’est juste !', 'Parfait, {nom} !', 'Très bien répondu !', 'Bravo, c’est la bonne réponse !'],
  mauvaise: ['Hélas, ce n’est pas la bonne réponse.', 'Non, dommage {nom}.', 'Ce n’est pas ça…', 'Malheureusement non.'],
  tempsEcoule: ['Le temps est écoulé !', 'Trop tard, le temps est fini !', 'Le chronomètre a parlé : temps écoulé !'],
  orange: ['{nom} passe à l’orange.', 'Attention, {nom} est à l’orange !', 'Première erreur pour {nom} : orange !'],
  rouge: ['{nom} est au rouge ! Il faut désigner un adversaire.', 'Rouge pour {nom} ! Le moment de choisir un adversaire.', '{nom} passe au rouge : place au duel !'],
  choix: ['{cible} est désigné par {nom} !', '{nom} choisit d’affronter {cible} !', 'Le choix est fait : ce sera {cible} !'],
  choixAuto: ['Le temps de choisir est écoulé : {cible} est désigné.'],
  duel: [
    'Duel ! {cible}, une seule question. Bonne réponse, vous restez ; erreur, vous partez.',
    'Silence sur le plateau… {cible} répond seul à cette question de duel.',
  ],
  eliminationRouge: ['{cible} a répondu juste : {nom} quitte le plateau. Merci pour ce beau parcours !'],
  eliminationCible: ['{cible} ne trouve pas : le candidat au rouge est sauvé ! Merci {cible} pour ce beau parcours.'],
  remiseAuVert: ['Tous les candidats restants repartent au vert !', 'Compteurs remis à zéro : tout le monde est au vert !'],
  coupParCoup: [
    'Place au Coup par Coup ! Sept propositions, six bonnes et une seule intruse. Ne tombez pas dessus !',
    'Voici le Coup par Coup ! Une intruse se cache parmi sept propositions.',
  ],
  intruse: ['Aïe ! {nom} a trouvé l’intruse !', 'C’était l’intruse ! Dommage, {nom}.'],
  coupFatal: [
    'Voici le Coup Fatal ! Soixante secondes chacun. Bonne réponse, la main passe. Le premier à zéro a perdu !',
    'La grande finale : le Coup Fatal ! Que le meilleur gagne !',
  ],
  main: ['La main passe à {nom} !', 'À {nom} maintenant !', '{nom}, votre chrono repart !'],
  passe: ['{nom} passe. Le chrono continue !'],
  vainqueur: ['{nom} est le nouveau Maître de la Parole !', 'Gloire à Dieu pour ce beau parcours : {nom} devient Maître de la Parole !'],
  pause: ['Petite pause technique, on revient tout de suite.'],
  reprise: ['Et nous reprenons !'],
  annulation: ['Cette question est annulée par la régie. Une nouvelle question arrive.'],
} as const;

export type LineKey = keyof typeof LINES;

export interface HostLine {
  text: string;
  cues: Cue[];
}

export class LinePicker {
  private readonly last = new Map<string, number>();
  private readonly rng: Rng;
  constructor(seed = Date.now()) {
    this.rng = createRng(seed);
  }
  pick(key: LineKey, vars: Record<string, string> = {}): string {
    const list = LINES[key] as readonly string[];
    let i = this.rng.int(list.length);
    if (list.length > 1 && i === this.last.get(key)) i = (i + 1) % list.length;
    this.last.set(key, i);
    return list[i].replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? '');
  }
}

/** Compose la réplique de l'animateur pour un lot d'événements du moteur. */
export function narrate(events: GameEvent[], nameOf: (id: string) => string, picker: LinePicker): HostLine | null {
  const parts: string[] = [];
  const cues: Cue[] = [];
  const say = (key: LineKey, vars: Record<string, string> = {}) => parts.push(picker.pick(key, vars));

  for (const e of events) {
    switch (e.type) {
      case 'answer_correct':
        say('bonne', { nom: nameOf(e.playerId) });
        cues.push('bonne');
        break;
      case 'answer_wrong':
        if (e.correctIndex !== -1) say('mauvaise', { nom: nameOf(e.playerId) });
        cues.push('mauvaise');
        break;
      case 'intruder_found':
        say('intruse', { nom: nameOf(e.playerId) });
        break;
      case 'timeout':
        say('tempsEcoule');
        cues.push('mauvaise');
        break;
      case 'passed':
        say('passe', { nom: nameOf(e.playerId) });
        break;
      case 'color_changed':
        if (e.color === 'orange') say('orange', { nom: nameOf(e.playerId) });
        break;
      case 'red_must_choose':
        say('rouge', { nom: nameOf(e.playerId) });
        cues.push('rouge');
        break;
      case 'opponent_chosen':
        say(e.automatic ? 'choixAuto' : 'choix', { nom: nameOf(e.redId), cible: nameOf(e.targetId) });
        break;
      case 'duel_started':
        say('duel', { cible: nameOf(e.targetId) });
        cues.push('duel');
        break;
      case 'eliminated':
        cues.push('elimination');
        break;
      case 'colors_reset':
        say('remiseAuVert');
        break;
      case 'phase_changed':
        if (e.phase === 'coup_envoi') say('coupEnvoi');
        if (e.phase === 'coup_par_coup') say('coupParCoup');
        if (e.phase === 'coup_fatal') {
          say('coupFatal');
          cues.push('finale');
        }
        break;
      case 'hand_switched':
        say('main', { nom: nameOf(e.playerId) });
        cues.push('main');
        break;
      case 'winner':
        say('vainqueur', { nom: nameOf(e.playerId) });
        cues.push('couronnement');
        break;
      case 'paused':
        say('pause');
        break;
      case 'resumed':
        say('reprise');
        break;
      case 'question_cancelled':
        say('annulation');
        break;
      default:
        break;
    }
  }

  // Élimination en duel : phrase dédiée selon le perdant.
  const elim = events.find((e) => e.type === 'eliminated');
  const answered = events.find((e) => e.type === 'answer_correct' || e.type === 'answer_wrong' || e.type === 'timeout');
  if (elim?.type === 'eliminated' && answered && 'playerId' in answered && !events.some((e) => e.type === 'winner')) {
    const answererId = answered.playerId;
    parts.length = 0;
    if (answererId !== elim.playerId) {
      parts.push(picker.pick('eliminationRouge', { nom: nameOf(elim.playerId), cible: nameOf(answererId) }));
    } else {
      parts.push(picker.pick('eliminationCible', { cible: nameOf(answererId) }));
    }
    for (const e of events) {
      if (e.type === 'colors_reset') parts.push(picker.pick('remiseAuVert'));
      if (e.type === 'phase_changed' && e.phase === 'coup_par_coup') parts.push(picker.pick('coupParCoup'));
      if (e.type === 'phase_changed' && e.phase === 'coup_fatal') parts.push(picker.pick('coupFatal'));
    }
  }

  if (parts.length === 0) {
    const q = events.find((e) => e.type === 'question_asked');
    if (q && q.type === 'question_asked') say('question', { nom: nameOf(q.playerId) });
  }
  if (parts.length === 0) return null;
  return { text: parts.join(' '), cues: [...new Set(cues)] };
}

export const PHASE_LABEL: Record<Phase, string> = {
  lobby: 'Présentation',
  coup_envoi: 'Le Coup d’envoi',
  duel_choice: 'Choix de l’adversaire',
  duel: 'Duel',
  coup_par_coup: 'Le Coup par Coup',
  coup_fatal: 'Le Coup Fatal',
  finished: 'Couronnement',
};
