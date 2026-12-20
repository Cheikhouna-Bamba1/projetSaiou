# Dakar Dress — Socle autonome (tâches d'Ahmadou Bamba Diop)

Ce projet Next.js est **100 % autonome** : il permet d'exécuter, tester et développer les 31 tâches d'Ahmadou Bamba Diop sans attendre les tickets d'infrastructure ou d'intégration de Mamadou Saliou Diallo (`#357`, `#358`, `#359`, `#368`, `#375`, `#380`).

## Démarrage rapide

```bash
npm install
npm run check   # TypeScript (tsc --noEmit) + tests unitaires Vitest
npm run build   # Build de production Next.js
npm run dev     # Serveur local sur http://localhost:3000
```

## Découplage par adaptateurs (`src/lib/adapters/`)

| Dépendance externe (Mamadou Saliou Diallo) | Adaptateur autonome utilisé ici | Tâches débloquées |
| :--- | :--- | :--- |
| `#358` Schéma PostgreSQL / Drizzle | `src/lib/store/memory-store.ts` (seed complet + réservation atomique) | `#360`–`#367`, `#369`–`#374`, `#390`–`#393` |
| `#368` Better Auth + 2FA Google Authenticator | `src/lib/adapters/auth.ts` (`StandaloneAuthAdapter`) | `#389`, `#395`, `#369`–`#372` |
| `#375` Compte marchand PayDunya | `src/lib/adapters/payment.ts` (`MockPayDunyaAdapter`) | `#364`, `#366`, `#373`, `#374` |
| Secrets Cloudinary en production | `src/lib/adapters/media.ts` (`MockMediaAdapter`) | `#369` |
| Bot Telegram / ZAIX | `src/lib/adapters/notifications.ts` (`LocalNotificationAdapter`) | `#384` |
| GlitchTip auto-hébergé | `src/lib/adapters/logger.ts` (`logStructured` avec masquage PII) | `#403` |

## Pages & API déjà prêtes

- `/` — Accueil Homme / Femme (`#360`)
- `/catalogue` — Catalogue avec filtre `?univers=homme|femme` (`#361`)
- `/produits/[slug]` — Fiche produit et variantes couleur × taille (`#362`)
- `/suivi` — Suivi de commande sans compte (`#367`)
- `/admin` — Back-office avec session autonome (`#389`, `#395`)
- `POST /api/orders/quote` — Devis serveur, promos et livraison (`#364`)
- `POST /api/payments/paydunya/ipn` — Callback IPN idempotent (`#373`)
- `GET /api/health` — État du socle
