import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { drawPromptsInsertSql, impPairsInsertSql } from "../src/features/play/data/partyWordBank.ts";

const outDir = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(outDir, "party-draw-words.sql"), `${drawPromptsInsertSql()}\n`);
writeFileSync(join(outDir, "party-imp-pairs.sql"), `${impPairsInsertSql()}\n`);
