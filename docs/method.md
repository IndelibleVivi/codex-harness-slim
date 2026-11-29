# Measure before you slim a Codex harness

[简体中文](method.zh-CN.md) · [Repository home](../README.md)

A Codex request can carry a model base, application and execution context, a skills directory, local instructions, and conversation history. Start by finding who supplies a block and what loads it. That tells you which file, setting, or request field can change it.

The later November 28 capture has a section-by-section map with edit and retest guidance. [Built-in instructions reference](builtin-instructions.md)

## Two Codex captures

We recorded the base from each client's rollout and replayed the same optional-section rule against both. Sizes are JavaScript string lengths in UTF-16 code units.

| Capture | Bundled CLI version from `session_meta` | Base before → after replay | Sections removed in replay |
| --- | --- | ---: | --- |
| 2026-10-13 | `0.162.0-alpha.17.2` | 21,769 → 20,036 (−1,733) | `Writing PR descriptions` and `Visualizations` |
| 2026-11-24 | `0.167.0-alpha.4.1` | 27,750 → 26,788 (−962) | `Visualizations` |

The October base included permission and autonomy guidance, writing and PR guidance, commentary and final-answer rules, formatting and visualization, and directions for using skills and apps. The November base was 5,981 code units larger. It added distinct sections called `Completing the user's task`, `Frontend Design Guidance`, and `Coding Style`. The `Personality` section also contained commentary and final-answer rules. Shortening writing guidance in that version meant editing within the section so those rules could still apply.

The PR-description heading was absent from the November capture, so its rule removed zero text there. We chose the PR-description and visualization sections for this replay because each governs a specific output workflow. A repo with a PR template can point to it when a task calls for a PR. A workflow with its own visualization instructions can load them when a task calls for a visual. The rest of the base stayed in place in both replays. Each row describes the base observed with that client and model catalog on that date.

Both captures also carried developer app context with skill entries and plugin recommendations, and user-role messages containing the effective `AGENTS.md` guidance and working environment. The application assembled those messages. The text it gathered could come from OpenAI, an installed plugin, or the workspace operator. The role alone gives you little information about where to make a lasting edit.

## Where to make each change

The configuration keys below follow the linked Codex reference. Check the settings available in your build when working from an older capture.

| Layer | Who provides it and how it appears | Where to make a change |
| --- | --- | --- |
| **Model base** | Codex supplies a built-in base for the selected model. In the rollout, look for `session_meta.payload.base_instructions.text` and later model instruction updates. | `model_instructions_file` in Codex config replaces the built-in base as a whole. For a small experiment through a Router you control, preview one exact optional section and match the recorded base before touching the outbound request. Keep permission, tool-use, and continuation behavior intact. [Configuration reference](https://learn.chatgpt.com/docs/config-file/config-reference) |
| **App and execution context** | The client supplies UI, workspace, and execution facts. In both captures, `<app-context>` carried the skills directory and `<recommended_plugins>`. The working directory and shell appeared in a separate user-role `<environment_context>` message. | Change the actual workspace or capability through its client setting. In a Router experiment, treat the recommendation block as a separate candidate. Keep active tool bindings, sandbox and approval context, and the workspace facts the task uses. |
| **Skills directory and skill body** | Codex assembles a directory from available skills. The name and description are discovery text. The full `SKILL.md` is loaded when the skill is used. | Shorten the description in the skill you maintain. Use `[[skills.config]]` with a name or path and `enabled = false` when the capability can be disabled for that setup. A prefix filter in the offline preview only affects listing text. [Build skills](https://learn.chatgpt.com/docs/build-skills), [Configuration reference](https://learn.chatgpt.com/docs/config-file/config-reference) |
| **Tool and MCP definitions** | The client, plugins, and configured MCP servers supply tool definitions. A workflow can discover tools and skills through different surfaces. | For a configured server, limit its exposed tools with `mcp_servers.<id>.enabled_tools` or `disabled_tools`, or disable the server if the workflow can do without it. Check tool availability in a fresh session so an intentional reduction is visible. [Configuration reference](https://learn.chatgpt.com/docs/config-file/config-reference) |
| **Global and project instructions** | The operator or repo authors write the instruction files. Codex loads a global file from `CODEX_HOME`, then walks from the project root toward the working directory. It checks `AGENTS.override.md` before `AGENTS.md` at each level. | Run the file census, then follow the effective chain for the task. Keep common rules in the global file, put repo-specific contracts at their scope, and link rare procedures from the rule that triggers them. Codex limits the project instruction chain with `project_doc_max_bytes` (32 KiB by default). Check the effective prompt after editing. [AGENTS.md discovery guide](https://learn.chatgpt.com/docs/agent-configuration/agents-md) |
| **Additional instructions and hooks** | Codex can add `developer_instructions` from config and context from hooks such as `SessionStart`. | Edit the setting or the hook that produces `additionalContext`. Keep the facts needed at that event in the injected text and put detailed procedures in a file the workflow can read on demand. [Configuration reference](https://learn.chatgpt.com/docs/config-file/config-reference), [Hooks](https://learn.chatgpt.com/docs/hooks) |
| **Task and conversation state** | The user's messages, prior turns, tool results, and any continuation state grow with the work. | Trim repetitive material at the source, such as requesting a bounded log excerpt. Use a fresh chat for an independent task and verify compaction or resumption separately when continuity is part of the workflow. |

For example, a repo-wide rule can say, “Before changing a migration, read `docs/migrations.md` and run its verification steps.” The guide can hold the procedure and commands. A skill description can state when the model should use that skill, with the actual procedure in the body. Test that the model can still find and use both when a task activates them.

## Where the base was on the wire

The first transport transform expected a top-level `instructions` field. In a loopback test using the Desktop-bundled CLI `0.171.0-alpha.13.2`, the client sent the 27,750-unit base as a standalone `developer` message inside `input`. The top-level field was absent. The Router removed a test plugin recommendation and the loopback upstream received the full base. A positive control carrying the same base in top-level `instructions` reached the upstream at 26,788.

The Router change checked the full standalone text against the selected model's catalog base before editing it. The next loopback run reached 26,788 through the actual developer-message path, with user text preserved. A catalog refresh during a resumed chat exposed one more shape. The new base arrived inside a `<model_instructions>` wrapper. The transform selected the latest developer item whose full base text matched the catalog and kept the update wrapper intact. In a later resumed live request, that base went from 25,933 to 25,141 code units and the upstream returned HTTP 200.

The base and app-context changes need independent measurements. A recorded base-size delta establishes that the transform reached the intended text. A successful response establishes that the request was accepted.

## Try a one-character base

`model_instructions_file` gives the client a full replacement for its model base. A file containing a single ASCII `.` without a newline is a useful lower-bound control. This exercises the file-based replacement path. The section preview above exercises individual cuts. [Codex configuration reference](https://learn.chatgpt.com/docs/config-file/config-reference)

We ran the four cases below with Desktop-bundled CLI `0.171.0-alpha.13.2`, model `gpt-5.3-codex`, and a local Responses capture endpoint. Sizes are UTF-16 code units.

| Case | Observed at the capture endpoint |
| --- | --- |
| Built-in base | A 16,979-unit base in a standalone `developer` item. |
| A single `.` | A one-unit `developer` item containing exactly `.`. The request still contained two other developer items and nine tool definitions. |
| Empty file | Zero requests. The CLI reported `model instructions file is empty`. |
| Whitespace only | Zero requests, with the same error. |

The one-unit measurement is for the client-supplied base. App context, tool schemas, user text, and project instructions have their own paths into the request. The loopback verifies serialization. To evaluate a shorter base for everyday work, compare it on tasks that exercise completion, verification, and resumption.

### Reproduce on loopback

Use Node.js 22 or later and the Codex CLI build you want to check. In one terminal, start a listener that prints sizes and counts. It returns HTTP 400 after capturing the request, so there is no model response to process.

```sh
node --input-type=module - <<'JS'
import { createServer } from "node:http";
import { text } from "node:stream/consumers";

createServer(async (request, response) => {
  if (request.method !== "POST" || request.url !== "/v1/responses") {
    response.writeHead(404).end();
    return;
  }
  const body = JSON.parse(await text(request));
  const developerText = (body.input ?? [])
    .filter((item) => item.role === "developer")
    .flatMap((item) => item.content ?? [])
    .flatMap((part) => typeof part.text === "string" ? [part.text] : []);
  console.log(JSON.stringify({
    instructionsUnits: body.instructions?.length ?? null,
    developerUnits: developerText.map((chunk) => chunk.length),
    dot: body.instructions === "." || developerText.includes("."),
    toolCount: (body.tools ?? []).length,
  }));
  response.writeHead(400, { "Content-Type": "application/json" });
  response.end(JSON.stringify({ error: { message: "Loopback capture complete" } }));
}).listen(8789, "127.0.0.1", () => console.log("Listening on 127.0.0.1:8789"));
JS
```

Wait for `Listening on 127.0.0.1:8789`. In another terminal, run the four cases with a separate temporary Codex home for each. Set `CODEX_PROBE_BIN` to the exact CLI executable if it is outside your `PATH`.

```sh
(
  probe_dir=$(mktemp -d) || exit 1
  mkdir "$probe_dir/workspace" || exit 1
  printf "%s" "." > "$probe_dir/dot.md"
  : > "$probe_dir/empty.md"
  printf " \n" > "$probe_dir/blank.md"

  run_probe() {
    probe_case=$1
    shift
    mkdir "$probe_dir/$probe_case" || return 1
    printf "\n%s\n" "$probe_case"
    env -i PATH="$PATH" CODEX_HOME="$probe_dir/$probe_case" \
      "${CODEX_PROBE_BIN:-codex}" exec --cd "$probe_dir/workspace" \
      --ephemeral --ignore-user-config --ignore-rules --skip-git-repo-check \
      --sandbox read-only --json -m gpt-5.3-codex \
      -c 'cli_auth_credentials_store="file"' \
      -c 'model_provider="probe"' \
      -c 'model_providers.probe={name="Loopback",base_url="http://127.0.0.1:8789/v1",wire_api="responses",supports_websockets=false,request_max_retries=0,stream_max_retries=0}' \
      "$@" 'Reply with the word sample.'
  }

  run_probe builtin || :
  run_probe dot -c "model_instructions_file=\"$probe_dir/dot.md\"" || :
  run_probe empty -c "model_instructions_file=\"$probe_dir/empty.md\"" || :
  run_probe blank -c "model_instructions_file=\"$probe_dir/blank.md\"" || :
)
```

`builtin` and `dot` should reach the listener, with `dot: true` and a `1` in `developerUnits` for the second request on the tested build. Its HTTP error is the listener's deliberate stop. `empty` and `blank` should fail before reaching it. Stop the listener with Ctrl+C.

## Reproduce the measurement on your setup

1. **Record a baseline.** Hold the model, client build, workspace, and task shape steady. Run the ledger against a recorded rollout for a fresh turn and a resumed turn. The ledger reports the latest recognized blocks at the selected `turn_context` checkpoint. If the skills directory is embedded, its size is part of app context. Hooks, tool definitions, and other records may add request context beyond the reported blocks.
2. **Choose one candidate.** Use the file census for instruction files or `--simulate` for the two base headings, the recommendation block, and explicitly selected skill prefixes. Compare the before/after sizes and run a task that uses any guidance you moved. For a base heading, inspect the whole span up to the next recognized heading. Repeat that inspection when the client or catalog changes.
3. **Check outbound behavior if you run an integration.** Replay a synthetic request through the real path to a loopback upstream and inspect the fields before making a live comparison. Cover a matching base, a near miss, an explicit off control, and a resumed chat with a base update. Compare the preserved fields directly and log before/after sizes per block.
4. **Measure task behavior and usage separately.** Repeat a representative task and check what it does, including any capability affected by the edit. Compare the provider's input and cached-token usage on comparable requests if cost is the question. Keep UTF-16 code units and UTF-8 bytes as size measurements. Use provider usage for token and cache measurements.

From the repo root, compare the two turns in the synthetic rollout. The recorded base grows from 138 to 151 code units. The optional section still removes 54 at either turn.

```sh
node tools/capture-ledger.mjs fixtures/synthetic-rollout.jsonl --turn 1 --simulate --denylist demo:
node tools/capture-ledger.mjs fixtures/synthetic-rollout.jsonl --turn 2 --simulate --denylist demo:
```

The public tools read local files and report statistics. The [synthetic rollout](../fixtures/synthetic-rollout.jsonl) exercises initial and updated bases plus the embedded skills directory. [Tests](../test/tools.test.mjs) cover turn selection, preview behavior, and statistics-only reporting.
