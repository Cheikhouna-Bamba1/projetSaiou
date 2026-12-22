import { z } from "zod";

// Seul fichier autorisé à lire process.env (voir tests/architecture.test.ts).
// Échoue au premier import si une variable est absente ou invalide.
// Clé de 32 octets encodée en base64 (openssl rand -base64 32).
const key32 = z
  .string()
  .refine((s) => Buffer.from(s, "base64").length === 32, "32 octets attendus");

const schema = z
  .object({
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    // Rôle app_rw : l'application ne se connecte jamais en superuser.
    DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
    // Rôle app_migrator : migrations et remise à zéro (scripts db:* seulement).
    MIGRATION_DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }).optional(),
    NEXT_PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),
    // Données personnelles (src/server/security/pii.ts) : chiffrement et empreinte, clés distinctes.
    PII_ENCRYPTION_KEY: key32.optional(),
    PII_ENCRYPTION_KEY_PREVIOUS: key32.optional(),
    PII_HASH_KEY: key32.optional(),
    // Posée par Next pendant `next build` : les clés ne sont exigées qu'au démarrage.
    NEXT_PHASE: z.string().optional(),
  })
  .superRefine((v, ctx) => {
    // Clés distinctes : une clé réutilisée affaiblit chiffrement et empreinte.
    const k = v.PII_ENCRYPTION_KEY;
    for (const name of ["PII_HASH_KEY", "PII_ENCRYPTION_KEY_PREVIOUS"] as const)
      if (k && v[name] === k)
        ctx.addIssue({ code: "custom", path: [name], message: "distincte" });
    // En production, le démarrage échoue sans les clés (pas pendant `next build`).
    if (v.NODE_ENV !== "production") return;
    if (v.NEXT_PHASE === "phase-production-build") return;
    for (const name of ["PII_ENCRYPTION_KEY", "PII_HASH_KEY"] as const)
      if (!v[name])
        ctx.addIssue({ code: "custom", path: [name], message: "obligatoire" });
  });

export type Env = z.infer<typeof schema>;

export function parseEnv(source: Record<string, string | undefined>): Env {
  // Une variable vide (ligne `NOM=` copiée de .env.example) compte comme absente.
  const defined = Object.fromEntries(
    Object.entries(source).filter(([, v]) => v !== ""),
  );
  const result = schema.safeParse(defined);
  if (!result.success) {
    const names = result.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`Variables d'environnement invalides : ${names}`);
  }
  return result.data;
}

export const env = parseEnv(process.env);
