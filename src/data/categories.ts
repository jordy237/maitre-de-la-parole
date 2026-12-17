export const CATEGORIES = [
  'Ancien Testament',
  'Nouveau Testament',
  'Personnages bibliques',
  'Rois et prophètes',
  'Femmes de la Bible',
  'Évangiles',
  'Vie de Jésus',
  'Actes des Apôtres',
  'Épîtres',
  'Prière et foi',
  'Saint-Esprit',
  'Église',
  'Géographie biblique',
  'Chronologie biblique',
  'Connaissance générale de la Bible',
] as const;
export type Category = (typeof CATEGORIES)[number];
