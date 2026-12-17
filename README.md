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
  app/           Interface React
```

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
