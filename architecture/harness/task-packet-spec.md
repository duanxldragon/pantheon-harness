---
title: Task Packet Spec
doc_type: Contract
layer: method
status: Active
updated_at: 2026-06-27
---

# Task Packet Spec

English version: [TASK_PACKET_SPEC.en.md](./task-packet-spec.en.md)

版本：v1.2 (2026-08-17)

Task packet 是非 trivial 任务的工具无关输入格式。它让各类 agent 工具和人工工程师共享同一份任务边界。

## 0. 版本历史

| 版本 | 日期 | 变更 |
|---|---|---|
| v1.0 | 2026-06-15 | 初始版本 |
| v1.1 | 2026-06-26 | 新增 priority/estimatedComplexity/technicalDebtFlag/rollBackPlan/dependencies 字段，增强边界定义量化 |
| v1.2 | 2026-08-17 | 新增跨仓 Workspace Context 条件合同，明确 owner、上下游、同步和 release 停点 |

## 1. 存放位置

任务包默认存放在：

```text
docs/harness/tasks/YYYY-MM-DD-<task-name>.task.md
```

如果任务来自已有计划、工作流或可恢复执行记录，可以在 task packet 中引用对应 artifact，而不是重复全文。

## 2. 必填模板

```md
# Task Packet: <task-name>

## Goal

<one sentence>

## Priority (v1.1+)

`critical | high | medium | low` (default: `medium`)

## Estimated Complexity (v1.1+)

`trivial | simple | moderate | complex | epic`

## Primary Layer

app | domain/<name> | service/<name> | package/<name> | infra | docs | method | inheritance-sync | cross-repository | repository-defined layer

## Dependency Layers

- none

## Workspace Context (required for `inheritance-sync` or `cross-repository`)

跨仓任务必须声明以下六项；普通单仓任务可省略：

- Target Repository: `repository-name`
- Repository Role: `method-source | foundation-source | business-consumer | standalone`
- Upstream Dependencies: `none` 或上游仓库列表
- Downstream Consumers: `none` 或下游仓库列表
- Sync Expectation: `none | not-required | deferred | required | completed`
- Release Requirement: `none | method-release | foundation-release | consumer-lock-update`

这些字段描述交接和发布边界，不代表同步或 release 已经发生。`required`、`deferred` 和 `completed` 必须在 Evidence/Review 中给出对应依据。

## Dependencies (v1.1+)

- blockedBy: `none | task-ids that must complete first`
- blocks: `none | task-ids that depend on this task`

## Harness Profile

- Template: admin-platform | api-service | backend-service | event-processor | cli-tool | library | data-pipeline | infra-change | mobile-app | dashboard | ui-heavy-product | docs-governance | custom
- Overlay: none
- Coverage Dimensions:
  - behaviour
  - maintainability
  - architecture-fitness
  - runtime-quality
  - method-health

## Contract Anchors

- `path/to/contract.md`
- `path/to/design.md`
- `path/to/acceptance.md`

## Scope

### In

- <explicit work>

### Out

- <explicit non-goals>

## Assumptions and Open Questions

- Confirmed Facts: `none | facts already verified from code, contracts, logs, or user input`
- Working Assumptions: `none | current assumption that keeps work moving`
- Open Questions: `none | ambiguity that should stop execution or change the plan`

## Structural Scope (v1.1+ Enhanced)

### Scope Quantification
- Modules affected: N
- Files: N (create N, modify N, delete N)
- API endpoints: N
- Database migrations: yes/no

### Risk Nodes

1. [Risk description] - Mitigation approach
2. [Risk description] - Mitigation approach

### Legacy Fields (for compatibility)

- Affected Subgraph: `<entry -> core path -> exit/side effect>` | `none`
- Boundary Crossings: `none | ui -> api | service -> datastore | package -> external-service | plugin -> host | downstream -> upstream`
- Risk Nodes: `none | auth handler | payment service | permission service | job scheduler | generator orchestrator | deployment workflow`
- Graph Focus: `none | cycle-check | hub-check | call-depth | sensitive-input-flow`

## Expected Files

### Create

- `path`

### Modify

- `path`

### Do Not Touch

- `path`

## Implementation Notes

- <boundary or sequencing notes>

## Minimum Viable Approach

- Selected Rung: `skip | reuse | stdlib | native platform | installed dependency | small local code | new dependency`
- Why This Is Enough: `<one sentence>`
- Upgrade Trigger: `none | condition that would justify the next rung`

## Success Criteria

- Behaviour Outcome: `<observable result>`
- Verification Signal: `<command, test, or evidence that proves the result>`
- Regression Watch: `<behavior that must remain unchanged>`
- Economics Watch: `none | token/cost/cache/retry/delegation signal that should stay within reason`

## Context Strategy

> v1.2+ 增强：参考 [Context Engineering Guide](../methodology/context-engineering-guide.md)

- Entry Sources: `AGENTS.md`, repo-local agent configuration file, current task packet, latest review summary | none
- Retrieval Order: `entry -> summary -> raw`
- Retrieval Helpers: `none | codegraph | graph report | wiki hot cache`
- Promotion Target: `none | repo wiki | decision log | guide update`
- Response Budget: `terse | standard | detailed`
- Sensitive Context: `none | redacted or local-only handling rule`
- Subagent Usage: `none | investigation | parallel-execution | research`

## Execution Roles

- Implementer Posture: `<implementer role or none>`
- Reviewer Posture: `<reviewer role or none>`

## Stop Points

- `none`
- 或在 schema / contract / delete / release gate 前停下

## Technical Debt (v1.1+)

- technicalDebtFlag: `yes | no`
- technicalDebtNote: `none | description of technical debt introduced or addressed`

## Rollback Plan (v1.1+)

**Required for destructive changes. Format:**

- Trigger Condition: `none | condition that would trigger rollback`
- Rollback Steps:
  1. `git revert <commit-hash>`
  2. `restore <backup-files>`
  3. `redeploy <if applicable>`
- Rollback Verification:
  - [ ] Functionality verified
  - [ ] Data integrity verified
  - [ ] No side effects observed

## State Plan

- Checkpoint Expectation: `none | path | artifact name`
- Resume Artifacts: `none | path`

## Verification Plan

### Backend

- `command`

### Frontend

- `command`

### Browser / Smoke

- `command or none`

## Linkage

- Task ID: `YYYY-MM-DD-task-name`
- OpenSpec Change: `openspec/changes/<name>/` | none
- Plan References: `plan references`, workflow references, or resumable execution artifacts | none
- Evidence Directory: `.harness/evidence/<task-id>/`
- Review File: `.harness/evidence/<task-id>/review.md` | none

## Evidence Required

- command result summary
- screenshots if UI changed
- smoke JSON if browser flow changed
- runtime logs / metrics / traces / performance signal, or explicit runtime gap if the task is runtime-sensitive
- session economics snapshot or explicit gap if the task is long-running, delegated, or cost-sensitive
- review summary

## Human Gates

- <gate or none>

## Completion Checklist

- [ ] Layer and boundary declared
- [ ] Contract anchors read
- [ ] Tests or checks updated
- [ ] Verification run or exception recorded
- [ ] Evidence saved or summarized
- [ ] Docs updated if contracts changed
- [ ] Review completed
```

`Execution Roles`、`Stop Points`、`State Plan`、`Context Strategy` 是可选 section，但一旦仓库合同要求或任务显式声明这些 section，内容就必须完整、可解释、可校验。

为落实 `EXECUTION_GUARDRAILS.zh.md`，对 `non-trivial` 任务，默认推荐补齐这三个短 section：

- `## Assumptions and Open Questions`
- `## Minimum Viable Approach`
- `## Success Criteria`

它们可以很短，但不应缺席于需要澄清假设、控制复杂度、定义可证伪完成信号的任务。

对长任务、高上下文任务、跨 session 任务或涉及敏感信息的任务，推荐补 `## Context Strategy`。它用于显式记录：

- 这次任务先读哪些入口源
- 上下文检索是否遵循 `entry -> summary -> raw`
- 优先使用哪些结构化 retrieval helper，例如 codegraph、graph report 或 wiki hot cache
- 重复出现的上下文应提升到哪个 repo-owned memory surface
- 本轮执行默认保持多简洁的响应预算
- 哪些信息必须脱敏、只本地保留，或不得写入共享 artifact

它的目的不是增加文书，而是把上下文加载顺序和隐私边界写清楚，避免下一次 handoff 或 resume 重新大范围回放。

`Success Criteria` 里的 `Economics Watch` 是可选信号，用于长会话、带 delegation 或成本敏感任务。目标不是让所有任务都围绕 token 优化，而是在这类任务里显式观察 context replay、重试、cache 和费用是否开始反噬吞吐。

`Structural Scope` 对 trivial 任务可写 `none`；对 `non-trivial`、跨层、runtime-sensitive、权限/菜单/i18n/审计/生成器/动态模块相关任务，默认应补最小受影响子图说明。它的目的不是要求维护全仓架构图，而是让实现者和 reviewer 审查同一个结构范围。

## 3. Trivial 任务

以下任务可以不创建 task packet：

- typo 修复
- 不影响行为的文档补充
- 只读诊断
- 单文件小范围格式修复

但如果 trivial 任务触碰权限、菜单、schema、i18n、审计、安全边界、发布流程或上游/下游合同关系，必须升级为 task packet。

## 4. Human Gate 规则

任务包必须显式列出终验或策略级 human gates（通常为维护者最终功能/视觉验收，或跨仓正式发版签发）；无额外中途门禁时写 `Final visual/functional acceptance only` 或 `none`。

已纳入 `Scope -> In` 授权的可逆改动（如业务/系统迁移、权限/菜单/审计/i18n 变更、范围内旧代码清理）属于**高证据/独立审查触发项**，在中间开发循环自主完成并经门禁与独立只读审查闭环，**不得作为中途暂停向维护者重复请示的停点**。仅下列事项需维护者决策：

- 扩大既定 `In / Out` 范围或引入未授权外部运行时依赖/外部服务
- 跨仓库核心继承锁升级、正式 Release tag 发布或下游 override 上游共享行为
- 门禁阻断策略豁免或外部不可逆生产环境变更

## 5. 工具使用

工具 adapter 可以把 task packet 转换成自己的执行格式，但不得丢失：

- layer
- harness template and coverage dimensions
- scope
- execution roles when declared
- stop points when declared
- state/checkpoint expectations when declared
- context strategy when declared
- contract anchors
- verification plan
- evidence required
- human gates

## 6. Machine-Readable Linkage

以下字段是 task packet 与后续 artifact 的最小闭环键：

- `Task ID`：主键，必须与文件名 `<task-id>.task.md` 一致
- `Evidence Directory`：必须指向 `.harness/evidence/<task-id>/`
- `Review File`：如保留 review artifact，必须指向 evidence 目录下文件
- `OpenSpec Change`：如任务来自 OpenSpec，必须显式记录 change 路径；否则写 `none`
- `Plan References`：如任务来自 plan、workflow journal 或等价 artifact，必须显式记录；否则写 `none`（legacy Superpowers plan / OMX goal / codex-flow journal 引用对历史任务仍然有效）

这组 linkage 字段用于把 `OpenSpec change / plan or workflow reference / task packet / evidence / review` 串成可追踪链路。

