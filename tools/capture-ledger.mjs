#!/usr/bin/env node
import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";
import { parseArgs } from "node:util";
import { pathToFileURL } from "node:url";

import { previewBase, previewContext, skillsCount, taggedBlock } from "../src/preview-slim.mjs";

const updatePrefix =
  "<model_instructions>\nThe following instructions replace the previous base instructions:\n\n";
const updateSuffix = "\n</model_instructions>";

function readMessage(payload, state) {
  if (payload?.type !== "message" || !Array.isArray(payload.content)) return;
  const text = payload.content.map((part) => typeof part?.text === "string" ? part.text : "").join("\n");
  if (payload.role === "user" && text.startsWith("# AGENTS.md instructions") &&
      taggedBlock(text, "INSTRUCTIONS")) {
    state.projectInstructions = text;
  }
  if (payload.role !== "developer") return;
  if (text.startsWith(updatePrefix) && text.endsWith(updateSuffix)) {
    state.base = text.slice(updatePrefix.length, -updateSuffix.length);
    return;
  }
  if (taggedBlock(text, "app-context")) state.appContext = text;
  const skills = taggedBlock(text, "skills_instructions");
  if (skills?.body.split("\n").includes("### Available skills")) {
    state.skillsDirectory = text.slice(skills.start, skills.end);
    state.skillsMessage = text;
  }
}

function sizes(text) {
  return text === null ? null : { utf16Units: text.length, utf8Bytes: Buffer.byteLength(text) };
}

function reduction(before, after) {
  return {
    utf16Units: before.length - after.length,
    utf8Bytes: Buffer.byteLength(before) - Buffer.byteLength(after),
  };
}

export async function measureRollout(file, { turn, simulate = false, denylist = [] } = {}) {
  const state = { base: null, appContext: null, projectInstructions: null, skillsDirectory: null, skillsMessage: null };
  let snapshots = 0;
  let malformedLines = 0;
  let selected;
  const stream = createReadStream(file, { encoding: "utf8" });
  for await (const line of createInterface({ input: stream, crlfDelay: Infinity })) {
    if (!line.trim()) continue;
    let record;
    try {
      record = JSON.parse(line);
    } catch {
      malformedLines++;
      continue;
    }

    const payload = record?.payload;
    switch (record?.type) {
      case "session_meta":
        if (typeof payload?.base_instructions?.text === "string") state.base = payload.base_instructions.text;
        break;
      case "response_item":
        readMessage(payload, state);
        break;
      case "turn_context":
        snapshots++;
        if (turn === undefined || turn === snapshots) selected = { ...state, turn: snapshots };
        break;
    }
  }
  if (!selected) throw new Error(snapshots ? "Requested snapshot was not recorded." : "No turn_context snapshots found.");

  const { base, appContext, projectInstructions, skillsDirectory, skillsMessage } = selected;
  const skillsInAppContext = skillsMessage !== null && skillsMessage === appContext;
  const report = {
    turn: selected.turn,
    snapshots,
    malformedLines,
    blocks: { base: sizes(base), appContext: sizes(appContext), projectInstructions: sizes(projectInstructions), skillsDirectory: sizes(skillsDirectory) },
    skills: skillsDirectory === null ? null : {
      entries: skillsCount(taggedBlock(skillsDirectory, "skills_instructions")),
      embeddedInAppContext: skillsInAppContext,
    },
  };

  if (simulate) {
    report.preview = {
      base: base === null ? null : reduction(base, previewBase(base)),
      appContext: appContext === null ? null : reduction(appContext, previewContext(
        appContext, skillsInAppContext ? denylist : [],
      )),
      separateSkillsDirectory: skillsDirectory === null || skillsInAppContext
        ? null
        : reduction(skillsDirectory, previewContext(skillsDirectory, denylist)),
    };
  }
  return report;
}

function render(report) {
  const lines = [
    "Recorded turn " + report.turn + " of " + report.snapshots,
    "Malformed JSON lines skipped: " + report.malformedLines,
    "",
    "Block                  UTF-16 units  UTF-8 bytes",
  ];
  for (const [name, size] of Object.entries(report.blocks)) {
    lines.push(name.padEnd(23) + String(size?.utf16Units ?? "—").padStart(12) +
      String(size?.utf8Bytes ?? "—").padStart(13));
  }
  if (report.skills) {
    lines.push("Skills entries: " + report.skills.entries +
      (report.skills.embeddedInAppContext ? " (inside appContext)" : " (separate listing)"));
  }
  if (report.preview) {
    lines.push("", "Preview reductions (UTF-16 units / UTF-8 bytes)");
    for (const [name, size] of Object.entries(report.preview)) {
      if (size) lines.push(name + "  " + size.utf16Units + " / " + size.utf8Bytes);
    }
  }
  return lines.join("\n");
}

const usage = "Usage: node tools/capture-ledger.mjs <rollout.jsonl> [--turn N] [--json] [--simulate] [--denylist PREFIX]";
async function main(args) {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      turn: { type: "string" },
      json: { type: "boolean" },
      simulate: { type: "boolean" },
      denylist: { type: "string", multiple: true },
      help: { type: "boolean" },
    },
  });
  if (values.help) {
    console.log(usage);
    return;
  }

  const turn = values.turn === undefined ? undefined : Number(values.turn);
  if (positionals.length !== 1 || (turn !== undefined && (!Number.isSafeInteger(turn) || turn < 1))) {
    throw new Error(usage);
  }
  if (values.denylist && (!values.simulate || values.denylist.some((prefix) => !prefix.trim()))) {
    throw new Error("--denylist requires --simulate and nonempty prefixes.");
  }
  const report = await measureRollout(positionals[0], {
    turn,
    simulate: values.simulate,
    denylist: values.denylist?.map((prefix) => prefix.trim()),
  });
  console.log(values.json ? JSON.stringify(report, null, 2) : render(report));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    await main(process.argv.slice(2));
  } catch (error) {
    console.error(error.code ? "Unable to read rollout or arguments (" + error.code + ")." : error.message);
    process.exitCode = 1;
  }
}
