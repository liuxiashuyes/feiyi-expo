# 拾遗 · 广绣数字馆

非遗文化数字化展览（课程综合大作业）。以**粤绣（广绣）**为内容主体：PC 管理端负责内容生产与审核，移动端 H5 负责公众观展，Express 提供接口，MySQL 存储。

| 层 | 技术 | 目录 |
|---|---|---|
| 后端 | Node 22 + Express 4 + Knex + MySQL 8.4 | `server/` |
| 管理端 | Vue 3 + Vite + Element Plus + Pinia | `admin/`（M3） |
| 移动端 | uni-app（Vue 3，H5 优先） | `mobile/`（M4） |
| 素材 | AIGC 图片/音频/视频 + 授权登记 | `assets/`（M5） |
| 文档 | 需求、接口、自测、测试、合规 | `docs/` |

## 仓库与分支规范

**仓库地址**：https://github.com/liuxiashuyes/feiyi-expo

| 分支 | 用途 |
|---|---|
| `main` | 可交付版本，只接受来自 `develop` 的合并（`--no-ff`），每次交付打 `vX.Y.Z` 标签 |
| `develop` | 集成分支，功能分支在此汇合 |
| `feature/<模块>` | 功能开发，例：`feature/admin`、`feature/mobile`、`feature/assets` |
| `fix/<问题>` | 缺陷修复，例：`fix/spa-fallback` |

提交信息格式 `<type>(<scope>): <说明>`，`type ∈ feat / fix / docs / test / chore / refactor`，`scope ∈ server / admin / mobile / assets / docs`。
例如：`feat(admin): 图集页接入授权字段`。两端共用的编码规范见 `.lingma/rules/project-rules.md`。

当前版本：`v1.0.1`（2026-12-07：补 SPA 回退、按需引入、灵码规范与证据刷新）。

## 快速开始（后端）

```bash
# 1. 启动 MySQL（已装在 D 盘，计划任务方式）
powershell -Command "Start-ScheduledTask -TaskName MySQL84"

# 2. 装依赖 + 建表 + 灌数据
cd server
npm install
npm run migrate
npm run seed

# 3. 启动
npm run dev          # http://localhost:3000
```

- 健康检查：`GET http://localhost:3000/health`
- 账号：`admin / Admin@2026`（管理员）、`editor / Editor@2026`（编辑）
- 数据库：`feiyi_expo`，应用账号 `feiyi / Feiyi@2026`（`.env` 中配置）

无 MySQL 时可切 SQLite：`.env` 改 `DB_CLIENT=sqlite`，再执行 `npm run migrate && npm run seed`（已实测通过）。

## 管理端（PC）

```bash
cd admin
npm install
npm run dev          # http://127.0.0.1:5173
npm run build        # 产物在 dist/
npm run preview      # http://127.0.0.1:4173（已配置 /api 与 /uploads 代理）
```

- 十个页面：登录、概览、项目、图集与素材、时间轴、工序、传承人、文章与讲解、留言审核、账号设置
- 设计 Token 与《需求与设计说明书》5.2 一致，Element Plus 主题色覆盖为绛红 `#B93B28`
- 截图自检：`node scripts/screenshots.mjs`（输出 `docs/qa/screens/`，同时记录控制台报错）

## 移动端（H5 / uni-app）

```bash
cd mobile
npm install
npm run dev:h5       # http://127.0.0.1:5174
npm run build:h5     # 产物 dist/build/h5（可直接静态托管）
```

- 七个页面：首页（卷轴开场）· 展馆（图集网格 + 大图预览）· 时间轴（横向节点轴）· 工序（八道工序）· 听讲解（立绘 + 逐句字幕）· 展品详情（swiper + 收藏）· 我的（收藏 / 留言板 / 关于与声明）
- 首页与三个 Tab 页使用自定义导航（`navigationStyle: custom`），子页保留原生返回栏
- 讲解播放器双模式：有 `audioUrl` 走真实音轨（`innerAudioContext`），无音频时进入「字幕预览模式」按时间轴推进，页面明确标注，不用假播放糊弄
- 截图自检：`node scripts/screenshots-mobile.mjs`（iPhone 390×844 视口，输出 `docs/qa/screens-mobile/`）

## 部署（单端口）

构建两端后，`server` 会同时托管前端产物，**一个进程即可运行整套系统**：

```bash
cd admin && npm run build          # 产物映射到 /admin/
cd ../mobile && npm run build:h5   # 产物映射到 /
cd ../server && node app.js        # http://127.0.0.1:3000
```

| 入口 | 地址 | 说明 |
|---|---|---|
| 移动端 H5 | `http://127.0.0.1:3000/` | 构建产物 `mobile/dist/build/h5` |
| 管理端 | `http://127.0.0.1:3000/admin/` | 构建产物 `admin/dist`，base 为 `/admin/` |
| 接口 | `http://127.0.0.1:3000/api/**` | — |
| 素材 | `http://127.0.0.1:3000/uploads/**` | WebP 图 + MP3 音频 |

前端未构建时静态托管自动跳过，不影响开发模式。

## 答辩材料

| 文件 | 说明 |
|---|---|
| `答辩-拾遗广绣/答辩-拾遗广绣.pptx` | 10 页答辩 PPT（16:9，新中式朱墨：绛红/旧金/素绢，含移动端与管理端真实截图） |
| `docs/08-答辩讲稿.md` | 2 分钟演示脚本（按秒）+ 14 条随机提问准备 + 演示前检查清单 + 录屏操作步骤 |
| `dist-submit/<学号>-<姓名>-综合大作业-演示.mp4` | 2 分钟演示录屏（按 `docs/08` 第五节自录，110–125 秒） |

源文件在 `答辩-拾遗广绣/slides/*.slide`，改稿后重新合成：`slidep upsert-dsl 答辩-拾遗广绣/答辩-拾遗广绣.pptx --dsl-file <文件> --page-index <0起页码>`。

## 打包提交

```bash
python scripts/package.py <学号> <姓名>
```

生成 `dist-submit/<学号>-<姓名>-综合大作业-doc.zip`（文档与证据）与 `-src.zip`（源码，已排除 node_modules / dist / logs）。

## 常用脚本

| 命令 | 作用 |
|---|---|
| `npm run reset`（server） | 回滚 → 重建 → 重灌种子（开发用） |
| `node server/scripts/api-selftest.js` | 33 条接口自测，结果写 `docs/qa/api-selftest.json` |
| `node server/scripts/compliance-check.js` | 8 项合规检查，结果写 `docs/qa/compliance.json` |
| `node server/scripts/clean-qa-residue.js` | 清理自测写入的测试留言 / 草稿项目 / 测试上传文件 |
| `node server/scripts/capture-samples.js` | 采集真实请求/响应样例，用于接口文档 |
| `node scripts/screenshots.mjs` | 管理端 10 张截图 + 控制台报错采集（默认 5173，可用 `ADMIN_BASE` 指向 4173） |
| `node scripts/screenshots-mobile.mjs` | 移动端 7 张截图（390×844） |
| `python scripts/package.py <学号> <姓名>` | 生成 doc / src 两个提交压缩包 |

## 文档索引

| 文件 | 内容 |
|---|---|
| `docs/00-角色分工与Skill配置.md` | 5 个子代理 → 五角色映射、Skill 清单 |
| `docs/01-需求与设计说明书.md` | 功能优先级、表结构、接口清单、原型、色阶 |
| `docs/02-api.md` | 30 个接口 + 真实请求响应样例 + 错误码 |
| `docs/03-接口自测报告.md` | 六项必检 + 33 条用例 + 已知限制 |
| `docs/04-测试报告.md` | 接口/合规/渲染/构建四类结果、缺陷记录、证据索引 |
| `docs/05-素材来源与授权清单.md` | 6 张 AIGC 图 + TTS 音频的逐条来源与授权 |
| `docs/06-AI使用声明.md` | 工具、环节、提示词要点、人工修改、边界承诺 |
| `docs/07-prompts.md` | 图像与语音提示词原文台账 |
| `docs/08-答辩讲稿.md` | 2 分钟脚本、问答准备、录屏步骤 |
| `docs/09-通义灵码使用记录.md` | 灵码实际作用、证据路径、与首版声明的更正 |
| `.lingma/rules/project-rules.md` | 两端共用编码规范（命名 / 样式 / 错误处理 / 提交） |
| `docs/qa/` | 自测与合规证据（JSON + 截图） |

## 内容口径

非遗事实以中国非物质文化遗产网为准：粤绣（广绣），项目序号 319，编号 Ⅶ-20，2006 年第一批，传统美术，申报地区广东省广州市，保护单位广州市文化馆。所有 AIGC 素材须在图注与字段中标注，禁止作为文物实物证据使用。
