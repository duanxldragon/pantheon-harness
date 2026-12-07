# <项目名称> 架构边界与复用清单

> 本文件保持 ≤ 150 行。核心使命只有一个：**防止 AI 在每个模块里各自重写一套基础设施代码（横向复制粘贴债）**。

## 1. 目录与分层边界

```text
<project-root>/
├── backend/
│   ├── pkg/           # 公共基础能力（所有模块强制复用）
│   ├── internal/      # 启动装配、中间件、配置
│   └── modules/
│       ├── system/    # 系统域（认证、用户、角色、权限、审计）
│       └── business/  # 业务域（只依赖 pkg 与公开契约，不直连 system 内部表/Service）
└── frontend/
    └── src/
        ├── api/       # 统一 HTTP 客户端与错误拦截
        ├── components/# 公共表格/表单/布局组件
        └── modules/   # 业务页面切片
```

## 2. 强制复用的公共 Helper 清单（写新模块前必查）

> **规则**：下表已列出的能力，禁止在具体业务 Handler / Service / 页面里重新手写。

| 能力类别 | 唯一规范实现路径 | 禁止的反模式 |
|---|---|---|
| 分页参数归一化 | `<backend/pkg/common/pagination.go>` | 在每个 list 接口手写 `page <= 0` / `limit > 100` |
| 路径 ID / 参数解析 | `<backend/pkg/common/params.go>` | 在每个 handler 手写 `ParseUint` + 重复 400 响应 |
| 租户 / 数据权限作用域 | `<backend/pkg/tenant/scope.go>` | 每个 service 复制一套 `WithTenantContext` 包装 |
| 统一错误响应与错误码 | `<backend/pkg/common/response.go>` | 直接返回裸 `500` 或硬编码非 i18n 中文报错 |
| 出站 HTTP / SSRF 防护 | `<backend/pkg/security/ssrf>` | 直接 `http.DefaultClient.Get(userURL)` |
| 前端统一请求与鉴权 | `<frontend/src/api/client.ts>` | 页面内裸写 `fetch`/`axios` 或手动拼 token |
| 前端列表页标准布局 | `<frontend/src/components/AppTable>` | 各页面自造一套分页条、工具栏和空态 |

## 3. 核心状态机与数据模型摘要

> 开工前用纯文字写清最关键的 2–3 个实体状态流转和权限归属，减少 AI 猜测：

- **实体 A**：`draft -> active -> archived`（归属维度：`<tenant_id / scope_id>`）
- **权限模型**：`<RBAC / 数据范围 / 敏感操作二次校验规则>`

## 4. 跨模块交互约定

- 业务模块之间优先通过显式 Go interface / 领域事件通信，不直接跨模块操作对方数据库表。
- 数据库变更必须走版本化迁移文件，禁止只改 struct 等 AutoMigrate 碰运气。
