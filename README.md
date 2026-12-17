# Le Maître de la Parole

> Une question. Une réponse. Un champion.

Grand jeu télévisé de culture biblique pour les activités de la CMCI, jouable seul (contre trois candidats virtuels) ou à plusieurs via un lien d'invitation.

## Pile technique

| Rôle | Choix |
| --- | --- |
| Interface | Vite + React + TypeScript + Tailwind CSS |
| Moteur de règles | TypeScript pur (`src/engine`), sans dépendance à l'interface ni au réseau |
| Serveur, base, temps réel | Supabase (Postgres + RLS, fonctions serveur, Realtime) |
| Hébergement | Cloudflare Pages (préversion par branche) |
| Tests | Vitest |

## Organisation

```
src/
  engine/        Moteur de règles partagé (solo et multijoueur)
    types.ts       États, actions, événements
    engine.ts      reduce(state, action, { now, questions }) : pur et déterministe
    view.ts        Vue publique : jamais de bonne réponse avant validation
    questions.ts   Source de questions en mémoire
    rng.ts         Aléatoire à graine (bots déterministes)
  data/          Banque initiale de questions (références Louis Segond 1910)
  game/          Banque -> moteur (mélange par graine), palmarès local
  solo/          SoloGameAdapter et candidats virtuels déterministes
  host/          Dialogues de l'animateur, synthèse vocale
  app/           Interface React (accueil, plateau, règles, banque, paramètres)
```

## Mode solo

Les trois candidats virtuels ont une probabilité de réussite fixée par niveau (`src/solo/bots.ts`, `LEVEL_SETTINGS`),
ajustée selon la difficulté de la question. Toutes leurs décisions viennent d'un générateur à graine :
aucune IA générative, aucun tirage du gagnant. En développement, `/solo?finale=1` lance directement un Coup Fatal
contre un seul adversaire pour vérifier l'affichage.

Le moteur reçoit toujours l'heure (`now`) de l'appelant : en multijoueur c'est le serveur qui la fournit, ce qui en fait l'autorité pour les chronos, les couleurs et les éliminations.

## Commandes

```bash
npm install
npm run dev        # serveur de développement
npm test           # tests des règles
npm run typecheck
npm run build
```

## Configuration

Copier `.env.example` en `.env.local`. Seule la clé publique *anon* de Supabase va côté client ; la clé `service_role` ne doit jamais être committée ni envoyée au navigateur.
