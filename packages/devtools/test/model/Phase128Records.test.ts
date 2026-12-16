/**
 * DVVER-04 and DVVER-05's records: the UI review's ledger closes every finding, and the website names the surfaces the
 * phase documents (presets, island, CLI, MCP server).
 *
 * The review and the pages are prose, so this pins the two facts a later edit could silently undo: a ledger row left
 * open, and a page that stops naming its surface.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(import.meta.dirname, "../../../..");
const read = (path: string): string => readFileSync(resolve(root, path), "utf8");

describe("phase 128's records", () => {
  it("every row of the UI ledger is fixed, recorded with a reason or resolved, and none is open", () => {
    const rows = read(".planning/phases/QD-128-verification/128-ui-ledger.md")
      .split("\n")
      .filter((line) => /^\| L-\d+ /.test(line))
      .map((line) => line.split("|").map((cell) => cell.trim()));
    expect(rows.length).toBeGreaterThanOrEqual(139);
    const statuses = rows.map((cells) => cells[5] ?? "");
    expect(statuses.filter((status) => !/^(fixed|recorded|resolved)\b/.test(status))).toEqual([]);
  });

  it.each([
    ["apps/website/src/content/docs/docs/packages/devtools.md", /preset/i],
    ["apps/website/src/content/docs/docs/packages/devtools-ui.md", /shadow root/i],
    ["apps/website/src/content/docs/docs/packages/cli.md", /qadi mcp/],
  ])("the website page %s still names its surface", (path, surface) => {
    expect(read(path)).toMatch(surface);
  });
});
