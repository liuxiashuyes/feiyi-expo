# 角色分工与 Skill 配置

> 本课程要求「每组限 1 人」，因此由 5 个子代理并行模拟 5 个角色，交付物仍按 5 个角色分别产出，用于答辩说明分工与协作流程。

## 一、角色 → 子代理 → 交付物

| 编号 | 角色（考核文档表 2） | 子代理 | 职责 | 交付物 | 目录所有权 |
|---|---|---|---|---|---|
| R1 | 组长/产品经理 | `pm-agent` | 需求拆解、功能优先级、接口契约、进度、协调、答辩主讲 | 《需求与设计说明书》、《接口文档》、进度表、答辩 PPT | `docs/`、`README.md` |
| R2 | 后端开发 | `server-agent` | 数据库设计、接口实现、鉴权与限流、接口文档 | Express 项目、`schema.mysql.sql`、接口文档、自测报告 | `server/` |
| R3 | 前端开发（PC） | `admin-agent` | 管理端界面、通用 CRUD、图表看板 | Vue 3 项目 | `admin/` |
| R4 | 前端开发（移动） | `mobile-agent` | 移动端应用、主题 Token、讲解播放器 | uni-app 项目 | `mobile/` |
| R5 | 素材与测试 | `asset-qa-agent` | AIGC 素材、测试、合规检查 | 素材包、测试报告、合规清单 | `assets/`、`docs/qa/` |

## 二、Skill 配置清单

| 角色 | Skill / 工具 | 用途 | 状态 |
|---|---|---|---|
| R1 | `workbuddy-docx` | 生成/美化《需求与设计说明书》等 Word 交付物 | 已具备 |
| R1 | `workbuddy-pptx` | 答辩 PPT（结构：背景→演示→AI 亮点→取舍） | 已具备 |
| R1 | `github` | 建仓、分支、PR 流程 | 已连接（本地仓库可直接 `git init`） |
| R2 | —（Node 原生能力） | Express 分层、Knex 迁移与种子 | 无需 Skill |
| R3 / R4 | `frontend-design` | Design Token、页面结构、视觉规范落地 | 已具备 |
| R5 | ImageGen | AIGC 图片（纹样、氛围图、示意图） | 内置工具 |
| R5 | VideoGen | 首页 15s 氛围短片、答辩演示片段 | 内置工具 |
| R5 | `playwright-cli` | 双端截图、E2E 冒烟、合规证据 | 已具备 |
| R5 | `baoyu-compress-image` | 素材压缩（WebP / 体积控制） | 已具备 |
| M6 | `发布为应用`（sites） | 生成公网预览链接，供答辩演示 | 已具备 |

> 结论：当前环境无需额外安装 Skill，五个角色所需能力均已就位。

## 三、协作规则

1. **单一事实源**：接口以 `docs/02-api.md` 为准，前端不自行假设字段名；表结构以 `server/db/schema.mysql.sql` 为准。
2. **文件不交叉**：每个子代理只写自己目录，跨目录改动须由 pm-agent 协调。
3. **契约先行**：M2 开始前 `02-api.md` 冻结 v1.0，后续变更记 `CHANGELOG`。
4. **验证留痕**：每个角色完成后提交自检证据（命令输出或截图），由 R5 汇总。
5. **命名与风格统一**：两端共用 `.lingma/rules`（后端 camelCase 输出、前端 kebab-case 文件、错误提示统一中文）。
