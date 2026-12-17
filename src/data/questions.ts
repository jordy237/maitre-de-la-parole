/**
 * Banque initiale. Références d'après la Bible Louis Segond 1910.
 * Règle : aucune question sans référence. Toute nouvelle question doit être relue
 * par un responsable avant d'être activée.
 */
import type { Category } from './categories';
import type { Difficulty } from '../engine';

export interface BankChoice {
  id: string;
  type: 'qcm';
  category: Category;
  difficulty: Difficulty;
  text: string;
  correct: string;
  wrong: [string, string, string];
  reference: string;
  explanation?: string;
  active: boolean;
}

export interface BankCoupParCoup {
  id: string;
  type: 'coup_par_coup';
  category: Category;
  difficulty: Difficulty;
  text: string;
  correct: [string, string, string, string, string, string];
  intruder: string;
  reference: string;
  explanation?: string;
  active: boolean;
}

export type BankQuestion = BankChoice | BankCoupParCoup;

type D = Difficulty;
let n = 0;
const q = (category: Category, difficulty: D, text: string, correct: string, wrong: [string, string, string], reference: string, explanation?: string): BankChoice => ({
  id: `q${String(++n).padStart(3, '0')}`,
  type: 'qcm',
  category,
  difficulty,
  text,
  correct,
  wrong,
  reference,
  explanation,
  active: true,
});
let m = 0;
const cpc = (category: Category, difficulty: D, text: string, correct: BankCoupParCoup['correct'], intruder: string, reference: string, explanation?: string): BankCoupParCoup => ({
  id: `c${String(++m).padStart(3, '0')}`,
  type: 'coup_par_coup',
  category,
  difficulty,
  text,
  correct,
  intruder,
  reference,
  explanation,
  active: true,
});

const F: D = 'facile';
const I: D = 'intermediaire';
const E: D = 'expert';

export const INITIAL_BANK: BankQuestion[] = [
  // Ancien Testament
  q('Ancien Testament', F, 'Qui a construit l’arche ?', 'Noé', ['Abraham', 'Moïse', 'Jacob'], 'Genèse 6.13-14'),
  q('Ancien Testament', F, 'Après combien de jours de création Dieu se reposa-t-il ?', 'Six', ['Sept', 'Cinq', 'Quatre'], 'Genèse 1.31 – 2.2', 'Dieu acheva son œuvre et se reposa le septième jour.'),
  q('Personnages bibliques', F, 'Quel est le premier fils d’Adam et Ève ?', 'Caïn', ['Abel', 'Seth', 'Hénoc'], 'Genèse 4.1'),
  q('Personnages bibliques', F, 'Comment s’appelle la femme d’Abraham ?', 'Sara', ['Rebecca', 'Rachel', 'Léa'], 'Genèse 17.15'),
  q('Personnages bibliques', F, 'Quel fils Abraham eut-il de Sara ?', 'Isaac', ['Ismaël', 'Jacob', 'Ésaü'], 'Genèse 21.1-3'),
  q('Personnages bibliques', I, 'Qui vendit son droit d’aînesse pour un plat de lentilles ?', 'Ésaü', ['Jacob', 'Ruben', 'Ismaël'], 'Genèse 25.29-34'),
  q('Ancien Testament', F, 'Combien de fils Jacob eut-il ?', 'Douze', ['Dix', 'Sept', 'Treize'], 'Genèse 35.22'),
  q('Personnages bibliques', F, 'Quel fils de Jacob fut vendu par ses frères ?', 'Joseph', ['Benjamin', 'Juda', 'Lévi'], 'Genèse 37.28'),
  q('Ancien Testament', F, 'Dans quel pays Joseph fut-il établi sur tout le pays par Pharaon ?', 'L’Égypte', ['Babylone', 'L’Assyrie', 'Canaan'], 'Genèse 41.41'),
  q('Personnages bibliques', I, 'Quel patriarche reçut le nom d’Israël après avoir lutté avec Dieu ?', 'Jacob', ['Isaac', 'Abraham', 'Joseph'], 'Genèse 32.24-28'),
  q('Ancien Testament', F, 'Qui reçut les tables de la loi sur le mont Sinaï ?', 'Moïse', ['Aaron', 'Josué', 'Élie'], 'Exode 31.18'),
  q('Personnages bibliques', I, 'Quel frère de Moïse devait parler au peuple à sa place ?', 'Aaron', ['Caleb', 'Josué', 'Hur'], 'Exode 4.14-16'),
  q('Ancien Testament', F, 'Combien de plaies frappèrent l’Égypte ?', 'Dix', ['Sept', 'Douze', 'Cinq'], 'Exode 7 – 12'),
  q('Ancien Testament', F, 'Qui succéda à Moïse pour conduire Israël ?', 'Josué', ['Caleb', 'Aaron', 'Gédéon'], 'Josué 1.1-2'),
  q('Ancien Testament', F, 'Quelle ville vit ses murailles s’écrouler après que le peuple en eut fait le tour ?', 'Jéricho', ['Aï', 'Jérusalem', 'Hébron'], 'Josué 6.20'),
  q('Femmes de la Bible', I, 'Quelle femme de Jéricho cacha les espions israélites ?', 'Rahab', ['Ruth', 'Débora', 'Tamar'], 'Josué 2.1-6'),
  q('Ancien Testament', I, 'Quel juge vainquit les Madianites avec trois cents hommes ?', 'Gédéon', ['Samson', 'Jephthé', 'Barak'], 'Juges 7.7'),
  q('Personnages bibliques', F, 'Qui perdit sa force quand on lui coupa les cheveux ?', 'Samson', ['Absalom', 'Gédéon', 'Saül'], 'Juges 16.19'),
  q('Femmes de la Bible', F, 'Qui dit à Naomi : « ton peuple sera mon peuple, et ton Dieu sera mon Dieu » ?', 'Ruth', ['Orpa', 'Esther', 'Anne'], 'Ruth 1.16'),
  q('Rois et prophètes', F, 'Qui fut le premier roi d’Israël ?', 'Saül', ['David', 'Salomon', 'Samuel'], '1 Samuel 10.1, 24'),
  q('Personnages bibliques', F, 'Quel géant philistin David vainquit-il ?', 'Goliath', ['Og', 'Sisera', 'Agag'], '1 Samuel 17.4, 50'),
  q('Rois et prophètes', I, 'Quel prophète oignit le jeune David ?', 'Samuel', ['Nathan', 'Élie', 'Ésaïe'], '1 Samuel 16.13'),
  q('Rois et prophètes', F, 'Quel roi bâtit le temple de Jérusalem ?', 'Salomon', ['David', 'Saül', 'Josias'], '1 Rois 6.1, 14'),
  q('Rois et prophètes', I, 'Quel roi demanda à Dieu un cœur intelligent pour juger le peuple ?', 'Salomon', ['David', 'Ézéchias', 'Asa'], '1 Rois 3.9-12'),
  q('Rois et prophètes', I, 'Quel prophète fut nourri par des corbeaux près du torrent de Kerith ?', 'Élie', ['Élisée', 'Jonas', 'Amos'], '1 Rois 17.3-6'),
  q('Géographie biblique', I, 'Sur quelle montagne Élie affronta-t-il les prophètes de Baal ?', 'Le Carmel', ['Le Sinaï', 'L’Hermon', 'Le Nebo'], '1 Rois 18.19-20'),
  q('Rois et prophètes', I, 'Qui demanda à Élie une double portion de son esprit ?', 'Élisée', ['Guéhazi', 'Michée', 'Abdias'], '2 Rois 2.9'),
  q('Rois et prophètes', E, 'Quel roi d’Israël épousa Jézabel ?', 'Achab', ['Jéroboam', 'Omri', 'Jéhu'], '1 Rois 16.30-31'),
  q('Rois et prophètes', I, 'Quel prophète reprit David après son péché avec Bath-Schéba ?', 'Nathan', ['Gad', 'Samuel', 'Élie'], '2 Samuel 12.1-7'),
  q('Rois et prophètes', F, 'Quel prophète fut englouti par un grand poisson ?', 'Jonas', ['Jérémie', 'Osée', 'Nahum'], 'Jonas 1 – 2'),
  q('Géographie biblique', F, 'Dans quelle ville Dieu envoya-t-il Jonas ?', 'Ninive', ['Babylone', 'Tyr', 'Damas'], 'Jonas 1.2'),
  q('Rois et prophètes', F, 'Qui fut jeté dans la fosse aux lions ?', 'Daniel', ['Ézéchiel', 'Néhémie', 'Mardochée'], 'Daniel 6'),
  q('Ancien Testament', I, 'Combien d’hommes furent jetés dans la fournaise ardente ?', 'Trois', ['Deux', 'Quatre', 'Sept'], 'Daniel 3.20-23'),
  q('Prière et foi', I, 'Quel prophète priait trois fois par jour, ses fenêtres ouvertes du côté de Jérusalem ?', 'Daniel', ['Esdras', 'Jérémie', 'Ézéchiel'], 'Daniel 6.10'),
  q('Rois et prophètes', I, 'Quel prophète vit une vallée remplie d’ossements desséchés ?', 'Ézéchiel', ['Ésaïe', 'Jérémie', 'Joël'], 'Ézéchiel 37.1-10'),
  q('Rois et prophètes', E, 'Quel prophète annonça la naissance d’un fils qu’on appellerait Emmanuel ?', 'Ésaïe', ['Michée', 'Malachie', 'Zacharie'], 'Ésaïe 7.14'),
  q('Femmes de la Bible', F, 'Quelle reine intercéda auprès du roi Assuérus pour sauver son peuple ?', 'Esther', ['Vasthi', 'Jézabel', 'Michal'], 'Esther 7.3'),
  q('Personnages bibliques', I, 'Qui conduisit la reconstruction des murailles de Jérusalem ?', 'Néhémie', ['Esdras', 'Zorobabel', 'Aggée'], 'Néhémie 2.17-18'),
  q('Connaissance générale de la Bible', F, 'Quel livre commence par « Au commencement, Dieu créa les cieux et la terre » ?', 'La Genèse', ['L’Évangile de Jean', 'Les Psaumes', 'L’Exode'], 'Genèse 1.1'),
  q('Prière et foi', F, 'Quel psaume commence par « L’Éternel est mon berger » ?', 'Le Psaume 23', ['Le Psaume 1', 'Le Psaume 91', 'Le Psaume 119'], 'Psaume 23.1'),
  q('Connaissance générale de la Bible', F, 'Combien de livres compte le Nouveau Testament ?', '27', ['39', '21', '12'], 'Canon du Nouveau Testament (Matthieu à Apocalypse)'),
  q('Connaissance générale de la Bible', I, 'Combien de livres compte l’Ancien Testament dans les Bibles protestantes ?', '39', ['27', '46', '66'], 'Canon protestant (Genèse à Malachie)'),
  q('Connaissance générale de la Bible', F, 'Quel est le dernier livre de la Bible ?', 'L’Apocalypse', ['Malachie', 'Jude', 'Les Actes'], 'Apocalypse 22.21'),
  q('Connaissance générale de la Bible', I, 'Quel est le dernier livre de l’Ancien Testament dans nos Bibles ?', 'Malachie', ['Zacharie', 'Néhémie', 'Daniel'], 'Malachie 4.6'),
  // Vie de Jésus et Évangiles
  q('Vie de Jésus', F, 'Dans quelle ville Jésus est-il né ?', 'Bethléhem', ['Nazareth', 'Jérusalem', 'Capernaüm'], 'Matthieu 2.1 ; Luc 2.4-7'),
  q('Vie de Jésus', F, 'Dans quel fleuve Jésus fut-il baptisé ?', 'Le Jourdain', ['Le Nil', 'L’Euphrate', 'Le Tigre'], 'Matthieu 3.13'),
  q('Vie de Jésus', F, 'Qui baptisa Jésus ?', 'Jean-Baptiste', ['Pierre', 'André', 'Jean l’apôtre'], 'Matthieu 3.13-16'),
  q('Vie de Jésus', F, 'Combien de jours Jésus jeûna-t-il dans le désert ?', 'Quarante', ['Sept', 'Douze', 'Trente'], 'Matthieu 4.2'),
  q('Évangiles', I, 'Selon l’Évangile de Jean, quel fut le premier miracle de Jésus ?', 'L’eau changée en vin', ['La multiplication des pains', 'La guérison d’un aveugle', 'La marche sur l’eau'], 'Jean 2.1-11'),
  q('Géographie biblique', I, 'Dans quel village eurent lieu les noces où Jésus changea l’eau en vin ?', 'Cana', ['Naïn', 'Béthanie', 'Emmaüs'], 'Jean 2.1'),
  q('Évangiles', F, 'Combien d’apôtres Jésus choisit-il ?', 'Douze', ['Sept', 'Soixante-dix', 'Dix'], 'Luc 6.13'),
  q('Évangiles', F, 'Quel disciple livra Jésus ?', 'Judas Iscariot', ['Thomas', 'Pierre', 'Matthieu'], 'Matthieu 26.14-16'),
  q('Évangiles', I, 'Pour combien de pièces d’argent Judas livra-t-il Jésus ?', 'Trente', ['Quarante', 'Vingt', 'Cinquante'], 'Matthieu 26.15'),
  q('Évangiles', F, 'Quel disciple renia Jésus trois fois ?', 'Pierre', ['Jean', 'Jacques', 'André'], 'Luc 22.61-62'),
  q('Vie de Jésus', F, 'Quel ami de Jésus fut ramené à la vie à Béthanie ?', 'Lazare', ['Jaïrus', 'Zachée', 'Bartimée'], 'Jean 11.43-44'),
  q('Vie de Jésus', F, 'Quel chef des publicains monta sur un sycomore pour voir Jésus ?', 'Zachée', ['Matthieu', 'Nicodème', 'Simon'], 'Luc 19.1-4'),
  q('Évangiles', I, 'Quel pharisien vint trouver Jésus de nuit ?', 'Nicodème', ['Gamaliel', 'Caïphe', 'Joseph d’Arimathée'], 'Jean 3.1-2'),
  q('Vie de Jésus', F, 'Quel gouverneur romain livra Jésus pour être crucifié ?', 'Ponce Pilate', ['Hérode', 'Félix', 'Festus'], 'Matthieu 27.24-26'),
  q('Évangiles', F, 'Quel disciple voulut voir les marques des clous avant de croire à la résurrection ?', 'Thomas', ['Philippe', 'Barthélemy', 'Jacques'], 'Jean 20.24-28'),
  q('Vie de Jésus', I, 'À qui Jésus ressuscité apparut-il d’abord selon Marc ?', 'Marie de Magdala', ['Marthe', 'Pierre', 'Salomé'], 'Marc 16.9'),
  q('Vie de Jésus', F, 'Combien de pains Jésus multiplia-t-il pour nourrir cinq mille hommes ?', 'Cinq', ['Sept', 'Douze', 'Deux'], 'Matthieu 14.17-21'),
  q('Prière et foi', F, 'Quelle prière Jésus enseigna-t-il à ses disciples ?', 'Le « Notre Père »', ['Le Magnificat', 'Le Psaume 23', 'Le cantique de Moïse'], 'Matthieu 6.9-13'),
  q('Évangiles', F, 'Dans quelle parabole un père accueille-t-il son fils revenu après avoir dissipé son bien ?', 'L’enfant prodigue', ['Le bon Samaritain', 'Les talents', 'Le semeur'], 'Luc 15.11-32'),
  q('Évangiles', I, 'Dans la parabole, qui prit soin de l’homme blessé sur le chemin de Jéricho ?', 'Un Samaritain', ['Un sacrificateur', 'Un Lévite', 'Un pharisien'], 'Luc 10.30-35'),
  q('Géographie biblique', F, 'Dans quel lieu Jésus pria-t-il avant son arrestation ?', 'Gethsémané', ['Éden', 'Béthanie', 'Emmaüs'], 'Matthieu 26.36'),
  q('Géographie biblique', I, 'Comment s’appelle le lieu de la crucifixion ?', 'Golgotha', ['Gethsémané', 'Le mont Thabor', 'Béthesda'], 'Jean 19.17'),
  q('Prière et foi', I, 'Combien de fois Jésus dit-il à Pierre de pardonner ?', 'Soixante-dix fois sept fois', ['Sept fois', 'Douze fois', 'Trois fois'], 'Matthieu 18.21-22'),
  q('Nouveau Testament', F, 'Compléter : « Car Dieu a tant aimé le monde qu’il a donné… »', 'son Fils unique', ['sa loi', 'ses prophètes', 'son royaume'], 'Jean 3.16'),
  // Actes et Église
  q('Saint-Esprit', F, 'Lors de quelle fête le Saint-Esprit fut-il répandu sur les disciples ?', 'La Pentecôte', ['La Pâque', 'La fête des Tabernacles', 'Le jour des Expiations'], 'Actes 2.1-4'),
  q('Saint-Esprit', I, 'Sous quelle forme apparurent les langues lors de la Pentecôte ?', 'De feu', ['D’eau', 'De lumière', 'De nuée'], 'Actes 2.3'),
  q('Saint-Esprit', F, 'Sous quelle forme l’Esprit de Dieu descendit-il sur Jésus à son baptême ?', 'Une colombe', ['Une flamme', 'Un vent violent', 'Une nuée'], 'Matthieu 3.16'),
  q('Saint-Esprit', I, 'Comment Jésus appelle-t-il le Saint-Esprit en Jean 14.26 ?', 'Le Consolateur', ['Le Messager', 'Le Témoin', 'Le Gardien'], 'Jean 14.26'),
  q('Actes des Apôtres', I, 'Quel autre nom portait l’apôtre Paul ?', 'Saul', ['Silas', 'Simon', 'Sosthène'], 'Actes 13.9'),
  q('Actes des Apôtres', F, 'Sur la route de quelle ville Saul rencontra-t-il Jésus ?', 'Damas', ['Emmaüs', 'Jéricho', 'Gaza'], 'Actes 9.3'),
  q('Actes des Apôtres', I, 'Qui fut lapidé en priant pour ceux qui le lapidaient ?', 'Étienne', ['Jacques', 'Philippe', 'Barnabas'], 'Actes 7.59-60'),
  q('Église', I, 'Dans quelle ville les disciples furent-ils appelés chrétiens pour la première fois ?', 'Antioche', ['Jérusalem', 'Rome', 'Corinthe'], 'Actes 11.26'),
  q('Actes des Apôtres', I, 'Quel couple mentit au sujet du prix de son champ ?', 'Ananias et Saphira', ['Aquilas et Priscille', 'Zacharie et Élisabeth', 'Joseph et Marie'], 'Actes 5.1-10'),
  q('Actes des Apôtres', I, 'Qui baptisa l’eunuque éthiopien ?', 'Philippe', ['Pierre', 'Paul', 'Étienne'], 'Actes 8.35-38'),
  q('Actes des Apôtres', I, 'Qui fut mis à part avec Saul pour l’œuvre missionnaire à Antioche ?', 'Barnabas', ['Timothée', 'Luc', 'Tite'], 'Actes 13.2'),
  q('Actes des Apôtres', I, 'Qui chantait avec Paul dans la prison de Philippes ?', 'Silas', ['Barnabas', 'Timothée', 'Marc'], 'Actes 16.25'),
  q('Femmes de la Bible', E, 'Quelle marchande de pourpre de Thyatire écouta Paul à Philippes ?', 'Lydie', ['Dorcas', 'Priscille', 'Phœbé'], 'Actes 16.14'),
  q('Femmes de la Bible', E, 'Quelle disciple de Joppé Pierre ramena-t-il à la vie ?', 'Tabitha', ['Lydie', 'Rhode', 'Marthe'], 'Actes 9.36-41'),
  q('Géographie biblique', I, 'Sur quelle île Paul aborda-t-il après son naufrage ?', 'Malte', ['Chypre', 'La Crète', 'Patmos'], 'Actes 28.1'),
  q('Géographie biblique', I, 'Sur quelle île Jean se trouvait-il quand il reçut l’Apocalypse ?', 'Patmos', ['Chypre', 'La Crète', 'Malte'], 'Apocalypse 1.9'),
  // Épîtres et foi
  q('Épîtres', F, 'Selon Galates 5.22, quel est le premier aspect du fruit de l’Esprit ?', 'L’amour', ['La joie', 'La paix', 'La patience'], 'Galates 5.22'),
  q('Épîtres', I, 'Quelle épître affirme : « la foi est une ferme assurance des choses qu’on espère » ?', 'Hébreux', ['Romains', 'Jacques', '1 Pierre'], 'Hébreux 11.1'),
  q('Épîtres', F, 'Selon 1 Corinthiens 13, quelle est la plus grande : la foi, l’espérance ou l’amour ?', 'L’amour', ['La foi', 'L’espérance', 'Elles sont égales'], '1 Corinthiens 13.13'),
  q('Épîtres', I, 'Dans quelle épître Paul décrit-il « toutes les armes de Dieu » ?', 'Éphésiens', ['Philippiens', 'Colossiens', 'Galates'], 'Éphésiens 6.11-17'),
  q('Épîtres', I, 'Quel collaborateur de Paul est appelé « mon enfant légitime en la foi » ?', 'Timothée', ['Tite', 'Philémon', 'Onésime'], '1 Timothée 1.2'),
  // Femmes
  q('Femmes de la Bible', F, 'Qui était la mère de Samuel ?', 'Anne', ['Élisabeth', 'Peninna', 'Naomi'], '1 Samuel 1.20'),
  q('Femmes de la Bible', I, 'Quelle prophétesse jugeait Israël sous un palmier ?', 'Débora', ['Hulda', 'Marie (Miriam)', 'Anne'], 'Juges 4.4-5'),
  q('Femmes de la Bible', I, 'Quelle prophétesse, sœur d’Aaron, prit un tambourin après le passage de la mer ?', 'Marie (Miriam)', ['Séphora', 'Jokébed', 'Rahab'], 'Exode 15.20'),
  q('Femmes de la Bible', F, 'Qui était la mère de Jean-Baptiste ?', 'Élisabeth', ['Marie', 'Anne', 'Salomé'], 'Luc 1.57-60'),
  // Géographie et chronologie
  q('Géographie biblique', F, 'Quelle mer les Israélites traversèrent-ils à pied sec en sortant d’Égypte ?', 'La mer Rouge', ['La mer Morte', 'La Méditerranée', 'La mer de Galilée'], 'Exode 14.21-22 ; 15.4'),
  q('Géographie biblique', E, 'Du sommet de quel mont Moïse contempla-t-il le pays promis avant de mourir ?', 'Le Nebo', ['Le Sinaï', 'Le Carmel', 'Le Thabor'], 'Deutéronome 34.1-5'),
  q('Géographie biblique', I, 'De quelle ville Abraham partit-il avec son père Térach ?', 'Ur en Chaldée', ['Ninive', 'Babylone', 'Damas'], 'Genèse 11.31'),
  q('Chronologie biblique', F, 'Lequel de ces personnages a vécu le premier ?', 'Abraham', ['Moïse', 'David', 'Daniel'], 'Genèse 12 ; Exode 3 ; 1 Samuel 16 ; Daniel 1'),
  q('Chronologie biblique', I, 'Quel roi de Babylone emmena Juda en captivité ?', 'Nebucadnetsar', ['Cyrus', 'Darius', 'Sennachérib'], '2 Rois 25.1-11'),
  q('Chronologie biblique', E, 'Quel roi de Perse permit aux exilés de retourner bâtir le temple ?', 'Cyrus', ['Darius', 'Assuérus', 'Artaxerxès'], 'Esdras 1.1-3'),
  q('Chronologie biblique', I, 'Lequel de ces rois a régné le premier ?', 'David', ['Salomon', 'Ézéchias', 'Josias'], '2 Samuel 5.4 ; 1 Rois 2.12 ; 2 Rois 18.1 ; 2 Rois 22.1'),

  // Coup par Coup : six bonnes propositions, une intruse
  cpc('Connaissance générale de la Bible', F, 'Trouvez les livres du Nouveau Testament.', ['Romains', 'Galates', 'Hébreux', 'Jacques', 'Jude', 'Philémon'], 'Malachie', 'Table des livres du Nouveau Testament', 'Malachie est le dernier livre de l’Ancien Testament.'),
  cpc('Évangiles', F, 'Trouvez les apôtres choisis par Jésus.', ['Pierre', 'André', 'Jacques', 'Jean', 'Philippe', 'Thomas'], 'Nicodème', 'Matthieu 10.2-4', 'Nicodème était un pharisien, un chef des Juifs (Jean 3.1).'),
  cpc('Personnages bibliques', I, 'Trouvez les fils de Jacob.', ['Ruben', 'Siméon', 'Lévi', 'Juda', 'Joseph', 'Benjamin'], 'Ismaël', 'Genèse 35.23-26', 'Ismaël est le fils d’Abraham et d’Agar (Genèse 16.15).'),
  cpc('Ancien Testament', I, 'Trouvez les plaies d’Égypte.', ['Les eaux changées en sang', 'Les grenouilles', 'La grêle', 'Les sauterelles', 'Les ténèbres', 'La mort des premiers-nés'], 'Le tremblement de terre', 'Exode 7 – 12'),
  cpc('Connaissance générale de la Bible', F, 'Trouvez les livres de l’Ancien Testament.', ['Genèse', 'Ruth', 'Esther', 'Job', 'Daniel', 'Amos'], 'Actes', 'Table des livres de l’Ancien Testament', 'Les Actes des Apôtres appartiennent au Nouveau Testament.'),
  cpc('Saint-Esprit', F, 'Trouvez des aspects du fruit de l’Esprit cités en Galates 5.22.', ['L’amour', 'La joie', 'La paix', 'La patience', 'La bonté', 'La douceur'], 'La richesse', 'Galates 5.22'),
  cpc('Ancien Testament', E, 'Trouvez les juges d’Israël.', ['Othniel', 'Éhud', 'Débora', 'Gédéon', 'Jephthé', 'Samson'], 'Salomon', 'Juges 3 – 16', 'Salomon fut roi, fils de David.'),
  cpc('Femmes de la Bible', F, 'Trouvez les femmes de la Bible.', ['Sara', 'Rebecca', 'Rachel', 'Ruth', 'Esther', 'Marie'], 'Barnabas', 'Genèse ; Ruth ; Esther ; Luc 1', 'Barnabas était un compagnon de Paul (Actes 13.2).'),
  cpc('Vie de Jésus', I, 'Trouvez des lieux où Jésus s’est rendu pendant son ministère.', ['Capernaüm', 'Nazareth', 'Cana', 'Béthanie', 'Jéricho', 'Jérusalem'], 'Athènes', 'Luc 4.16, 31 ; Jean 2.1 ; Jean 11 ; Luc 19.1', 'C’est Paul qui prêcha à Athènes (Actes 17).'),
  cpc('Rois et prophètes', I, 'Trouvez les rois qui ont régné sur Israël ou Juda.', ['Saül', 'David', 'Salomon', 'Ézéchias', 'Josias', 'Achab'], 'Samuel', '1 Samuel – 2 Rois', 'Samuel était prophète et juge, non roi.'),
  cpc('Rois et prophètes', F, 'Trouvez les prophètes de l’Ancien Testament.', ['Ésaïe', 'Jérémie', 'Ézéchiel', 'Daniel', 'Osée', 'Jonas'], 'Hérode', 'Livres prophétiques', 'Hérode régnait en Judée à la naissance de Jésus (Matthieu 2.1).'),
  cpc('Évangiles', I, 'Trouvez les paraboles racontées par Jésus.', ['Le semeur', 'Le bon Samaritain', 'L’enfant prodigue', 'La brebis perdue', 'Les talents', 'Les dix vierges'], 'Le jeune homme riche', 'Matthieu 13 ; 25 ; Luc 10 ; 15', 'Le jeune homme riche est une rencontre, pas une parabole (Matthieu 19.16-22).'),
];
