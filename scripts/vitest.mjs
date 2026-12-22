// Lance Vitest depuis le chemin canonique du dépôt. Sous Windows, un dossier courant
// en « c:\ » (minuscule, ex. terminal d'IDE ou hook) fait charger Vitest deux fois :
// « Cannot read properties of undefined (reading 'config') ».
import { spawnSync } from "node:child_process";
import { realpathSync } from "node:fs";

const run = spawnSync("npx", ["vitest", ...process.argv.slice(2)], {
  cwd: realpathSync.native(process.cwd()),
  stdio: "inherit",
  shell: process.platform === "win32",
});
process.exit(run.status ?? 1);
