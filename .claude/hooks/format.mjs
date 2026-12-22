// PostToolUse (Edit|Write) : formate le fichier modifié avec Prettier.
import { execFileSync } from "node:child_process";

let input = "";
for await (const chunk of process.stdin) input += chunk;
const file = JSON.parse(input || "{}").tool_input?.file_path;

if (file) {
  try {
    execFileSync("npx", ["prettier", "--write", "--ignore-unknown", file], {
      stdio: "ignore",
      shell: process.platform === "win32",
    });
  } catch {
    // Fichier ignoré ou syntaxe invalide : `npm run check` le signalera.
  }
}
