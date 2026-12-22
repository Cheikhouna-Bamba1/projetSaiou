// Stop : l'agent ne rend la main que si `npm run check` est vert.
// Au second essai (stop_hook_active), on laisse s'arrêter pour éviter une boucle infinie.
import { spawnSync } from "node:child_process";

let input = "";
for await (const chunk of process.stdin) input += chunk;
if (JSON.parse(input || "{}").stop_hook_active) process.exit(0);

const run = spawnSync("npm", ["run", "check"], {
  encoding: "utf8",
  shell: process.platform === "win32",
});
if (run.status !== 0) {
  process.stderr.write(
    `npm run check échoue : corrige avant de rendre la main.\n${(run.stdout + run.stderr).slice(-4000)}`,
  );
  process.exit(2);
}
