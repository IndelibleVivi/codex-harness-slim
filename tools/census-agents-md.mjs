#!/usr/bin/env node
import { lstatSync, readdirSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { pathToFileURL } from "node:url";

const instructionFiles = new Set(["AGENTS.md", "AGENTS.override.md"]);
const skippedDirectories = new Set([".git", "node_modules"]);

export function census(roots) {
  const seen = new Set();
  const files = [];
  const stack = roots.map((root) => path.resolve(root));
  while (stack.length) {
    const file = stack.pop();
    if (seen.has(file)) continue;
    seen.add(file);
    const stat = lstatSync(file);
    if (stat.isDirectory() && !skippedDirectories.has(path.basename(file))) {
      for (const entry of readdirSync(file)) stack.push(path.join(file, entry));
    } else if (stat.isFile() && instructionFiles.has(path.basename(file))) {
      files.push({ bytes: stat.size, path: path.relative(process.cwd(), file) });
    }
  }
  return files.sort((a, b) => b.bytes - a.bytes || a.path.localeCompare(b.path));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    const { values, positionals } = parseArgs({
      allowPositionals: true,
      options: { json: { type: "boolean" }, help: { type: "boolean" } },
    });
    if (values.help) {
      console.log("Usage: node tools/census-agents-md.mjs [ROOT ...] [--json]");
    } else {
      const files = census(positionals.length ? positionals : ["."]);
      if (values.json) console.log(JSON.stringify(files, null, 2));
      else for (const file of files) console.log(file.bytes + "\t" + file.path);
    }
  } catch (error) {
    console.error(error.code ? "Unable to complete census (" + error.code + ")." : error.message);
    process.exitCode = 1;
  }
}
