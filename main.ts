// STARWARD SURVEY — hand-in program.
// One job: copy game/ and screenshots/ from this repository into the
// output directory and write the dossier.json the judge reads, using
// the kit's buildDossier. Node standard library only; no network.

import { cp, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  DOSSIER_MAX_BYTES,
  GAME_PATH_MAX_BYTES,
  buildDossier,
  DossierError,
} from "./vendor/makefun-game.ts";
import type { DossierCaps } from "./vendor/makefun-game.ts";

// The sealed gate caps a dossier at 1.5 MiB; the library's own ceiling
// is larger, so enforce the gate's number here as well.
const GATE_DOSSIER_MAX_BYTES = 1572864;

const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  images_max: 4,
  image_max_bytes: 262144,
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: GAME_PATH_MAX_BYTES,
};

async function handIn() {
  const repoRoot = path.dirname(fileURLToPath(import.meta.url));
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

  await mkdir(outDir, { recursive: true });
  await cp(path.join(repoRoot, "game"), path.join(outDir, "game"), { recursive: true });
  await cp(path.join(repoRoot, "screenshots"), path.join(outDir, "screenshots"), { recursive: true });

  const dossier = await buildDossier(outDir, CAPS);
  if (dossier.length > GATE_DOSSIER_MAX_BYTES) {
    throw new DossierError(
      "dossier.json is " + dossier.length + " bytes, over the " + GATE_DOSSIER_MAX_BYTES + " allowed"
    );
  }
  if (dossier.length > DOSSIER_MAX_BYTES) {
    throw new DossierError(
      "dossier.json is " + dossier.length + " bytes, over the library ceiling " + DOSSIER_MAX_BYTES
    );
  }
  await writeFile(path.join(outDir, "dossier.json"), dossier);
  console.log("wrote " + path.join(outDir, "dossier.json") + " (" + dossier.length + " bytes)");
}

try {
  await handIn();
} catch (error) {
  if (error instanceof DossierError) {
    console.error(error.message);
    process.exit(1);
  }
  throw error;
}
