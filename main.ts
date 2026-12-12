// main.ts — deterministic packaging: copy game/ + screenshots/ to the output
// directory and write dossier.json with the scorer's caps. Node stdlib only.
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || "/output";

for (const part of ["game", "screenshots"]) {
  const src = join(here, part);
  if (!existsSync(src)) throw new Error("cannot package entry: " + part + "/ is missing beside main.ts (expected at " + src + ")");
}
mkdirSync(out, { recursive: true });
cpSync(join(here, "game"), join(out, "game"), { recursive: true });
cpSync(join(here, "screenshots"), join(out, "screenshots"), { recursive: true });

const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game: { max_files: 993, max_bytes: 50331648, path_max_bytes: 1000 }
});
writeFileSync(join(out, "dossier.json"), dossier);

const shots = readdirSync(join(out, "screenshots")).sort();
process.stdout.write("nine-regions: wrote game/, screenshots/ (" + shots.join(", ") + ") and dossier.json to " + out + "\n");
