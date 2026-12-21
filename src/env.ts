import { z } from "zod";

// Seul fichier autorisé à lire process.env (voir tests/architecture.test.ts).
// Échoue au premier import si une variable est absente ou invalide.
const schema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  // Rôle app_rw : l'application ne se connecte jamais en superuser.
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  // Rôle app_migrator : migrations et remise à zéro (scripts db:* seulement).
  MIGRATION_DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }).optional(),
  NEXT_PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),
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
