# Pantheon Harness

当前执行策略：[能力适配交付规则](./patterns/capability-adaptive-delivery.md)（2026-11-23 发布于 v1.5.0）。主 agent 默认完成计划、实现、验证；高风险保留独立 review 和 evidence。Base/Ops 通过入口链接与规则哈希 receipt 消费，产品版本独立。

> Agentic 开发方法论与工具集

[English](./README.md) | 中文

可移植、与工具无关的 Harness Engineering，适用于使用 coding agents 和人工审查的复杂软件交付。

## 概述

Pantheon Harness 为可重复的 agentic 交付提供方法论层：

- **显式契约** — 任务包、交接协议、验证证据
- **作用域边界** — 跨 Codex、Claude Code、Cursor 的工具无关模式
- **持久闭合** — 超出聊天会话生命周期的产物
- **可移植采用** — 将方法复制到任何仓库

## 使用方式

### 方式一：独立使用（复制到任意仓库）

将 `pantheon-harness/` 复制到目标仓库根目录。方法论独立于工作区运行。

```
my-project/
├── pantheon-harness/     # 复制的方法论目录
├── docs/
│   └── harness/
│       └── tasks/         # Task Packet 存放位置
├── .harness/
│   └── evidence/          # 验证证据存放位置
├── .github/
│   └── pull_request_template.md
└── openspec/
    └── changes/
```

快速验证：
```bash
node pantheon-harness/scripts/harness/check-task-packet.mjs --root .
node pantheon-harness/scripts/harness/check-evidence.mjs --root . --strict
```

### 方式二：工作区模式（多仓库推荐）

将 `pantheon-harness/` 作为兄弟目录放在工作区根目录。消费者仓库通过 `../pantheon-harness/` 引用它。

```
workspace-root/
├── pantheon-harness/     # 方法论本体（只读规范源）
└── my-consumer-repo/     # 消费者仓库
    ├── VERSION           # 必须与 pantheon-harness VERSION 匹配
    ├── docs/harness/    # 本地 harness 合同
    └── scripts/harness/  # 本地验证脚本
```

验证命令：
```bash
cd my-consumer-repo
node scripts/harness/check-method-health.mjs --strict
node scripts/harness/check-adoption.mjs --strict
```

## 目录结构

```
pantheon-harness/
├── architecture/              # 方法论源（消费者必需）
│   ├── harness/            # 核心合同与规范
│   └── methodology/       # 工作流指导
├── patterns/               # 模板与安装
├── verify/                 # Schema 验证（可选）
│
├── skills/                # 内部：工具特定技能
├── workflows/             # 内部：工作流模式
├── tools/                 # 内部：openspec 工具
├── .agents/              # 内部：Agent 适配器
├── config/               # 内部：Agent 配置
├── examples/             # 内部：参考实现
├── evaluations/          # 内部：评估材料
├── research/             # 内部：研究成果
└── memory/              # 内部：项目记忆

消费者必需：
- architecture/harness/*.md           # 协议、合同、规范
- architecture/methodology/*.md         # 工作流路由、交付层级
- patterns/*.md                       # 核心模式与模板
- patterns/install.md                   # 引导指南

内部目录（消费者不需要）：
- skills/, workflows/, tools/, .agents/, config/, examples/
```

## 快速开始

1. **新项目极简启动（推荐）**: [examples/lean-starter-kit/README.md](./examples/lean-starter-kit/README.md)（5 文件极简套件 + 一页任务卡，源自 [2026 年度实战复盘](./research/2026-annual-ai-dev-retrospective.md)）
2. **完整方法入口**: [architecture/methodology/harness-methodology.zh.md](./architecture/methodology/harness-methodology.zh.md)
3. **工作流路由**: [architecture/methodology/workflow-routing.md](./architecture/methodology/workflow-routing.md)
4. **Harness 协议**: [architecture/harness/](./architecture/harness/)
5. **引导指南**: [patterns/install.md](./patterns/install.md)

## 核心文档

| 文档 | 用途 |
|------|------|
| `patterns/harness-core-model.md` | Agentic 交付核心模型 |
| `patterns/method-playbook.md` | 实践执行指南 |
| `architecture/harness/task-packet-spec.md` | Task Packet 规范 |
| `architecture/harness/verification-evidence-spec.md` | 证据格式规范 |
| `architecture/methodology/workflow-routing.md` | 工具路由决策树 |
| `architecture/methodology/solo-delivery-tiers.md` | L0/L1/L2 交付层级 |

## 前置依赖

| 必需 | 可选 |
|------|------|
| `git` | OpenSpec 工作流/CLI |
| `node` 20+ | 浏览器测试（UI evidence） |

**不需要：**
- 预装的 repo skills
- Codex-only 或 Claude-only 插件
- 特定的 MCP server

## 版本管理

| 文件 | 位置 | 用途 |
|------|------|------|
| `VERSION` | 根目录 | 当前版本（如 `1.5.0`） |
| `CHANGELOG.md` | 根目录 | 完整版本历史 |
| `patterns/upgrade.md` | patterns/ | 升级指南 |
| `patterns/templates/release-notes.template.md` | patterns/templates/ | GitHub Release 正文模板 |

Release 命名约定：

- GitHub tag：`vX.Y.Z`
- GitHub Release 标题：`vX.Y.Z`
- 标题保持固定，发布摘要写入正文。

## CI 集成

在 PR 中运行（非平凡变更）：

```bash
node pantheon-harness/scripts/harness/check-task-packet.mjs --root .
node pantheon-harness/scripts/harness/check-evidence.mjs --root .
node pantheon-harness/scripts/harness/check-review.mjs --root . --strict
node pantheon-harness/scripts/harness/check-adoption.mjs --root .
```

如果涉及 UI，还需要浏览器或截图证据。

## 当前状态

- 当前版本：`1.5.0`
- 最新 Release：`v1.5.0`
- 方法论本体：`pantheon-harness`

### v1.5.0 重点

- 主 agent 在同一会话完成计划、实现和验证；普通 L1 使用简短记录，L2 保留独立审查和证据门禁。
- 以有日期的模型与客户端能力证据指导执行，明确委派预算和上下文恢复方式。
- 工具无关的消费预检校验规则哈希及 Base/Ops 活跃入口链接。
- 发布跨仓库归属与交接契约，以及 UTF-8 编码检查门禁。

### v1.4.0 重点

- 模型时代退役评审：移除 OMX/codex-flow 的活跃路由，改按能力路由（plan-first、subagent/workflow fan-out）。
- 删除 46 个零引用 skill 目录；`skills/` 仅保留 `grill-me` 和 `impeccable`。
- 将面向旧模型的强制 subagent 路由表降级为原则。
- 历史任务中的旧 plan 引用（Superpowers/OMX/codex-flow 产物）继续有效；验证器不变。

### v1.3.0 重点

- 将独立方法论壳从 `harness-engineering` 重命名并加固为 `pantheon-harness`。
- 将 `architecture/harness` 治理文档统一迁移到 YAML frontmatter。
- 加强文档、任务包、证据、review、graph-review、visual-evidence、sync-drift 等 gate。
- 在 `docs/harness/tasks/` 和 `.harness/evidence/` 中记录任务包、证据和 review。

## 验证

```powershell
node --test scripts/harness/*.test.mjs
node --test verify/scripts/*.test.mjs
node scripts/harness/check-adoption.mjs --strict
node scripts/harness/check-method-health.mjs --strict
node scripts/harness/check-doc-frontmatter.mjs --root . --strict
node scripts/harness/check-doc-links.mjs --root . --strict
node scripts/harness/check-doc-inventory.mjs --root . --strict
node scripts/harness/check-task-packet.mjs --root .
node scripts/harness/check-evidence.mjs --root . --strict
node scripts/harness/check-review.mjs --root . --strict
node scripts/harness/check-graph-review.mjs --root . --strict
node scripts/harness/check-visual-evidence.mjs --root . --strict
```

## 规范来源

- `architecture/` — 架构和方法论文档（消费者必需）
- `patterns/` — 方法真理来源（消费者必需）
- `skills/` — 工具特定技能和适配器（仅内部使用）
