// Checks the join golden's table against itself and against the phase base.
//
//   node 109-golden.mjs halves    the unsampled half equals the sampled half, cell for cell (exit 0 only then)
//   node 109-golden.mjs retained  the kept 48 rows equal the base's sampled half, byte for byte (exit 0 only then)
//
// Run from the repo root. A row is `  { id: "<id>",` and the indented lines under it, its expected literal.
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const GOLDEN = "packages/devtools/test/model/Gates.join.characterisation.test.ts";
const here = dirname(fileURLToPath(import.meta.url));

const rowsOf = (text) => {
  const from = text.indexOf("const TABLE");
  if (from < 0) throw new Error("no TABLE in the golden");
  const table = text.slice(from, text.indexOf("\n];", from) + 1);
  return [...table.matchAll(/^  \{ id: "([^"]+)",\n((?:    .*\n?)+)/gm)].map((m) => ({ id: m[1], expected: m[2] }));
};

const mode = process.argv[2];

if (mode === "halves") {
  const rows = rowsOf(readFileSync(GOLDEN, "utf8"));
  if (rows.length !== 96) {
    console.log(`rows ${rows.length}, expected 96`);
    process.exit(1);
  }
  const byId = new Map(rows.map((r) => [r.id, r]));
  let same = 0;
  const differing = [];
  for (const row of rows.filter((r) => r.id.endsWith(" poll=unsampled"))) {
    const twin = byId.get(row.id.replace(/ poll=unsampled$/, " poll=sampled"));
    if (twin === undefined) {
      console.log(`no sampled twin for ${row.id}`);
      process.exit(1);
    }
    if (twin.expected === row.expected) same += 1;
    else differing.push(row.id);
  }
  console.log(`rows ${rows.length} same ${same} diff ${differing.length}`);
  for (const id of differing) console.log(`  ${id}`);
  process.exit(differing.length === 0 ? 0 : 1);
} else if (mode === "retained") {
  const { phase_base: base } = JSON.parse(readFileSync(join(here, "109-mutation-base.json"), "utf8"));
  const kept = rowsOf(execFileSync("git", ["show", `${base}:${GOLDEN}`], { encoding: "utf8" }))
    .filter((r) => r.id.endsWith(" poll=sampled"))
    .map((r) => ({ id: r.id.replace(/ poll=sampled$/, ""), expected: r.expected }));
  const now = rowsOf(readFileSync(GOLDEN, "utf8"));
  console.log(`kept ${kept.length} now ${now.length}`);
  if (now.length !== 48 || kept.length !== 48) process.exit(1);
  for (let i = 0; i < kept.length; i++) {
    if (now[i].id !== kept[i].id || now[i].expected !== kept[i].expected) {
      console.log(`first mismatch at ${i}: ${kept[i].id}`);
      process.exit(1);
    }
  }
  process.exit(0);
} else {
  console.log("usage: halves | retained");
  process.exit(2);
}
