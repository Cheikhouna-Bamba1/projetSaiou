# Tâches Redmine — Mamadou Saliou Diallo (par ordre de priorité)

- **Source** : `https://redmine.doukatech.com/issues`
- **Projet** : Dakar Dress — Boutique mode Homme & Femme
- **Filtre observé** : `Statut = ouvert` (58 demandes ouvertes au total : 31 pour Ahmadou Bamba Diop, 19 pour Mamadou Saliou Diallo, 8 phases parentes non assignées)
- **Date d'extraction** : 17/12/2026 (d'après les captures d'écran fournies)
- **Classement** : par **Priorité** (`Urgent` → `Immédiat` → `Haut` → `Normal`), puis par ordre croissant d'identifiant (`#`).

---

## Résumé

- **Total** : 19 tâches (toutes au tracker `Evolution` et au statut `Nouveau`)
- **Urgent (3)** : `#378`, `#396`, `#397`
- **Immédiat (5)** : `#357`, `#358`, `#368`, `#376`, `#380`
- **Haut (9)** : `#359`, `#375`, `#381`, `#382`, `#398`, `#399`, `#400`, `#401`, `#407`
- **Normal (2)** : `#402`, `#406`

---

## 1. Priorité Urgent (3 tâches)

| Ordre | # | Tracker | Statut | Sujet | Assigné à | Mis à jour |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | 378 | Evolution | Nouveau | Sécurisation de la boutique et du back-office (plan S1 à S12) | Mamadou Saliou Diallo | 13/12/2026 18:26 |
| 2 | 396 | Evolution | Nouveau | S8 — Chiffrement des données personnelles (téléphone, adresse, nom) en base, empreinte de recherche et purge | Mamadou Saliou Diallo | 13/12/2026 18:26 |
| 3 | 397 | Evolution | Nouveau | S7 — Journal d'audit infalsifiable (chaîne d'empreintes, ajout seul, vérification) | Mamadou Saliou Diallo | 13/12/2026 18:26 |

---

## 2. Priorité Immédiat (5 tâches)

| Ordre | # | Tracker | Statut | Sujet | Assigné à | Mis à jour |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 4 | 357 | Evolution | Nouveau | Initialiser Next.js et mettre en place le harness agent (CLAUDE.md, npm run check, hooks, CI, PostgreSQL local) | Mamadou Saliou Diallo | 13/12/2026 13:58 |
| 5 | 358 | Evolution | Nouveau | Schéma PostgreSQL (Drizzle) : référentiels, catalogue, commandes, paiements + données de départ et rôles de base | Mamadou Saliou Diallo | 13/12/2026 18:27 |
| 6 | 368 | Evolution | Nouveau | Accès administrateur protégé : Better Auth, double authentification (Google Authenticator), adresse secrète, verrouillage et mise en page admin | Mamadou Saliou Diallo | 13/12/2026 14:05 |
| 7 | 376 | Evolution | Nouveau | Mise en production sur Coolify : image Docker, PostgreSQL, domaine et HTTPS, en-têtes de sécurité, sauvegardes chiffrées testées, surveillance | Mamadou Saliou Diallo | 13/12/2026 18:27 |
| 8 | 380 | Evolution | Nouveau | Maquette HTML de toutes les pages (site et back-office), mobile d'abord, validée par le PO avant le développement | Mamadou Saliou Diallo | 13/12/2026 18:18 |

---

## 3. Priorité Haut (9 tâches)

| Ordre | # | Tracker | Statut | Sujet | Assigné à | Mis à jour |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 9 | 359 | Evolution | Nouveau | Design system mobile d'abord : couleurs, typographie, composants de base et mise en page (en-tête Homme/Femme, pied de page) | Mamadou Saliou Diallo | 13/12/2026 18:16 |
| 10 | 375 | Evolution | Nouveau | [IT Dakar Dress] Ouvrir le compte marchand PayDunya, application sandbox puis production (Wave, Orange Money) | Mamadou Saliou Diallo | 13/12/2026 14:08 |
| 11 | 381 | Evolution | Nouveau | Qualité en local : SonarQube (Docker), couverture Vitest, analyse à la demande et quality gate | Mamadou Saliou Diallo | 13/12/2026 18:18 |
| 12 | 382 | Evolution | Nouveau | Préproduction Coolify continue : Dockerfile, base de préprod, déploiement automatique de develop, accès protégé | Mamadou Saliou Diallo | 13/12/2026 18:18 |
| 13 | 398 | Evolution | Nouveau | S12 — Contrôles automatiques en CI : Semgrep, recherche de secrets (gitleaks), audit des dépendances bloquant | Mamadou Saliou Diallo | 13/12/2026 18:26 |
| 14 | 399 | Evolution | Nouveau | S6 — Autorisations « tout refuser par défaut » vérifiées par tests sur toutes les actions et routes | Mamadou Saliou Diallo | 13/12/2026 18:26 |
| 15 | 400 | Evolution | Nouveau | S5 — Injections et données reçues : tests XSS, SQL, formules CSV, fichiers envoyés, redirections ouvertes | Mamadou Saliou Diallo | 13/12/2026 18:26 |
| 16 | 401 | Evolution | Nouveau | S10 — Détection et alertes de sécurité reliées à ZAIX / Telegram (connexions, 2FA, IPN invalides, sondes, chaîne d'audit) | Mamadou Saliou Diallo | 13/12/2026 18:26 |
| 17 | 407 | Evolution | Nouveau | [IT Dakar Dress] Déclaration du traitement des données personnelles (CDP Sénégal) et mentions légales, CGV, confidentialité | Mamadou Saliou Diallo | 13/12/2026 18:27 |

---

## 4. Priorité Normal (2 tâches)

| Ordre | # | Tracker | Statut | Sujet | Assigné à | Mis à jour |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 18 | 402 | Evolution | Nouveau | S9 — Disponibilité : limites de débit globales, tailles de requêtes, délais, protection Traefik, test de charge | Mamadou Saliou Diallo | 13/12/2026 18:26 |
| 19 | 406 | Evolution | Nouveau | [IT Dakar Dress] Créer le Business Manager Meta et le compte TikTok Ads, créer et relier les pixels | Mamadou Saliou Diallo | 13/12/2026 18:27 |

---

## 5. Plan d'exécution recommandé (Mamadou Saliou Diallo)

> Les tâches de Mamadou Saliou Diallo constituent le **socle fondateur, la sécurité, l'infra/CI et les démarches IT** dont dépendent les 31 tâches d'Ahmadou Bamba Diop.

### Étape 1 — Socle projet, maquettes & qualité locale *(Débloque tout le reste)*
1. **#357** (`Immédiat`) — Initialiser Next.js, harness agent (`CLAUDE.md`, `npm run check`, hooks, CI, PostgreSQL local).
2. **#381** (`Haut`) — Qualité en local : SonarQube (Docker), couverture Vitest et quality gate.
3. **#398** (`Haut`) — S12 : Contrôles automatiques en CI (Semgrep, gitleaks, audit des dépendances bloquant).
4. **#380** (`Immédiat`) — Maquette HTML de toutes les pages (site + back-office, mobile d'abord) validée par le PO *(débloque `#359` et le front d'Ahmadou Bamba Diop)*.
5. **#359** (`Haut`) — Design system mobile d'abord (couleurs, typo, composants de base, en-tête Homme/Femme, pied de page).

### Étape 2 — Base de données, sécurité cœur & authentification *(Débloque backend & admin)*
6. **#358** (`Immédiat`) — Schéma PostgreSQL (Drizzle) : référentiels, catalogue, commandes, paiements + données de départ et rôles.
7. **#396** (**`Urgent`**) — S8 : Chiffrement des données personnelles (téléphone, adresse, nom) en base, empreinte de recherche et purge *(à intégrer dès la conception du schéma `#358`)*.
8. **#397** (**`Urgent`**) — S7 : Journal d'audit infalsifiable (chaîne d'empreintes, ajout seul, vérification).
9. **#368** (`Immédiat`) — Accès admin protégé (Better Auth, 2FA Google Authenticator, adresse secrète, verrouillage, mise en page admin) *(débloque `#389` et `#395` d'Ahmadou Bamba Diop)*.
10. **#399** (`Haut`) — S6 : Autorisations « tout refuser par défaut » vérifiées par tests sur toutes les actions et routes.

### Étape 3 — Démarches IT externes & préproduction continue *(À lancer tôt pour éviter les délais administratifs)*
11. **#375** (`Haut`) — `[IT]` Ouvrir le compte marchand PayDunya (sandbox puis production : Wave, Orange Money) *(débloque `#373` d'Ahmadou Bamba Diop)*.
12. **#382** (`Haut`) — Préproduction Coolify continue (Dockerfile, base préprod, déploiement auto de `develop`, accès protégé).
13. **#407** (`Haut`) — `[IT]` Déclaration CDP Sénégal, mentions légales, CGV, confidentialité *(débloque `#387` et `#404` d'Ahmadou Bamba Diop)*.
14. **#406** (`Normal`) — `[IT]` Créer le Business Manager Meta et le compte TikTok Ads, créer et relier les pixels *(débloque `#405` d'Ahmadou Bamba Diop)*.

### Étape 4 — Durcissement sécurité, disponibilité & mise en production
15. **#400** (`Haut`) — S5 : Tests injections & données reçues (XSS, SQL, formules CSV, upload fichiers, redirections ouvertes).
16. **#401** (`Haut`) — S10 : Détection et alertes sécurité reliées à ZAIX / Telegram (connexions, 2FA, IPN invalides, sondes, chaîne d'audit).
17. **#402** (`Normal`) — S9 : Disponibilité (limites de débit globales, tailles de requêtes, délais, protection Traefik, test de charge).
18. **#378** (**`Urgent`**) — Validation globale de la sécurisation boutique & back-office (plan S1 à S12 complet).
19. **#376** (`Immédiat`) — Mise en production sur Coolify (image Docker, PostgreSQL, domaine + HTTPS, en-têtes sécurité, sauvegardes chiffrées testées, surveillance).
