# Codex Harness Slim

[English](README.md)

先量 Codex 会话里附带了多少指令，再决定哪里值得减。Codex 组装请求时会带上模型底座、项目规则、skills 目录和应用上下文。每层有多大、承担什么职责，决定了该从哪里动手。

方法指南对照了 2026 年 10 月和 11 月两次实操，写清两版底座的段落变化、底座实际放在哪个出站字段，以及哪些层可以通过配置、指令文件或自己的 Router 来减。两个离线工具读本地文件，使用 Node.js 自带的模块。[方法指南](docs/method.zh-CN.md)

内置底座参考按 11 月 28 日样本的标题逐节列出职责、修改位置和验收条件。[内置底座参考](docs/builtin-instructions.zh-CN.md)

## 跑一次看看

准备 Node.js 22 或之后的版本，在仓库根目录运行合成样本。

```sh
node tools/capture-ledger.mjs fixtures/synthetic-rollout.jsonl --turn 2 --simulate --denylist demo:
```

样本有两轮。第二轮里，预演从底座减去 54 个 UTF-16 代码单元，从 app-context 消息减去 103 个。后一个数字包含示例插件推荐和选中的 skill 条目。Skills 目录已经包含在这条 app-context 消息里。

测自己的文件时替换样本路径，需要预演 skills 裁剪时再提供自己的前缀。

```sh
node tools/capture-ledger.mjs path/to/rollout.jsonl --turn 1 --json
node tools/census-agents-md.mjs path/to/project
node --test
```

- **Rollout 账本。** `--turn` 从 1 开始选记录里的轮次，默认选最后一轮。报告只出计数和尺寸，单位是 UTF-16 代码单元和 UTF-8 字节。`--simulate` 预演指定底座段落、插件推荐和显式传入的 skill 前缀，`--denylist PREFIX` 可以重复使用。
- **指令文件普查。** 按磁盘字节数列出 `AGENTS.md` 和 `AGENTS.override.md`。结果包含相对当前目录的路径，分享前记得检查路径。
- **证据边界。** 账本只读能识别的记录，展示到该轮检查点为止最近记录的各块。实际发出去的体积要量出站请求，token 和缓存效果看 provider usage。

[方法指南](docs/method.zh-CN.md)讲怎么选裁剪对象、怎样验证效果。公开工具和文档由本仓库维护。来源和许可范围见 [NOTICE](NOTICE)。
