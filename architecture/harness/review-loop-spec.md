---
title: Review Loop Spec
doc_type: Contract
layer: method
status: Active
updated_at: 2026-12-07
---

# Review Loop Spec

English version: [REVIEW_LOOP_SPEC.en.md](./review-loop-spec.en.md)

本文定义工具无关 review loop。实现者和 reviewer 可以是不同工具或人工，但输出格式必须一致。

## 1. Review 目标

Review 不是总结变更，而是发现：

- 行为回归
- 安全风险
- 架构边界漂移
- 权限、路由、i18n、审计、可观测性缺口（如项目具备这些能力）
- 测试和证据不足
- 上游/下游共享行为风险

**定向路径审查（防无限评估循环）**：Review 必须锚定明确的用户旅程、改动 diff 或指定风险面，优先报告真实可复现的 P0/P1 阻断项与高价值 P2；禁止以“全面评估企业级标准”为名凭空提出功能扩展、过度抽象或纯风格建议。

## 2. Review 角色

至少支持以下角色：

- Architect Reviewer：层级、边界、合同、依赖方向、drift。
- Security Reviewer：认证、权限、审计、敏感数据、依赖安全。
- UX / QA Reviewer：页面状态、i18n、导航、浏览器证据、响应式（如项目有 UI）。
- Mechanical Gate：CI、lint、test、smoke、静态检查。

同一工具可以扮演多个角色，但高风险任务建议实现者和 reviewer 分离。

### 2.1 按风险分离

按 [能力适配交付规则](../../patterns/capability-adaptive-delivery.md) 执行：L0 最小验证，普通 L1 可 findings-first 自检，L2 必须有 review artifact。角色不固定到某个工具或模型。

安全、权限、审计、schema、信任边界、release、CI/gate-policy、secrets 或高影响运维变更默认需要独立 reviewer。当前环境无法提供时，明确写 review gap、残余风险和最终验收 gate；实现者自检不能充当独立批准。独立 reviewer 对照同一任务、diff 与 evidence；如果 reviewer 改了代码，修复后的范围需另行审查，不继承原独立性。

## 3. Review 输入

Reviewer 必须读取：

- task packet 或用户请求
- implementer posture 与 reviewer posture 说明
- Structural Scope / Affected Subgraph 说明，如任务已提供
- diff
- 相关合同和验收文档
- verification evidence
- CI 或本地验证结果

### 3.1 CodeGraph 结构性审查最小要求

对 `non-trivial`、跨层、runtime-sensitive、权限/导航/i18n/审计/生成器/动态模块相关任务，review 默认至少回答：

- 本轮实际修改的是哪条受影响子图，而不是泛泛而谈“改了某模块”。
- 是否引入新的循环依赖、扩大已有循环簇，或让关键依赖方向变得更模糊。
- 是否把单个 handler、service、registry 或 orchestrator 推成新的 hub 节点。
- 是否让关键调用链显著变深，导致验证点、失败点或回滚点更难定位。
- 是否存在未验证输入穿过关键边界后直达权限判断、外部 side effect、审计缺口、数据写入或敏感操作。

这些结构性检查是 review gate 的一部分。它们通常以 P1/P2 findings 体现，而不是作为脱离上下文的全局 KPI。

## 4. Findings 格式

Findings 必须优先输出，按严重程度排序：

```text
[P0|P1|P2] (confidence: N/10) file:line - 问题描述
Impact:
Fix:
Verification:
```

严重程度：

- P0：安全、数据损坏、构建失败、核心链路不可用。
- P1：模块不可达、权限/i18n/导航/API 契约失效、明显行为回归。
- P2：治理、文档、测试覆盖、可维护性缺口。

## 5. 无发现格式

如果没有发现问题，必须写：

```text
No P0/P1/P2 findings found.
Residual risk:
Verification checked:
```

## 6. Approval 状态

Review 结论只能是：

- `approved`
- `changes requested`
- `blocked`
- `approved with documented P2 follow-up`

P0/P1 未解决时不能 approved。

## 7. 多工具协作

允许组合：

- Codex 实现，Claude Code review。
- Cursor 实现，Codex review。
- 人工实现，agent review。
- Agent 实现，人工 final approval。

但所有 review 都必须引用同一 task packet 和 verification evidence。

## 8. Review Artifact Linkage

如果 review 结果需要作为仓库内 artifact 留存，默认放在：

```text
.harness/evidence/<task-id>/review.md
```

推荐最小模板：

```md
# Review Summary: <task-id>

## Linkage

- Task Packet: `docs/harness/tasks/<task-id>.task.md`
- Evidence: `.harness/evidence/<task-id>/commands.json`
- OpenSpec Change: `openspec/changes/<name>/` | none
- Review Mode: `self-review` | `independent-review`
- Reviewer Roles: `architect` / `security` / `ux-qa` / `mechanical`

## Verdict

approved | changes requested | blocked | approved with documented P2 follow-up

## Findings

No P0/P1/P2 findings found.

## Residual Risk

- none

## Verification Checked

- `command`
```

即使 review 不单独落盘，也必须在 PR / review comment 中引用同一 task packet 和 evidence 路径。

