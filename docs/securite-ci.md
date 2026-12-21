# Contrôles de sécurité automatiques (S12)

Chaque push et chaque PR passent par deux workflows GitHub Actions bloquants :

- `ci.yml` : `npm audit --audit-level=high` puis `npm run check`.
- `security.yml` :
  - **Semgrep** (OSS, sans jeton) : jeux `p/typescript`, `p/react`, `p/nextjs`,
    `p/owasp-top-ten`, `p/secrets` et règles maison `.semgrep.yml`. Bloquant sur
    sévérité `ERROR`. Les règles maison sont d'abord testées (`semgrep --test`).
  - **gitleaks** : recherche de secrets dans tout l'historique (`fetch-depth: 0`).

En local, le hook `.githooks/pre-commit` (activé par `npm run hooks`) lance gitleaks
sur les fichiers indexés : binaire `gitleaks` s'il est installé, sinon l'image Docker.

## Règles maison (`.semgrep.yml`)

| ID                                    | Interdit                                                              |
| ------------------------------------- | --------------------------------------------------------------------- |
| `dakar-no-dangerously-set-inner-html` | `dangerouslySetInnerHTML` (XSS)                                       |
| `dakar-no-sql-raw`                    | `sql.raw(...)` (injection SQL)                                        |
| `dakar-no-process-env-outside-env`    | `process.env` dans `src/` hors `src/env.ts` (STD-2)                   |
| `dakar-admin-action-requires-admin`   | fonction exportée de `src/app/actions/admin/**` sans `requireAdmin()` |

Exemples fautifs (`// ruleid:`) et corrects (`// ok:`) dans `.semgrep/tests/`. Le mode
test de Semgrep ne lit pas les `.tsx` : l'exemple JSX est en `.jsx` (la règle s'applique
bien aux `.tsx` en analyse normale).

## Lancer en local (Docker)

Sous Git Bash (Windows), préfixer par `MSYS_NO_PATHCONV=1` et remplacer `$PWD` par `$(pwd -W)`.

```sh
# Tests des règles maison
cd .semgrep/tests && for f in $(find src -type f); do
  docker run --rm -v "$PWD/../..:/src" -w /src/.semgrep/tests semgrep/semgrep \
    semgrep --test --metrics=off --config ../../.semgrep.yml "$f"; done; cd ../..

# Analyse complète (comme la CI)
docker run --rm -v "$PWD:/src" -w /src semgrep/semgrep semgrep scan --metrics=off \
  --error --severity ERROR --config p/typescript --config p/react --config p/nextjs \
  --config p/owasp-top-ten --config p/secrets --config .semgrep.yml \
  --exclude design --exclude .semgrep

# Secrets dans l'historique
docker run --rm -v "$PWD:/repo" -w /repo zricethezav/gitleaks:latest \
  git --redact --no-banner --config .gitleaks.toml
```

En local sous Windows, l'analyse Semgrep complète est lente (plusieurs minutes, à cause
du partage de fichiers Docker) ; en CI elle tient sous les 3 minutes.

## Faux positif

- **Semgrep** : commentaire sur la ligne concernée
  `// nosemgrep: <id-de-règle> — <raison>`. Sans raison, refusé en revue.
- **gitleaks** : exception la plus étroite possible dans `[allowlist]` de `.gitleaks.toml`
  (chemin ou motif), avec un commentaire qui l'explique. Exemple existant : les noms de
  clés localStorage `dd_*_vN`.

Ne jamais rendre un contrôle non bloquant. Un vrai secret poussé doit être révoqué :
le retirer de l'historique ne suffit pas.
