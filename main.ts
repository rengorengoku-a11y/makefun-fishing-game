// main.ts — Tideglass Harbor hand-in program (Node 22).
// Copies game/ and screenshots/ into the output directory and writes
// dossier.json with buildDossier from vendor/makefun-game.ts.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.
//
//   node main.ts                          -> writes to /output
//   MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts

import { cpSync, mkdirSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR
  ? resolve(process.env.MAKEFUN_OUTPUT_DIR)
  : "/output";

// Dossier text cap from the competition rules: 163,840 UTF-8 bytes.
const CAPS = { text_max_bytes: 163840 };

function copyTree(name: string): void {
  const from = join(repoRoot, name);
  const to = join(outputDir, name);
  if (!existsSync(from)) throw new Error(`missing ${name}/ in repository`);
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });
}

async function main(): Promise<void> {
  mkdirSync(outputDir, { recursive: true });
  copyTree("game");
  copyTree("screenshots");
  const dossier = await buildDossier(repoRoot, CAPS);
  const bytes = dossier instanceof Uint8Array
    ? dossier
    : new TextEncoder().encode(String(dossier));
  writeFileSync(join(outputDir, "dossier.json"), bytes);
  console.log(
    `Tideglass Harbor — read the thrash (48 species, 8 spots): ` +
    `game/ + screenshots/ copied to ${outputDir}, ` +
    `dossier.json written (${bytes.length} bytes).`,
  );
}

main().catch((err) => {
  console.error("hand-in failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
