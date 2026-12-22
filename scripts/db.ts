// Point d'entrée des scripts npm db:migrate, db:seed et db:reset.
import { runMigrations } from "@/db/migrate";
import { resetDatabase, seedWithAppRole } from "@/db/reset";

const commands: Record<string, () => Promise<void>> = {
  migrate: runMigrations,
  seed: seedWithAppRole,
  reset: resetDatabase,
};

const name = process.argv[2] ?? "";
const command = commands[name];
if (!command)
  throw new Error(`Commande inconnue : ${name} (migrate | seed | reset)`);

command().then(() => process.stdout.write(`db:${name} terminé.\n`));
