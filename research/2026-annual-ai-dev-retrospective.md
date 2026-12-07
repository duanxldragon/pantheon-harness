# 2026 年度 AI 开发实证复盘（Pantheon 三仓 + Codex/Claude 会话）

> 复盘周期：2026-03 至 2026-12  
> 数据来源：本地 Codex 历史（953 线程 / 5,151 提示词 / 171.1 亿 tokens）、Claude Code 历史（343 会话 / 2,002 记录 / 40+ 记忆档案）以及 `pantheon-harness`（40 commits）、`pantheon-base`（738 commits）、`pantheon-ops`（206 commits）共 984 次提交。  
> 对应极简复用套件：[examples/lean-starter-kit/](../examples/lean-starter-kit/README.md)

## 1. 全年演进四阶段

1. **狂飙探索期（2026.03–05）**：快速搭起 `pantheon-base` 与 `pantheon-ops`，同时大量引入社区技能包（`gstack`、`superpowers`、`openspec`、OMX 等），在 UI 样式和跨仓同步上开始暴露反复返工痛点。
2. **重度治理期（2026.06–07）**：独立抽出 `pantheon-harness`，固化“三权分立”、Task Packet、PR 门禁与 SonarCloud 清零，治理体系成型但同步带来显著仪式负担。
3. **觉醒做减法（2026.07–09）**：执行两次模型时代退役审查（v1.4.0，清理 46 个仓库孤儿 Skill + 39 个用户环境 gstack Skill），确立**维护者三触点契约**，将 UI 与编码痛点固化为机械门禁（`check-ui-contract` / `check-encoding`），引入 CodeGraph 与增量审查基线（单线程 Codex 均值 Token 降幅超 75%）。
4. **真机收口与能力适配（2026.10–12）**：升级至 Harness v1.5.0（`capability-adaptive-delivery`，回归单主 Agent 默认闭环），完成 `pantheon-ops` 在真实集群的 9/9 域端到端、397/397 Playwright 烟测与 80/80 Go `-race` 验收。

## 2. 做对的 6 件核心大事（永久保留）

1. **锚定“领域架构师 + 真实验收官”定位**：不和 AI 抢手写代码，牢牢掌控分层边界（`platform / system/* / business/*`）与真实业务场景验收。
2. **真机 + 隔离栈验收底线**：绝不轻信 Mock 单测 PASS；真机验收直接捕获大量隐蔽缺陷（如 Velero `spec.suspend` 静默丢弃、Ingress 缺写入路径、Windows `filepath.Dir` 破坏远端 SFTP 路径、登录日志 GORM `default:1` 吞失败态）。
3. **Ratchet Loop（棘轮机制）**：同类坑反复出现时，升级为确定性机械门禁（编码检查、UI 契约检查、发布四件套资产校验），而不是反复口头提醒 AI。
4. **模型时代退役判据**：**防旧模型能力弱点的约束随模型升级退役；防 runtime 概率性失误与责任边界的资产保留**。
5. **维护者三触点契约**：人只在 ①需求澄清（一次问完）②质量门禁策略 ③最终视觉/功能验收 介入，中间过程交由 AI 自主推进。
6. **结构检索 + 审查基线控本**：用 CodeGraph 替代盲目 grep/读全仓，用审查基线替代重复全量通读。

## 3. 踩过的 7 大坑与弯路（永久避坑）

| # | 痛点现象 | 实证指标 | 根因与对策 |
|---|---|---|---|
| 1 | **治理仪式反噬交付** | Base/Ops 61%–65% 的 Git 跟踪文件在 `.harness/`；`failure-registry` 后半段过半条目在修治理检查器本身 | 把重型过程文档/PR 模板校验从阻断降为观察，Git 只留活代码、活测试、活契约；过程日志进 `.gitignore` 或 CI artifact |
| 2 | **无限全面审计死循环** | 4 月至 12 月对 Base 做了约 10 轮“企业级可交付评估” | 禁止向 LLM 提开放式“距离企业级还差什么”；底座采取**下游真实缺口拉动演进**，审计必须限定在具体用户旅程的 P0/P1 阻断项 |
| 3 | **工具/Skill 囤积与死板三权分立** | 一度堆叠 80+ Skills 与多 CLI 强接力，上下文污染、跨工具交接中断、Windows 弹窗频发 | 坚持单主 Agent 默认闭环（v1.5.0），只保留 2–3 个高频不可替代 Skill（如 `grill-me`、`impeccable`） |
| 4 | **“继续”驱动的巨型会话失血** | Codex 38.5%（1,984 条）、Claude 21.5%（350 条）提示词是“继续/继续完成未完成的任务”；单线程峰值 2.93 亿 tokens | 用《一页任务卡》强锁单会话 = 1 个可验收垂直切片，做完即开新会话 |
| 5 | **静态扫描（Sonar）心理代偿** | 反复开启/移除 Sonar，花大量精力在 YAML/测试字面量清零 Code Smell | 严格分层：Bug/高危安全/核心契约阻断；Code Smell/样式异味仅作观察项定期处理 |
| 6 | **个人期过早引入重型多仓打包** | Ops `.foundation/` 堆积 45 个历史版本达 2.45 GB，且多次发生发布零资产或共享导出删炸下游 | 架构匹配团队规模；清理过期本地缓存，只保留当前锁定版本 |
| 7 | **AI 横向复制债 + Windows 环境摩擦** | 同一底座中租户包装复制 11 处、分页复制 13 处、ID 解析 35 处；Windows TSan/路径/schannel 消耗巨大 | 在 `ARCHITECTURE.md` 显式列出强制复用的公共 Helper 清单；Linux 目标栈与 `-race` 优先在 Docker/WSL2 执行 |

## 4. 可直接复用的落地套件

上述经验已全部提炼为 5 文件极简项目启动模板，可直接复制到任意新项目根目录开箱使用：

- [examples/lean-starter-kit/README.md](../examples/lean-starter-kit/README.md)
