# Décisions techniques

Format court : date, décision, raison, conséquence. Une entrée par choix qui doit
survivre aux tâches suivantes. Ne jamais réécrire une entrée : en ajouter une qui la remplace.

## D-1 — Départ propre depuis `develop` (2026-12-21)

- **Décision** : le socle est créé sur `feature/harness` depuis `develop` avec
  `create-next-app` (#357), sans reprendre la branche `Bambacode`.
- **Raison** : décision du PO ; `Bambacode` utilise un stockage en mémoire et des
  adaptateurs provisoires qui seront remplacés par le schéma Drizzle (#358).
- **Conséquence** : Bamba rebase son travail sur `develop` une fois le harness fusionné.

## D-2 — Versions de départ (2026-12-21)

- Next.js 16.5.3, React 19.3.1, Tailwind 4.3.3, TypeScript 5.9, ESLint 10,
  Vitest 5.1, Playwright 1.66, zod 4.6. `@types/node` fixé en 22 (Node 22 en local ;
  Vitest 5 refuse `@types/node` 20).
- La configuration Vitest est en `.mts` pour éviter l'avertissement ESM de Vite.

## D-3 — Port PostgreSQL configurable (2026-12-21)

- **Décision** : `docker-compose.yml` publie `127.0.0.1:${POSTGRES_PORT:-5432}`.
- **Raison** : sur certains postes un PostgreSQL natif occupe déjà 5432.
- **Conséquence** : `POSTGRES_PORT` et le port de `DATABASE_URL` vont ensemble
  dans `.env.local`.

## D-4 — Design de référence (2026-12-21)

- **Décision** : le PO fournit un thème e-commerce Bootstrap (accueil, boutique,
  produit, panier, commande, suivi, compte, contact…) comme référence de mise en page
  et de style : accent orange `#e87316`, texte `#232323`, fonds `#eff2f7`, police
  Rubik, angles droits, style plat.
- **Conséquence** : la maquette (#380) et le design system (#359) reprennent cette
  structure en Tailwind, sans Bootstrap ni jQuery, avec nos propres textes et images
  (les photos du thème montrent des marques : non reprises).
- **À trancher** : l'orange `#e87316` avec du texte blanc a un contraste ~3:1,
  sous le minimum 4,5:1 (STD-4). Proposition : garder `#e87316` pour les fonds
  décoratifs et badges larges, et une variante plus foncée pour boutons et textes.

## D-5 — Vitest lancé depuis le chemin canonique (2026-12-21)

- **Problème** : sous Windows, un dossier courant en `c:\` (minuscule, terminal d'IDE,
  hook Stop) fait charger Vitest deux fois : « Cannot read properties of undefined
  (reading 'config') ».
- **Décision** : `npm test` passe par `scripts/vitest.mjs`, qui lance Vitest depuis
  `realpathSync.native` (casse canonique). Fixer `root` dans la config ne suffit pas.

## D-6 — Base de données (2026-12-21, #358)

- **Rôles** : `app_rw` pour l'application et les tests, `app_migrator` pour les
  migrations et `db:reset` (`scripts/db-roles.sql`, exécuté une fois en superuser).
- **Migrations** appliquées par `src/db/migrate.ts` (et non `drizzle-kit migrate`) pour
  passer par `src/env.ts`. Colonnes en snake_case (`casing: "snake_case"`).
- **Numéro de commande** `DD-AAAA-000NNN` calculé par PostgreSQL (séquence
  `order_number_seq`) ; jeton de suivi = 32 octets aléatoires (`newTrackingToken`).
- **Suppression restreinte** : PostgreSQL renvoie `23001` (restrict_violation) et non
  `23503` pour `ON DELETE RESTRICT`.
- **Tests** : environnement Vitest `node` par défaut (jsdom par fichier pour l'UI),
  fichiers exécutés en série car ils partagent la base locale.
- **Audit** : drizzle-kit (outil de dev) remonte 4 failles « moderate » via
  `@esbuild-kit` ; la CI ne bloque qu'à partir de « high ». À revoir à la prochaine
  version de drizzle-kit.

## D-7 — Maquette identique au thème fourni, back-office sur le modèle ZAIX (2026-12-21, #380)

- **Décision du PO** : la maquette boutique reprend _exactement_ le thème fourni
  (HTML, CSS et JS d'origine, photos réelles) ; elle remplace la conséquence de D-4
  « nos propres images ». Adaptations : textes français Dakar Dress, prix FCFA,
  paiements Wave / Orange Money / à la livraison, logo et favicon Dakar Dress.
- **Marques** : les photos montrant un logo ou un nom de marque lisible (Vans,
  ellesse, Calvin Klein, The Hundreds, écussons) et le logo de l'éditeur du thème
  sont remplacés par des photos sans marque du même thème (règle « Interdits »).
- **Back-office** : `design/maquette/admin/` suit le panel ZAIX (structure, composants,
  thème clair/sombre) aux couleurs de Dakar Dress (`#ad520c` pour les textes, contraste
  AA ; `#e87316` en accent).
- **À vérifier** : la licence du thème et de ses photos avant toute mise en production
  (le thème vient d'un projet de démonstration tiers). Le contraste de l'orange (D-4)
  reste à trancher pour l'application.
- **Outillage** : `design/maquette/` est exclue de Prettier et ESLint (code tiers recopié).
