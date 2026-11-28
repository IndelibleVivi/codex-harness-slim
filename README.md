# Codex Harness Slim

[简体中文](README.zh-CN.md)

Measure the instruction overhead in a Codex session before deciding what to shorten. Codex supplies base instructions, project guidance, a skills directory, and application context alongside a request. The size of each layer and its role in the workflow help decide where to make a change.

The method guide compares two hands-on Codex captures from October and November 2026. It shows which optional sections were present, where the client sent the base, and which layers you can shorten through config, instruction files, or a Router you control. The two tools read local files and require no API key or additional Node packages. [Method guide](docs/method.md)

The built-in instructions reference follows the November 28 capture heading by heading and gives a check for each kind of edit. [Built-in instructions reference](docs/builtin-instructions.md)

## Try the tools

Use Node.js 22 or later. From the repository root, run the ledger on the supplied synthetic rollout.

```sh
node tools/capture-ledger.mjs fixtures/synthetic-rollout.jsonl --turn 2 --simulate --denylist demo:
```

The example records two turns. For the second turn, the preview removes 54 UTF-16 code units from the base and 103 from the app-context message. The latter includes the example plugin recommendation and the selected skill entry. The skills directory is already part of that app-context message.

To measure your own files, replace the sample path and use your own prefixes for any optional preview.

```sh
node tools/capture-ledger.mjs path/to/rollout.jsonl --turn 1 --json
node tools/census-agents-md.mjs path/to/project
node --test
```

- **Rollout ledger.** Choose a one-based recorded turn with `--turn`. The default is the last recorded turn. Reports contain counts and sizes in UTF-16 code units and UTF-8 bytes. `--simulate` previews selected base sections, plugin recommendations, and any explicitly supplied skill prefixes. Repeat `--denylist PREFIX` to include several prefixes.
- **Instruction-file census.** Ranks `AGENTS.md` and `AGENTS.override.md` by bytes on disk. The output includes paths relative to the current directory. Review those paths before sharing a report.
- **Evidence boundary.** The ledger recognizes selected records and reports the latest recognized blocks at each turn checkpoint. Use an outbound request measurement to establish the actual transmitted size, and provider usage to measure tokens or cache effects.

Use the [method guide](docs/method.md) to choose changes and verify their effect. The public tools and their documentation are maintained in this repository. See [NOTICE](NOTICE) for provenance and license scope.
