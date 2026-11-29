# 给 Codex harness 减重，先从量起

[English](method.md) · [仓库首页](../README.zh-CN.md)

一条 Codex 请求可能带着模型底座、应用和执行上下文、skills 目录、本地指令，以及一路积累的会话内容。看到哪块占空间，先查它由谁提供、从哪里加载。这样才知道该改文件、配置，还是出站请求中的字段。

较新的 11 月 28 日样本还有一份逐节索引，列出每处裁剪的边界和验收条件。[内置底座参考](builtin-instructions.zh-CN.md)

## 两次 Codex 实测

我们从两版客户端的 rollout 中取得底座，用同一条规则回放可选段落的裁剪。下表用 JavaScript 字符串长度计量，单位是 UTF-16 代码单元。

| 样本日期 | `session_meta` 记录的随附 CLI 版本 | 底座回放前 → 后 | 回放删去的段落 |
| --- | --- | ---: | --- |
| 2026-10-13 | `0.162.0-alpha.17.2` | 21,769 → 20,036（−1,733） | `Writing PR descriptions` 和 `Visualizations` |
| 2026-11-24 | `0.167.0-alpha.4.1` | 27,750 → 26,788（−962） | `Visualizations` |

10 月的底座已经有权限和自主行动、写作和 PR、commentary 和 final、格式与可视化、skills 和 apps 的使用规则。11 月底座增加了 5,981 个代码单元，出现了独立的 `Completing the user's task`、`Frontend Design Guidance` 和 `Coding Style`。这版还把过程更新和最终答复的规则放进了 `Personality`。想压缩文风指令，就要进到这一节，只整理写作部分，给过程更新和交付要求留出位置。

11 月样本里已经找不到 PR 描述的标题，对应规则自然减了零。这次选中 PR 描述和可视化，是因为它们各自服务一种具体交付。仓库有 PR 模板时，可以在写 PR 的任务里指向模板。有独立的可视化流程时，可以在需要图的任务里加载它。两次回放都保留了其余底座。表里的数字对应当天客户端和模型 catalog 实际给出的文本。

两版的 rollout 还都能看到 developer app context 里的 skills 条目和插件推荐，以及以 user 消息注入的有效 `AGENTS.md` 指令和工作环境。消息是应用组装的，其中的内容可能来自 OpenAI、已安装的插件，也可能来自工作区作者。要做长期改动，还得找到那段文字真正的来源。

## 每一层在哪里动手

下面的配置项以链接里的 Codex 文档为准。拿旧版对照时，先查当前使用的客户端版本是否提供对应入口。

| 层 | 常见来源和请求形状 | 哪里可以减 |
| --- | --- | --- |
| **模型底座** | Codex 为所选模型提供一份内置底座。Rollout 里先找 `session_meta.payload.base_instructions.text`，再找后续底座更新。 | Codex config 的 `model_instructions_file` 是整份替换入口。在自己控制的 Router 上做小范围实验，可以先预演一节，确认出站文本确实是那份底座再裁。保留权限、工具调用和任务接续规则。[配置参考](https://learn.chatgpt.com/docs/config-file/config-reference) |
| **App 和执行上下文** | 客户端提供界面、工作区和执行条件。两版的 `<app-context>` 都带着 skills 目录和 `<recommended_plugins>`。工作目录和 shell 在另外一条 user-role `<environment_context>` 消息里。 | 用客户端设置调整实际工作区或能力。Router 实验可以单独量推荐块。保留当前工具绑定、沙箱、审批和任务依赖的工作区信息。 |
| **Skills 目录和正文** | Codex 汇总可用 skills。名称和描述供模型发现能力，使用时再读完整的 `SKILL.md`。 | 自己维护的 skill 可以缩短 description。如果这个环境可以停用某项能力，用 `[[skills.config]]` 按名称或路径设置 `enabled = false`。离线预演的前缀筛选只作用于目录文本。[Build skills](https://learn.chatgpt.com/docs/build-skills)、[配置参考](https://learn.chatgpt.com/docs/config-file/config-reference) |
| **工具与 MCP 定义** | 客户端、插件和接入的 MCP server 提供工具定义。工具可用性和 skill 的发现入口各有来源。 | 对已配置的 MCP server 用 `mcp_servers.<id>.enabled_tools` 或 `disabled_tools` 缩小工具集合，工作流用不到时也可以停用整个 server。开新会话检查实际可用的工具。[配置参考](https://learn.chatgpt.com/docs/config-file/config-reference) |
| **全局与项目指令** | 用户和仓库作者写指令文件。Codex 先从 `CODEX_HOME` 读全局文件，再从项目根走到当前工作目录，每一级优先检查 `AGENTS.override.md`，再找 `AGENTS.md`。 | 先用文件普查排序，再顺着任务实际加载的链找重复。全局文件留通用规则，仓库契约放到适用目录，少用的流程由触发规则链接过去。项目指令链受 `project_doc_max_bytes` 限制，默认 32 KiB。改完看实际加载了什么。[AGENTS.md 加载指南](https://learn.chatgpt.com/docs/agent-configuration/agents-md) |
| **附加指令和 hooks** | Config 可以加 `developer_instructions`，`SessionStart` 等 hooks 也可以注入上下文。 | 改对应配置，或改生成 `additionalContext` 的 hook。把在那个事件就要用的事实放在注入文本里，具体流程放到任务可以按需读的文件。[配置参考](https://learn.chatgpt.com/docs/config-file/config-reference)、[Hooks](https://learn.chatgpt.com/docs/hooks) |
| **任务与会话状态** | 用户消息、历史轮次、工具结果和接续上下文会随任务积累。 | 在内容产生的地方减少重复，比如只取相关时段的日志。独立任务可以开新 chat。依赖会话接续的话，单独测 compaction 和恢复。 |

例如，仓库规则可以只写一句「修改 migration 前，读 `docs/migrations.md` 并运行它列的验证步骤」，把具体流程和命令留在那份指南里。Skill 的描述可以写清什么任务需要它，操作步骤留在正文。拿一个真会触发它们的任务检查，模型能找到入口并完成后续操作，才算把指令搬对了。

## 同一份底座，出站时放在哪里

最初的 transport 裁剪只找顶层 `instructions`。用 Desktop 随附的 CLI `0.171.0-alpha.13.2` 做回环测试时，客户端把 27,750 个代码单元的底座放进了 `input` 的一条独立 `developer` 消息，顶层没有该字段。Router 裁掉了测试用的插件推荐，回环上游仍收到完整底座。正对照把同一份底座放进顶层 `instructions`，上游收到的是 26,788。

Router 改成先对照所选模型的 catalog，等整条独立文本精确匹配才动手。再走同一条 CLI 路径，回环上游收到 26,788，用户文本逐字保留。续聊中 catalog 更新又出现了一种形状，新底座被装进 `<model_instructions>`。裁剪定位最新匹配的 developer 消息，核对完整底座并保留更新封装。之后一条实际的续聊请求里，底座从 25,933 降到 25,141 个代码单元，上游返回 HTTP 200。

底座和 app context 要各自量。底座前后的大小差能证明裁剪命中了那段文本，成功回包能证明请求被接收。

## 试一个字符的底座

`model_instructions_file` 可以整份替换客户端的模型底座。用只含一个 ASCII `.`、没有换行的文件，就能做下限对照。这个实验走整份替换入口，前面的离线预演量的是逐节裁剪。[Codex 配置参考](https://learn.chatgpt.com/docs/config-file/config-reference)

我们用 Desktop 随附 CLI `0.171.0-alpha.13.2`、模型 `gpt-5.3-codex` 和本地 Responses 回环端点跑了下面四组对照。长度用 UTF-16 代码单元计量。

| 对照 | 回环观测 |
| --- | --- |
| 内置底座 | 一条独立 `developer` 消息带着 16,979 个代码单元的底座。 |
| 单个 `.` | 一条 `developer` 消息逐字为 `.`，长度为 1。请求还有两条其他 developer 消息和 9 项工具定义。 |
| 空文件 | 收到 0 条请求。CLI 报 `model instructions file is empty`。 |
| 纯空白文件 | 收到 0 条请求，CLI 报同样的错。 |

这里的 1 个字符量的是客户端提供的底座。App context、工具定义、用户消息和项目指令各自有进入请求的入口。回环能验到底座是否按预期发出。要选日常用的短底座，再用同一批任务对照完成情况、验证和续聊表现。

### 在回环上复现

准备 Node.js 22 或之后的版本，以及你想复测的 Codex CLI。在第一个终端启动统计监听器。它只输出尺寸和计数，收完请求就返回 HTTP 400，实验到这里结束。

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

等到显示 `Listening on 127.0.0.1:8789`，在第二个终端运行四组对照。每组都用单独的临时 Codex home。如果要测的 CLI 不在 `PATH`，可以通过 `CODEX_PROBE_BIN` 指定它的可执行文件。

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

在实测版本上，`builtin` 和 `dot` 会到达回环。第二条有 `dot: true`，`developerUnits` 里会看到 `1`。这两组的 HTTP 错误来自监听器按设计终止请求。`empty` 和 `blank` 则在发请求前报错。结束后用 Ctrl+C 停掉监听器。

## 在自己的环境里复测

1. **留一份基线。** 固定模型、客户端版本、工作区和任务类型。用账本各量一轮新会话和续聊。账本展示到指定 `turn_context` 检查点为止最近记录、且能识别的块。Skills 目录嵌在 app context 时，尺寸已经包含在外层。Hooks、工具定义和其他记录还可能带来账本之外的上下文。
2. **一次试一块。** 用文件普查找值得读的指令文件，或用 `--simulate` 预演底座的两个标题、推荐块和自己选的 skill 前缀。比较前后尺寸，再跑一个需要被移走那段指令的任务。按标题裁时，看清从锚点到下一个可识别标题的整个范围。客户端或 catalog 更新后复查。
3. **自己接了 Router，就在出站口查。** 用合成请求走真实路径，在回环上游检查出站字段，再做线上对照。覆盖精确命中、近似但不匹配、显式关闭和续聊收到新版底座的场景。直接比对要保留的字段，每块各自记裁前和裁后的尺寸。
4. **行为和用量各验一次。** 前后跑同一个代表性任务，观察受影响的能力是否还能正常使用。关注开销时，在可比请求中另看 provider 的输入 token 和缓存 token。UTF-16 代码单元和 UTF-8 字节用于量文本尺寸，token 和缓存用 provider usage 量。

从仓库根目录对照合成 rollout 的两轮。记录的底座从 138 增到 151 个代码单元，同一节在两轮都能减去 54 个。

```sh
node tools/capture-ledger.mjs fixtures/synthetic-rollout.jsonl --turn 1 --simulate --denylist demo:
node tools/capture-ledger.mjs fixtures/synthetic-rollout.jsonl --turn 2 --simulate --denylist demo:
```

公开工具读本地文件、输出统计。[合成 rollout](../fixtures/synthetic-rollout.jsonl)演示了初始底座、更新底座和内嵌 skills 目录。[测试](../test/tools.test.mjs)覆盖按轮选择、预演和仅输出统计。
