import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { previewBase, previewContext } from "../src/preview-slim.mjs";
import { measureRollout } from "../tools/capture-ledger.mjs";
import { census } from "../tools/census-agents-md.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const fixture = path.join(root, "fixtures", "synthetic-rollout.jsonl");

function temporary(t) {
  const dir = mkdtempSync(path.join(os.tmpdir(), "slim-public-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test("each position gets its own recorded base and recognizes the embedded listing", async () => {
  const first = await measureRollout(fixture, { turn: 1 });
  const second = await measureRollout(fixture, { simulate: true, denylist: ["demo:"] });
  assert.equal(first.blocks.base.utf16Units, 138);
  assert.equal(second.turn, 2);
  assert.equal(second.snapshots, 2);
  assert.deepEqual(second.blocks.base, { utf16Units: 151, utf8Bytes: 151 });
  assert.deepEqual(second.blocks.projectInstructions, { utf16Units: 105, utf8Bytes: 115 });
  assert.deepEqual(second.skills, { entries: 2, embeddedInAppContext: true });
  assert.deepEqual(second.preview, {
    base: { utf16Units: 54, utf8Bytes: 54 },
    appContext: { utf16Units: 103, utf8Bytes: 103 },
    separateSkillsDirectory: null,
  });
  await assert.rejects(measureRollout(fixture, { turn: 3 }), /not recorded/);
});

test("an incremental skills notice leaves the last complete listing available", async (t) => {
  const file = path.join(temporary(t), "local.jsonl");
  const message = (text) => ({
    type: "response_item",
    payload: { type: "message", role: "developer", content: [{ type: "input_text", text }] },
  });
  const records = [
    message("<skills_instructions>\n### Available skills\n- demo:one: Example\n</skills_instructions>"),
    { type: "turn_context" },
    message("<skills_instructions>One entry changed.</skills_instructions>"),
    { type: "turn_context" },
  ];
  writeFileSync(file, records.map((record) => JSON.stringify(record)).join("\n") + "\n{");
  const report = await measureRollout(file, { simulate: true, denylist: ["demo:"] });
  assert.equal(report.malformedLines, 1);
  assert.equal(report.blocks.appContext, null);
  assert.deepEqual(report.skills, { entries: 1, embeddedInAppContext: false });
  assert.deepEqual(report.preview.separateSkillsDirectory, { utf16Units: 20, utf8Bytes: 20 });
});

test("preview removes exact sections and preserves everything outside the selected blocks", () => {
  assert.equal(previewBase("# A\nOne\n### Visualizations\nExample\n## B\nTwo"), "# A\nOne\n## B\nTwo");
  const drift = "# A\n### Visualizations for this task\nExample\n## B\nTwo";
  assert.equal(previewBase(drift), drift);
  const prefix = "Keep\n\n\nthese blank lines.";
  const text = prefix + "<skills_instructions>\n### Available skills\n- demo:one: Example\n## Other\n- demo:one: Keep\n</skills_instructions>";
  assert.equal(previewContext(text, ["absent:"]), text);
  assert.equal(previewContext(text, ["demo:"]), text.replace("- demo:one: Example\n", ""));
  const incomplete = prefix + "<recommended_plugins>Mismatched tag";
  assert.equal(previewContext(incomplete), incomplete);
});

test("both public report formats contain statistics only", () => {
  for (const extra of [[], ["--json"]]) {
    const result = spawnSync(process.execPath, ["tools/capture-ledger.mjs", fixture, "--simulate", "--denylist", "demo:", ...extra], {
      cwd: root,
      encoding: "utf8",
    });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /103/);
    assert.doesNotMatch(result.stdout, /Example user request|Example advertisement|example-project|demo:charts|synthetic-rollout|保留|保持/);
  }
});

test("census sizes instruction files in bytes and skips dependencies and Git metadata", (t) => {
  const dir = temporary(t);
  for (const subdir of [".git", "node_modules", "src"]) mkdirSync(path.join(dir, subdir));
  writeFileSync(path.join(dir, "AGENTS.md"), "é\n");
  writeFileSync(path.join(dir, "src", "AGENTS.override.md"), "A longer file\n");
  writeFileSync(path.join(dir, "node_modules", "AGENTS.md"), "Dependency instructions.");
  writeFileSync(path.join(dir, ".git", "AGENTS.md"), "Git metadata.");
  assert.deepEqual(census([dir, path.join(dir, "src")]).map((file) => file.bytes), [14, 3]);
  assert.deepEqual(census([path.join(dir, "src", "AGENTS.override.md")]).map((file) => file.bytes), [14]);
});
