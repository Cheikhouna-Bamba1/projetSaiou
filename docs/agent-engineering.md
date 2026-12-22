# Guide de travail du projet

Portée : tout le dépôt Dakar Dress. Ce guide dit quelle source lire selon la tâche ;
il n'accorde aucune permission et ne prouve pas que les vérifications passent.

| Sujet                         | À lire quand                                  | Source qui fait foi                                                                                                                          |
| ----------------------------- | --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Règles de l'agent             | Toujours                                      | [CLAUDE.md](../CLAUDE.md), [AGENTS.md](../AGENTS.md) (Next.js 16)                                                                            |
| Règles de code (IDs STD/ARCH) | Tout changement de code                       | [CLAUDE.md, section Règles](../CLAUDE.md#règles-ids-stables-ne-jamais-réutiliser-un-id-retiré)                                               |
| Exigences et critères         | Planification, implémentation, vérification   | Tâche Redmine du projet `dakar-dress` (description + PROMPT D'EXECUTION)                                                                     |
| Décisions et leurs raisons    | Choix d'architecture, de version ou de design | [docs/decisions.md](decisions.md)                                                                                                            |
| Design                        | Toute interface                               | `design/maquette/` (#380) puis `src/components/ui/` (#359)                                                                                   |
| Commandes et vérifications    | Avant de rendre la main ; cwd = racine        | [package.json](../package.json) `scripts`, [CLAUDE.md, Commandes](../CLAUDE.md#commandes-racine-du-dépôt)                                    |
| Tests                         | Écriture ou revue de tests                    | [vitest.config.mts](../vitest.config.mts), [playwright.config.ts](../playwright.config.ts), `tests/`                                         |
| CI                            | Push, PR                                      | [.github/workflows/ci.yml](../.github/workflows/ci.yml), [.githooks/pre-push](../.githooks/pre-push)                                         |
| Environnement local           | Démarrage, base de données                    | [CLAUDE.md, Commandes](../CLAUDE.md#commandes-racine-du-dépôt), [docker-compose.yml](../docker-compose.yml), [.env.example](../.env.example) |
| Git et collaboration          | Branche, commit, PR                           | [CLAUDE.md, section Git](../CLAUDE.md#git-gitflow)                                                                                           |

## Couverture du socle

| Sujet                    | État                                                                    |
| ------------------------ | ----------------------------------------------------------------------- |
| Objectif et architecture | Couvert par CLAUDE.md (stack, arborescence) ; à enrichir avec #358      |
| Standards                | CLAUDE.md, IDs STD-1..7 et ARCH-1..3                                    |
| Vérification             | `npm run check`, hooks, CI ; identité des cas e2e : à définir (Proposé) |
| Travail et collaboration | Redmine + Gitflow (CLAUDE.md)                                           |
| Environnement            | docker compose + `.env.local` ; pas de worktree prévu                   |
| Décisions et vocabulaire | docs/decisions.md ; glossaire : non nécessaire pour l'instant           |
| Sélection du workflow    | Par défaut pour les tâches correspondantes (voir ci-dessous)            |

## Adoption

Approche : **socle recommandé** (choix explicite de Mamadou Saliou Diallo, 2026-12-21).
Workflow : **par défaut pour les tâches correspondantes** (demande explicite : utiliser
à chaque fois les skills redmine-tasks, agent-engineering, agent-skills et ponytail).

| Pratique                                     | Statut     | Source                         | Portée / raison                                 |
| -------------------------------------------- | ---------- | ------------------------------ | ----------------------------------------------- |
| `npm run check` comme validation unique      | Établi     | Redmine #357                   | Toute tâche                                     |
| FCFA entiers, Gitflow, sans Co-Authored-By   | Établi     | Redmine #357                   | Toute tâche                                     |
| Hooks agent (format, check au Stop)          | Établi     | Redmine #357                   | Sessions Claude Code                            |
| IDs stables pour les règles (STD/ARCH)       | Accepté    | Ce guide                       | Pour citer une règle dans une revue ou un test  |
| Routage vers les skills                      | Accepté    | CLAUDE.md, Workflow de l'agent | Tâches de développement                         |
| IDs stables des cas e2e (ex. `E2E-PANIER-1`) | Proposé    | —                              | À adopter quand les premiers tests e2e arrivent |
| Contraste de l'orange du design              | En attente | docs/decisions.md D-4          | Bloque le figement des jetons de #359           |

## Routage des skills

| Résultat demandé                     | Skill                         |
| ------------------------------------ | ----------------------------- |
| Livraison complète d'une tâche       | `deliver-change`              |
| Plan seulement                       | `plan-change`                 |
| Implémenter une tranche acceptée     | `implement-change`            |
| Vérifier seulement                   | `verify-change`               |
| Analyser un changement / une PR      | `review-change` / `review-pr` |
| Corriger des constats de revue       | `remediate-findings`          |
| Commit, push, PR brouillon autorisés | `publish-change`              |
| Créer ou mettre à jour des tâches    | `redmine-tasks`               |
| Mise en place ou rafraîchissement    | `setup-project`               |

Un skill n'autorise ni push, ni fusion, ni déploiement : ces actions demandent
l'accord explicite de la personne qui exécute.
