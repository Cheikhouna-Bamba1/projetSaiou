# Qualité en local : SonarQube

SonarQube analyse le code sur le poste avant la PR. Il **n'est pas** dans le pre-push
(trop lourd en mémoire avec les autres conteneurs) : le pre-push reste `npm run check`,
l'analyse se lance à la demande avec `npm run sonar`.

## Prérequis

- Docker Desktop avec au moins 4 Go de mémoire pour la VM ; SonarQube seul en prend ~2 Go.
- Elasticsearch embarqué : `vm.max_map_count >= 262144`. Sous Docker Desktop (WSL2), si
  SonarQube s'arrête au démarrage : `wsl -d docker-desktop sysctl -w vm.max_map_count=262144`.
  Sous Linux : `sudo sysctl -w vm.max_map_count=262144`.

## Une instance pour tous les projets

Un seul serveur SonarQube local suffit : chaque dépôt y est un projet. Si une instance
tourne déjà sur `127.0.0.1:9000` (par exemple celle de Yes Agro), utilisez-la et ne
démarrez pas `docker-compose.sonar.yml` (même port, mémoire insuffisante pour deux).

Sinon, démarrer l'instance Dakar Dress (liée à 127.0.0.1, volumes persistants) :

```sh
docker compose -f docker-compose.sonar.yml up -d
```

Au premier lancement (http://127.0.0.1:9000, `admin` / `admin`), changez le mot de passe.

## Projet, jeton et quality gate (une fois)

1. Créer le projet `Dakar-Dress` (Projects > Create project > Local project), branche
   principale `develop`. Réglage « nouveau code » : _Reference branch_ = `develop`.
2. Jeton : Mon compte > Sécurité > _Project analysis token_ limité à `Dakar-Dress`.
3. `cp .env.sonar.example .env.sonar` puis renseigner `SONAR_TOKEN` (fichier non versionné).
4. Quality gate « Dakar Dress » (Quality Gates > Create), conditions sur le nouveau code :

   | Métrique                                          | Condition |
   | ------------------------------------------------- | --------- |
   | Bugs (`new_bugs`)                                 | > 0       |
   | Vulnérabilités (`new_vulnerabilities`)            | > 0       |
   | Hotspots revus (`new_security_hotspots_reviewed`) | < 100 %   |
   | Couverture (`new_coverage`)                       | < 70 %    |
   | Duplication (`new_duplicated_lines_density`)      | > 3 %     |

   Puis associer la gate au projet `Dakar-Dress` (Project Settings > Quality Gate).
   Équivalent API avec un jeton administrateur `$ADMIN_TOKEN` :

   ```sh
   S=http://127.0.0.1:9000; A="-u $ADMIN_TOKEN:"
   curl -s $A -X POST "$S/api/qualitygates/create?name=Dakar%20Dress"
   for c in new_bugs:GT:0 new_vulnerabilities:GT:0 new_security_hotspots_reviewed:LT:100 \
            new_coverage:LT:70 new_duplicated_lines_density:GT:3; do
     IFS=: read m o e <<< "$c"
     curl -s $A -X POST "$S/api/qualitygates/create_condition?gateName=Dakar%20Dress&metric=$m&op=$o&error=$e"
   done
   curl -s $A -X POST "$S/api/qualitygates/select?gateName=Dakar%20Dress&projectKey=Dakar-Dress"
   ```

## Lancer une analyse

```sh
npm run sonar
```

Enchaîne : test de disponibilité du serveur (message explicite si SonarQube est arrêté
ou si `.env.sonar` manque), `npm run coverage` (Vitest + v8, `coverage/lcov.info`),
normalisation des chemins lcov, puis le conteneur `sonarsource/sonar-scanner-cli`
(service `scanner` de `docker-compose.sonar.yml`) qui attend le résultat de la gate :
la commande échoue si la gate échoue.

Avant chaque PR vers `develop`, lancez `npm run sonar` et collez le statut de la gate
dans la description de la PR.

Les tests `tests/db` exigent la base locale démarrée (voir CLAUDE.md).
