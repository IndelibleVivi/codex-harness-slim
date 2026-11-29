# Codex built-in base instructions

[简体中文](builtin-instructions.zh-CN.md) · [Method guide](method.md) · [Repository home](../README.md)

## Captured baseline

On **2026-11-28**, rollouts from the Desktop-bundled CLI **`0.171.0-alpha.13.2`** recorded the same **25,933 UTF-16 code units** in `session_meta.payload.base_instructions.text` for `gpt-6.2-sol` and `gpt-6.2-astra`. The table maps that exact text. Other captures from the same CLI included a 27,309-unit base. When comparing samples, record the model, catalog, and capture date alongside the CLI build.

The base gives the model working instructions. App context, tool definitions, approval and sandbox settings, skills, and `AGENTS.md` enter or operate through their own mechanisms. Codex config can supply a full base replacement through `model_instructions_file`. A targeted edit can start from a copy of the captured base. [Configuration reference](https://learn.chatgpt.com/docs/config-file/config-reference), [Where each layer comes from](method.md#where-to-make-each-change)

## Section map

The Markdown markers show each heading's actual depth and the rows follow source order. A span starts at the heading and ends before the next heading at the same or a higher level. It includes the heading, its line breaks, and any child sections. Add the ten level-one spans and the 167 units before the first heading to get 25,933.

| Heading | Span in UTF-16 units | What it governs | Where to edit and what to retest |
| --- | ---: | --- | --- |
| `# Personality` | 4,651 | General voice and judgment. Contains the three sections for writing, progress updates, and final responses. | Edit the relevant child section. Check both an update during work and the final handoff after changing the parent. |
| `## Writing style` | 2,516 | Wording, technical precision, tone, and how to acknowledge a correction. | Shorten repeated prose guidelines here. Rerun an explanation and a user correction to check precision and tone. |
| `## Intermediate commentary` | 971 | When progress updates start, which changes merit an update, and how updates are written. | Retain the update triggers that matter in your workflow. Check a longer task that reaches a real milestone or blocker. |
| `## Final answer` | 869 | A self-contained handoff, including material limitations and decisions made without explicit guidance. | Keep the disclosure requirements when shortening the format. Check that the final alone tells the user what was delivered and verified. |
| `# Rules for getting work done` | 2,115 | Ownership through completion, requirements that follow from the task, and verification of the actual deliverable. | Keep the completion criteria. Try a task whose implementation passes locally and whose requested delivery has a separate acceptance check. |
| `# When to ask the user for permission` | 1,485 | Reuse of existing grants, preparation before requesting a missing grant, and authorization for messages to others. | Keep the required decisions and the scope of each grant explicit. Compare an authorized read with an external action that needs separate approval. |
| `# Autonomy and persistence` | 2,400 | Continued work within scope, completing remaining steps, and revisiting blockers when facts or authority change. | Keep the conditions for continuing and stopping. Test a recoverable error and a blocker lifted by new user input. |
| `# Frontend Design Guidance` | 1,749 | Visual assets, useful interface copy, typography, and deference to the project's design. | A CLI-only profile can omit it as an experiment. For UI work, check that the interface still follows the project's typography and content requirements. |
| `# Coding Style` | 2,138 | Normal entry points, compatibility, consistency under failure and retry, reuse, focused tests, and maintainability. | Compress prose where the repo already defines the same practice. Check a regression involving an existing caller or older data. |
| `# Working with the user` | 4,665 | How the model asks and waits for input, handles steering during work, and recovers a task after compaction. Contains two output sections. | Limit output edits to the relevant child. Check that a correction and any pending decision survive a resumed task. |
| `### Formatting rules` | 1,184 | Markdown rendering and local file links. | Keep the host's rendering and link conventions. Open a rendered list and a file link after editing. |
| `### Visualizations` | 792 | When to use inline interaction, Mermaid, or a standalone figure. | Candidate for a workflow with its own visualization guidance. Run one task that explicitly asks for a diagram to check how the needed guidance loads. |
| `# Other instructions:` | 2,526 | Search, concurrency, shell quoting, multiline GitHub content, bounded waits, and responses to corrections. | Keep tool-call rules that affect correctness. Check a path with spaces and a multiline body in a local test. |
| `# Using skills` | 2,686 | Where skill metadata comes from, instruction precedence, and what to report when a skill affects the task. | Keep the selection and loading contract. Check a task where a skill requires another resource or changes how the task can proceed. |
| `## When to use a skill` | 669 | Explicit skill requests, relevant implicit use, and handling a missing required skill. | Shorten repeated trigger wording. Test an explicit skill request and a task outside the skill's scope. |
| `## How to use skills` | 820 | Which mechanism reads a skill and how its references are resolved. | Keep the lookup rules for each source in use. Open a skill and one supporting file through the normal entry point. |
| `# Plugins and Apps` | 1,351 | Discovery of app and plugin tools through their supplied metadata. | Keep the discovery instructions required by your client. Check that an available connector can be found and called. |
| `## Decision Boundary` | 962 | When to consult connected sources, favor a capable connector, or follow an explicit app choice. | Preserve the source-selection decisions when shortening the prose. Check an explicitly requested connector and a task that requires a fallback. |

## Changes to check when updating

Compared with the **2026-11-24** capture, the standalone `Completing the user's task` heading has disappeared. In the later capture, look in `Rules for getting work done` and `Autonomy and persistence` for delivery and continuation requirements. The permission heading changed from `When to ask for permission` to `When to ask the user for permission`. Check both the title and its role before carrying over an edit. [Earlier captures](method.md#two-codex-captures)

With the supplied offline preview, removing `### Visualizations` takes this base from **25,933 to 25,141**. The same decrease of 792 units was recorded separately on a resumed request using the `<model_instructions>` wrapper. The upstream returned HTTP 200. Those results establish the text change and request delivery. Effects on task behavior, tokens, and cache usage need their own comparisons. [Transport observations and reproduction steps](method.md#where-the-base-was-on-the-wire)

For the full-file replacement path, the loopback experiment shows how this CLI build serializes a one-character base. [One-character base experiment](method.md#try-a-one-character-base)
