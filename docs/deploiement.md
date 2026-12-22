# Déploiement

L'image est construite par le [Dockerfile](../Dockerfile) (Next.js `standalone`, Node 22,
utilisateur `node`, `HEALTHCHECK` sur `/api/health`). La production (#376) réutilise la
même image.

## Préproduction (Coolify)

But : chaque fusion dans `develop` est en ligne sur la préproduction en moins de
10 minutes, sans action manuelle, derrière une authentification.

### 1. Base PostgreSQL 18 de préproduction

1. Coolify > projet Dakar Dress > environnement `preprod` > **+ New** > Database >
   PostgreSQL, image `postgres:18`.
2. **Ne pas** cocher « Make it publicly available » : la base reste sur le réseau
   interne Docker de Coolify, aucun port exposé.
3. Créer les rôles une fois (Terminal de la base dans Coolify, en superuser), avec des
   mots de passe générés et gardés dans le gestionnaire de mots de passe :
   coller le contenu de [scripts/db-roles.sql](../scripts/db-roles.sql) dans
   `psql -U postgres -d <base> -v ON_ERROR_STOP=1 -v migrator_password=... -v rw_password=...`.

### 2. Application `dakar-dress-preprod`

1. **+ New** > Application > dépôt GitHub `projetSaiou`, branche **`develop`**,
   Build Pack **Dockerfile**, port **3000**.
2. **Automatic Deployment** activé (webhook GitHub) : chaque push sur `develop` déploie.
3. **Pre-deployment command** : `node scripts/db.mjs migrate`
   (migrations avec le rôle `app_migrator`). Si elle échoue, Coolify arrête le
   déploiement et **la version précédente reste en ligne**.
4. Healthcheck : Coolify lit le `HEALTHCHECK` de l'image (`/api/health` : `SELECT 1` en
   2 s au plus, 200 `{ "ok": true }` ou 503 `{ "ok": false }`). Un conteneur qui ne
   devient pas sain n'est pas mis en service.
5. Données de démonstration (une fois, Terminal de l'application) :
   `NODE_ENV=development node scripts/db.mjs seed`
   (le seed n'ajoute le catalogue de démonstration qu'hors `production`).

### 3. Variables d'environnement (noms seulement)

Saisies dans Coolify > Environment Variables, **jamais** dans le dépôt ni dans l'image.
Liste de référence : [.env.example](../.env.example).

| Variable                 | Préproduction                                       |
| ------------------------ | --------------------------------------------------- |
| `DATABASE_URL`           | rôle `app_rw`, hôte interne de la base Coolify      |
| `MIGRATION_DATABASE_URL` | rôle `app_migrator` (pré-déploiement)               |
| `NEXT_PUBLIC_SITE_URL`   | URL HTTPS de la préproduction                       |
| `PII_ENCRYPTION_KEY`     | 32 octets base64, propre à la préprod (#396)        |
| `PII_HASH_KEY`           | 32 octets base64, distincte de la précédente (#396) |
| `PAYDUNYA_MODE`          | **`test`** uniquement (jamais `live` en préprod)    |

`NODE_ENV=production` est fixé dans l'image. Les clés PayDunya de test arriveront avec
le paiement (#375) ; elles iront aussi dans Coolify.

### 4. Domaine, HTTPS et accès protégé

1. Domaine de préproduction (ex. `preprod.<domaine>`) dans **Domains** ; Coolify obtient
   le certificat Let's Encrypt.
2. **Authentification HTTP Basic** (Traefik) : générer l'entrée avec
   `htpasswd -nbB <utilisateur> <mot de passe>`, puis dans **Container Labels** ajouter
   (en doublant chaque `$` du hash en `$$`) :

   ```
   traefik.http.middlewares.dd-preprod-auth.basicauth.users=<utilisateur>:<hash>
   traefik.http.middlewares.dd-preprod-noindex.headers.customresponseheaders.X-Robots-Tag=noindex, nofollow
   traefik.http.routers.<routeur https de l'app>.middlewares=dd-preprod-auth,dd-preprod-noindex
   ```

   Le nom du routeur est visible dans les labels générés par Coolify.

3. Vérifier : sans identifiants, `curl -I https://preprod.<domaine>` répond **401** ; avec
   identifiants, 200 et l'en-tête `X-Robots-Tag: noindex, nofollow`.

### 5. Recette

- Fusion dans `develop` → déploiement visible dans Coolify > Deployments, en ligne en
  moins de 10 minutes.
- `https://preprod.<domaine>/api/health` (avec identifiants) → `{ "ok": true }`.
- Données de démonstration uniquement : aucune donnée réelle de client en préproduction.

### Construire et vérifier l'image en local

```sh
docker build -t dakar-dress .
docker image ls dakar-dress          # < 300 Mo
docker run --rm --entrypoint whoami dakar-dress   # node
```
