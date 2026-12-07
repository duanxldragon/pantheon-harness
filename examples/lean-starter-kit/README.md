# Pantheon Lean Starter Kit（新项目极简 5 文件启动模板）

> 源自 2026 年 `pantheon-harness` / `pantheon-base` / `pantheon-ops` 三仓实战复盘（见 [2026-annual-ai-dev-retrospective.md](../../research/2026-annual-ai-dev-retrospective.md)）。  
> **设计目标**：用不到 300 行活文档 + 确定性机械检查，拿回重型 Harness 80% 的质量收益，同时把治理开销压到 10% 以下。

## 1. 包含什么（5 个核心文件 + 1 张任务卡）

把本目录下的文件直接复制到新项目根目录（不需要复制 `pantheon-harness` 整仓）：

| 文件 | 作用 | 硬体积上限 |
|---|---|---|
| [AGENTS.md](./AGENTS.md) | AI 行为总纲：目录边界、安全红线、验证命令、三触点契约 | ≤ 80 行 |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | 模块分层 + **强制复用的公共 Helper 清单**（专治 AI 横向复制债） | ≤ 150 行 |
| [DESIGN_CONTRACT.md](./DESIGN_CONTRACT.md) | 前端 UI 单一契约（纯后端项目可删） | ≤ 100 行 |
| [LESSONS.md](./LESSONS.md) | 棘轮台账：只记“踩过 2 次的真坑 + 对应机械门禁” | ≤ 50 条 |
| [TASK_CARD.md](./TASK_CARD.md) | 每次开工复制填写的《一页任务卡》，彻底消灭“继续”式巨型会话 | 1 屏 |
| [scripts/smoke.example.mjs](./scripts/smoke.example.mjs) | 隔离运行态冒烟脚本骨架（正例 + 403/边界反例 + 自动清理） | 按项目调整 |

## 2. 新项目 3 分钟启用步骤

1. 复制 `AGENTS.md`、`ARCHITECTURE.md`、`DESIGN_CONTRACT.md`、`LESSONS.md` 到新项目根目录，把 `<>` 占位符替换成真实项目信息。
2. 在 `.gitignore` 中明确忽略过程产物（`.tmp/`、`test-results/`、`*.audit.log`），**过程日志和临时截图不进 Git**。
3. CI 门禁严格分两层，绝不让文档格式阻塞开发：
   - **Blocking（阻断，仅限 5 项）**：编译/类型检查、单元测试 + 核心烟测、高危安全扫描、UI 契约脚本（如有前端）、UTF-8 编码完整性。
   - **Advisory（观察，`continue-on-error: true`）**：Code Smell（如 Sonar 复杂度/字面量重复）、覆盖率波动、文档元数据格式。

## 3. 日常节奏：单主 Agent 垂直切片闭环

1. **定界（5–10 分钟）**：复制 [TASK_CARD.md](./TASK_CARD.md) 填完 6 项；若涉及认证/权限/租户/迁移/外部执行器，先跑一次 `grill-me` 挑刺。
2. **执行**：**1 个会话 = 1 个可验收垂直切片**，由当前主 Agent 在同一上下文完成规划、编码、测试与修复；不要在一个会话里连续敲十几次“继续”。
3. **验收（非程序员 4 步防忽悠检查）**：
   - 看**反例**（无权限 403、越权拒绝、非法输入拦截）而不只看正例；
   - 看**真运行态**（真实接口或浏览器 1440/390 明暗截图，0 原始 i18n key、0 console error）；
   - 看 **`git diff --stat`**（小功能改动过大立刻追问是否复制粘贴了公共逻辑）；
   - 看**环境还原**（临时库、端口、测试数据、多余分支已清干净）。
4. **沉淀**：同类错误踩到第 2 次时，先补确定性测试/脚本门禁，再记入 `LESSONS.md`；每季度花 30 分钟删除 90 天未触发的规则与无用 Skill。
