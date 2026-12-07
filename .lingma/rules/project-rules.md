# 拾遗 · 广绣数字馆 —— 工程统一规范（.lingma/rules）

> 本文件是 PC 管理端、移动端与后端**共用的一份事实源**。任何提示词只需引用本文件，不重复描述风格；
> 规范要改就改这里，不要在下游代码里「就地微调」。对应考核文档「任务3 步骤2」。

## 1 工程与边界

| 层 | 技术 | 目录 | 允许改动 |
| --- | --- | --- | --- |
| 后端 | Node 22 + Express 4 + Knex + MySQL 8 | `server/` | routes → controllers → services → dao 四层 |
| 管理端 | Vue 3.5 + Vite 5 + Element Plus 2.8 + Pinia | `admin/` | 页面、组件、api 封装 |
| 移动端 | uni-app（Vue 3，H5 优先） | `mobile/` | pages / components / api |
| 素材与文档 | AIGC 素材、测试证据、报告 | `assets/`、`docs/` | 仅追加，不改历史结论 |

- 两端**只通过 `/api` 通信**，前端不得直连数据库，不得在组件里拼 SQL 或写死后端地址。
- 接口约定以 `docs/01-需求与设计说明书.md` 与 `docs/02-api.md` 为准；实现与文档冲突时先改文档再改代码。
- 任何密钥、数据库口令只放 `server/.env`，**不进 Git、不进前端代码、不进日志**。

## 2 命名与文件

- 管理端组件文件 PascalCase（`Items.vue`）；移动端页面固定 `pages/<模块>/index.vue`（uni-app 约定优先于通用命名）。
- 组合式函数 `useXxx.js` 放 `composables/`，返回对象不返回数组。
- API 函数动词开头：`getXxx / createXxx / updateXxx / removeXxx`；列表统一返回 `{ list, total }`。
- 事件 kebab-case（`page-change`），必须显式 `defineEmits`；CSS 类名 kebab-case，页面根节点 `.page-xxx`。
- 布尔量以 `is/has/can` 开头；常量 UPPER_SNAKE；数据库字段 snake_case。

## 3 样式口径（两端一致）

- 设计 Token 单源：`docs/01` 第 5.2 节色阶。主色绛红 `#B93B28`，辅色孔雀蓝 `#2F666D`、旧金 `#AE7B31`，底色素绢 `#FDFBF5`，正文墨 `#1B1814`。
- 管理端覆盖 Element Plus 主题变量，不直接改组件内部类名做布局；间距用 8 的倍数。
- 移动端单位统一 `rpx`，字体基准 28rpx，行高 1.75；三 Tab 页用 `navigationStyle: custom`，子页保留原生返回。
- 禁止在业务页面写死 hex 色值，新增颜色先进 Token 表。

## 4 接口与错误处理（统一口径）

1. 响应体固定 `{ code, message, data, requestId }`，`code === 0` 为成功；分页数据放 `data.list` / `data.total`。
2. 错误码段位：`4xxxx` 参数/权限、`401xx` 未登录、`403xx` 越权、`429xx` 限流、`5xxxx` 服务端。错误文案面向用户，不暴露堆栈与 SQL。
3. 管理端 Axios 拦截器：`401` 清 token 并跳登录；其余错误统一 `ElMessage.error(message)`，页面不再各写一套提示。
4. 移动端 `uni.request` 封装同一套判定：非 0 弹 `uni.showToast`，401 回登录/首页；禁止各页面自定义 code 判断。
5. 分页参数一律经后端钳制（`page ≥ 1`、`pageSize ≤ 100`），前端不得假设后端不限量。
6. 所有管理接口必须过 `requireAuth`，写操作过 `requireRole(admin|editor)`；公开接口只暴露已发布内容。

## 5 数据与合规

- 查询只用 Knex 参数绑定，**禁止字符串拼接 SQL**；用户输入一律视为不可信。
- 前端渲染用户内容用 `{{ }}` 插值，**禁止 `v-html`**；上传只允许 jpg/jpeg/png/webp/gif 且校验 MIME。
- 素材必须带三件套字段：`ai_generated`、`license_type`、`license_note`；AIGC 图需图内水印 + 界面角标。
- 传承人信息不确定就留空（前端显示「待考」），**不猜、不补、不生成具名人物面孔**。

## 6 代码质量

- 每个模块交付前跑一次自测：`node server/scripts/api-selftest.js`、`node server/scripts/compliance-check.js`。
- UI 改动后跑截图自检：`node scripts/screenshots.mjs`（管理端）、`node scripts/screenshots-mobile.mjs`（移动端），控制台必须 0 报错。
- 不留 `console.log`、注释掉的死代码、`TODO` 占位；不留能跑但不解释的生成代码。
- 可解释性优先：看不懂的生成代码删掉重写，不靠「能跑就行」蒙混。

## 7 提交规范

- 分支：`main`（可交付）← `develop`（集成分支）← `feature/<模块>`；热修走 `fix/<问题>`。
- 提交信息：`<type>(<scope>): <说明>`，type ∈ feat / fix / docs / test / chore / refactor；scope 用 `server|admin|mobile|assets|docs`。
- 一次提交只做一件事；提交前确认 `node scripts/package.py` 能正常出包。
