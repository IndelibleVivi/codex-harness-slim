# Measure before you slim a Codex harness

[简体中文](method.zh-CN.md) · [Repository home](../README.md)

A harness gives the model the instructions and context it needs to act. Treat the base prompt, app context, skills directory, and project instructions as separate measurement targets. The layers differ in who owns them and what can go wrong when they change.

## 1. Take a baseline

Choose one model, workspace, client version, and task shape. Measure a fresh turn, then measure a resumed turn if you use long-lived conversations. A resumed session may contain a newer base inside a developer message wrapped in `<model_instructions>`. A tool that only reads the session header can miss that update.

Use the rollout ledger to get oriented. It reports selected, last-recorded blocks at a `turn_context` checkpoint. An embedded skills directory is a subset of its containing app-context message. Hooks, dynamic tool definitions, and unrecognized records can contribute to the request beyond what this tool reports. Malformed JSON lines are counted and skipped. Capture the shape and sizes at the transport boundary when you need to establish what actually went out.

## 2. Shorten the source you control

Keep cross-project rules that affect everyday decisions in the always-loaded file. Put detailed procedures with the tool, task, or policy that calls for them. Verify that the new reference is readable when triggered. Use the file census to identify candidates by bytes, then inspect the effective instruction chain for a real task. The file census measures files on disk; Codex selects the chain and applies its own documented limits. [Codex AGENTS.md guide](https://developers.openai.com/codex/guides/agents-md)

For a skills directory, review what this workflow uses before choosing any prefix to exclude. A short description earns its space when the model needs it to discover a capability. Keep operator-specific choices in local configuration.

## 3. Preview a small change

Start with one exact heading, bounded block, or selected skill prefix. Give each removal a reason tied to the workflow, and preserve permissions, project constraints, tool contracts, and user text. The offline preview recognizes known section titles and well-formed tags. It reports size changes without performing edits. An exact match gives you a reproducible selection rule. Reassess the meaning of retained anchors when the client changes.

A transport integration should verify the location and identity of the base it edits. Codex can send instructions as a top-level field or as developer input. An integration can compare developer input to the selected model's published base, including a recognized update wrapper, before applying a transform. Log each independent before/after size. Read the same units on both sides of a comparison.

## 4. Verify the result on the right boundary

Replay a synthetic fixture through the real request path and inspect the outgoing payload. Exercise a matching case, a nearby mismatch, an explicit off control, and a resumed session that receives a new base. Compare the preserved parts directly. A successful request confirms delivery; a size delta confirms the transform ran. Both observations matter when verifying a runtime integration.

Repeat a representative task before and after to check usability. For token or cost comparisons, record the provider's input and cached-token usage on comparable turns. Treat each reported size as an observation under that client, model, and configuration.

The [synthetic rollout](../fixtures/synthetic-rollout.jsonl) exercises both recorded base versions and the embedded skills directory. [Tests](../test/tools.test.mjs) check turn selection, preview behavior, and that reports contain statistics only.
