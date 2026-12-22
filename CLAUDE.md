@AGENTS.md

# Dakar Dress — règles pour l'agent

Boutique en ligne de mode Homme et Femme au Sénégal : téléphone d'abord (360 px),
connexions lentes, prix en FCFA. Deux développeurs (Mamadou Saliou Diallo, Ahmadou
Bamba Diop) exécutent leurs tâches Redmine avec un agent. Lis aussi
[docs/agent-engineering.md](docs/agent-engineering.md) pour savoir quoi lire selon la tâche.

## Stack (versions installées, voir package.json)

- Next.js 16.5 (App Router, `src/`, Turbopack, `output: "standalone"`), React 19.3
- TypeScript 5.9 strict, Tailwind CSS 4.3, zod 4
- PostgreSQL 18 (docker compose), Drizzle ORM 0.45 + drizzle-kit 0.31, pg 8
- Vitest 5 (environnement node ; jsdom par fichier) + Testing Library ; Playwright 1.66 (e2e mobile)
- ESLint 10 (eslint-config-next), Prettier 3 (+ plugin Tailwind)
- Node >= 22 en local, Node LTS en CI

Next.js 16 diffère de tes connaissances : lis `node_modules/next/dist/docs/` avant
d'écrire du code Next (voir AGENTS.md).

## Arborescence

```
src/app/          routes App Router (pages, layouts, route handlers)
src/env.ts        SEUL accès à process.env (validation zod, échec au démarrage)
src/db/           schema.ts, index.ts (client app, server-only), queries/ et types.ts partagés, seed.ts
drizzle/          migrations SQL générées (ne pas modifier à la main)
scripts/          db.ts (db:migrate|seed|reset), db-roles.sql, vitest.mjs
tests/            tests Vitest (architecture, db/, ui/) ; tests/e2e/ = Playwright
docs/             décisions (decisions.md) et guide de travail (agent-engineering.md)
design/maquette/  maquette HTML de référence (#380)
.claude/          hooks et permissions de l'agent
.githooks/        hook pre-push (npm run check)
```

## Commandes (racine du dépôt)

| Commande                                     | Rôle                                                  |
| -------------------------------------------- | ----------------------------------------------------- |
| `npm run check`                              | prettier --check + eslint + tsc --noEmit + vitest run |
| `npm run format`                             | formate tout le dépôt                                 |
| `npm run dev`                                | serveur local http://localhost:3000                   |
| `npm run test:e2e`                           | Playwright (mobile)                                   |
| `npm run hooks`                              | active `.githooks/` (une fois après le clone)         |
| `docker compose --env-file .env.local up -d` | PostgreSQL 18 local sur 127.0.0.1                     |
| `npm run db:generate`                        | génère une migration après modification du schéma     |
| `npm run db:migrate`                         | applique les migrations (rôle app_migrator)           |
| `npm run db:seed`                            | données de départ, rejouable                          |
| `npm run db:reset`                           | base locale : tout supprimer, migrer, seed            |

Premier démarrage :

1. `npm ci`, `npm run hooks`, `npx playwright install chromium`.
2. Copier `.env.example` en `.env.local` et le remplir (rôles app_rw et app_migrator).
   Si le port 5432 est déjà pris : `POSTGRES_PORT=5434` et ce port dans les deux URL.
3. `docker compose --env-file .env.local up -d`.
4. Rôles, une fois par base (mots de passe = ceux de `.env.local`) :
   `docker compose exec -T postgres psql -U dakar -d dakar_dress -v ON_ERROR_STOP=1 -v migrator_password=... -v rw_password=... -f - < scripts/db-roles.sql`
5. `npm run db:reset`. Les tests `tests/db` (donc `npm run check`) exigent la base démarrée et migrée.

## Qualité (SonarQube local, à la demande)

- `npm run coverage` : couverture Vitest (v8, `coverage/lcov.info`).
- `npm run sonar` : analyse SonarQube + attente de la quality gate « Dakar Dress »
  (0 nouveau bug/vulnérabilité, hotspots revus, couverture du nouveau code >= 70 %, duplication <= 3 %).
- Pas dans le pre-push. À lancer avant chaque PR vers `develop` ; statut de la gate collé dans la PR.
- Jeton uniquement dans `.env.sonar` (non versionné). Mise en place : [docs/qualite-locale.md](docs/qualite-locale.md).

## Règles (IDs stables, ne jamais réutiliser un ID retiré)

- **STD-1 Montants** : FCFA entiers partout (`integer` en base, `number` entier en TS),
  jamais de décimales ni de flottants pour l'argent.
- **STD-2 Configuration** : variables d'environnement lues uniquement via `@/env`.
  Toute nouvelle variable : schéma zod dans `src/env.ts` + nom dans `.env.example`.
- **STD-3 Langue** : interface, messages d'erreur et commentaires en français.
- **STD-4 Mobile d'abord** : pas de défilement horizontal à 360 px, zones tactiles
  d'au moins 44 px, contraste d'au moins 4,5:1.
- **STD-5 Server Components par défaut** ; `'use client'` seulement si interactivité.
- **STD-6 Périmètre** : ne modifie que les fichiers autorisés par le PROMPT D'EXECUTION
  de la tâche ; si un autre fichier est nécessaire, arrête-toi et demande.
- **STD-7 ESLint** : une règle qui échoue se corrige dans le code, jamais en la
  désactivant ; si impossible, l'expliquer dans `docs/decisions.md`.
- **STD-8 Données personnelles** : nom, téléphone et adresse des clients passent par
  `src/server/security/pii.ts` (`encryptPii`/`decryptPii`, recherche par
  `hashPhone(normalizePhone(...))`) ; jamais en clair en base, dans les logs ou les erreurs.
- **STD-9 Audit** : toute action sensible (stock, statut, paiement, remise d'argent, comptes,
  fiche client consultée, appels MCP) appelle `audit()` (`src/server/security/audit.ts`) dans
  la même transaction, en dernier avant le commit ; `meta` sans donnée personnelle.

Règles vérifiées par `tests/architecture.test.ts` (dans `src/`) :

- **ARCH-1** pas de `console.log` ; **ARCH-2** pas de `debugger` ;
  **ARCH-3** pas de `process.env` hors `src/env.ts` ;
  **ARCH-4** pas de colonne `phone`, `address` ou `customer_name` en clair dans le schéma.

Base de données :

- **DB-R1** l'application se connecte en `app_rw` (sans DDL), jamais en superuser ;
  migrations et reset en `app_migrator`.
- **DB-R2** schéma modifié = `npm run db:generate` + migration commitée ; jamais
  d'édition d'une migration déjà poussée.
- **DB-R3** listes métier (univers, catégories, tailles, couleurs, zones) = données
  modifiables par l'admin, jamais des constantes dans le code.

## Git (Gitflow)

- `main` = production, `develop` = intégration ; branches `feature/*` créées depuis
  `develop`, PR vers `develop`.
- Commits Conventional Commits en français (`feat: …`, `fix: …`, `chore: …`),
  référence Redmine dans le message (`refs #357`).
- Auteur Git = la personne qui exécute. **Aucune ligne `Co-Authored-By`.**
- Interdit : `--no-verify`, push forcé sur `main`/`develop`.

## Définition de « terminé »

1. `npm run check` vert (le hook Stop le relance avant que tu rendes la main).
2. Les tests demandés par la tâche existent et échouent si la règle testée casse.
3. Critères d'acceptation de la tâche Redmine vérifiés, écarts signalés.

## Interdits

- Lire ou afficher `.env`, `.env.local` ou tout secret ; seul `.env.example` est lisible.
- `dangerouslySetInnerHTML`, `eval`, `console.log`, `debugger`.
- Copier un logo, nom, photo ou mise en page de marque existante.
- Données personnelles réelles dans les seeds, tests ou maquettes.

## Workflow de l'agent

Pour une tâche de développement, utilise le skill agent-engineering correspondant au
résultat demandé : `deliver-change` pour une livraison complète, sinon la phase voulue
(`plan-change`, `implement-change`, `verify-change`, `review-change`,
`remediate-findings`, `publish-change`). Tâches Redmine : skill `redmine-tasks`.
Applique `ponytail` (le plus petit changement correct) et les `agent-skills` utiles
(incremental-implementation, test-driven-development…). Les limites de la tâche et
ce fichier priment ; un skill n'autorise ni push ni publication. Signale un skill absent.
