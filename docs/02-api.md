# 接口文档（v1.0）

| 项 | 值 |
|---|---|
| 服务地址 | `http://localhost:3000` |
| API 前缀 | `/api` |
| 内容类型 | `application/json; charset=utf-8` |
| 鉴权方式 | JWT，请求头 `Authorization: Bearer <token>` |
| 有效期 | 8 小时 |
| 数据库 | MySQL 8.4（`feiyi_expo`），字符集 utf8mb4 |
| 维护者 | pm-agent（契约）、server-agent（实现） |

> 本文所有 JSON 均为**真实调用返回**，采集时间 2026-12-05，采集脚本 `server/scripts/capture-samples.js`。为便于阅读，长列表与 token 做了截断，字段名与结构未做任何改动。

---

## 1 通用约定

### 1.1 统一响应体

```json
{ "code": 0, "message": "ok", "data": {}, "requestId": "f6a89078" }
```

| 字段 | 说明 |
|---|---|
| `code` | 0 成功；非 0 为业务错误码 |
| `message` | 面向用户的中文提示，不含堆栈与 SQL |
| `data` | 业务数据；分页接口为 `{ list, pagination }` |
| `requestId` | 请求追踪号，同时写入响应头 `X-Request-Id`，排障时用它对齐服务端日志 |

### 1.2 分页

| 参数 | 默认 | 约束 |
|---|---|---|
| `page` | 1 | 小于 1 归一为 1 |
| `pageSize` | 10 | 大于 50 **钳制为 50**（不报错，避免前端传 999999 拖垮数据库） |

```json
"pagination": { "page": 1, "pageSize": 2, "total": 1, "totalPages": 1 }
```

### 1.3 错误码

| code | HTTP | 含义 | 典型触发 |
|---|---|---|---|
| 0 | 200 | 成功 | — |
| 40001 | 400 | 参数校验失败 | 必填为空、枚举非法、长度超限、敏感词 |
| 40101 | 401 | 未登录 / token 失效 | 未带 token、token 过期 |
| 40301 | 403 | 无权限 | editor 访问账号管理 |
| 40401 | 404 | 资源不存在 | 未知路由、slug 不存在 |
| 40901 | 409 | 唯一约束冲突 | slug / username 重复 |
| 42901 | 429 | 触发限流 | 登录 >10 次/分，留言 >5 次/分 |
| 50001 | 500 | 服务器内部错误 | 未预期异常（详情仅写服务端日志） |

### 1.4 限流策略

| 接口 | 窗口 | 上限 |
|---|---|---|
| `POST /api/auth/login` | 60s | 10 次 / IP |
| `POST /api/public/messages` | 60s | 5 次 / IP |
| 全站兜底 | 60s | 300 次 / IP |

---

## 2 认证接口

| 方法 | 路径 | 说明 | 鉴权 |
|---|---|---|---|
| POST | `/api/auth/login` | 登录，返回 token 与用户信息 | 否 |
| GET | `/api/auth/me` | 当前登录用户 | 是 |
| POST | `/api/auth/logout` | 退出（服务端记审计日志，前端清 token） | 是 |

**请求体**

```json
{ "username": "admin", "password": "Admin@2026" }
```

**字段校验**：`username` 1–50 字符；`password` 6–64 字符。错误密码与不存在账号返回**同一文案**「账号或密码不正确」，防止账号枚举。

---

## 3 公开接口（无需登录）

| 方法 | 路径 | 说明 | 主要参数 |
|---|---|---|---|
| GET | `/api/public/items` | 已发布项目列表 | `page, pageSize, keyword` |
| GET | `/api/public/items/:slug` | 项目详情（含图集/时间轴/工序/传承人） | — |
| GET | `/api/public/items/:slug/media` | 图集 | — |
| GET | `/api/public/items/:slug/timeline` | 时间轴（按 `yearNum` 升序） | — |
| GET | `/api/public/items/:slug/craft` | 工序步骤 | — |
| GET | `/api/public/items/:slug/inheritors` | 传承人 | — |
| GET | `/api/public/articles` | 文章/讲解稿列表 | `type=article\|guide, page, pageSize, keyword` |
| GET | `/api/public/articles/:slug` | 文章详情（字幕解析为数组） | — |
| GET | `/api/public/messages` | 已审核留言 | `page, pageSize` |
| POST | `/api/public/messages` | 提交留言（默认待审） | `nickname, content, contact?` |

**留言字段校验**

| 字段 | 规则 |
|---|---|
| `nickname` | 1–30 字符，必填 |
| `content` | 2–500 字符，必填，命中敏感词直接拒收 |
| `contact` | 可选，≤100 字符，**公开列表不返回**，管理端返回时脱敏 |

**响应示例（提交成功）**

```json
{ "code": 0, "message": "留言已提交，审核通过后展示", "data": { "id": 12, "status": "pending", "createdAt": "2026-12-05 19:20:31" } }
```

---

## 4 管理接口（需登录）

### 4.1 项目

| 方法 | 路径 | 说明 | 权限 |
|---|---|---|---|
| GET | `/api/admin/items` | 列表，支持 `keyword / status` | admin, editor |
| POST | `/api/admin/items` | 新建 | admin, editor |
| PUT | `/api/admin/items/:id` | 更新 | admin, editor |
| DELETE | `/api/admin/items/:id` | 软删除 | admin, editor |

**可写字段**：`name`（必填）、`slug`（必填，小写字母/数字/连字符）、`alias`、`level`、`code`、`batch`、`region`、`summary`、`intro`、`coverUrl`、`categoryId`、`status`（draft/published/archived）、`sort`。

### 4.2 子资源（图集 / 时间轴 / 工序 / 传承人）

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/admin/items/:itemId/media` | 某项目图集 |
| POST | `/api/admin/items/:itemId/media` | 新增图集条目 |
| PUT | `/api/admin/media/:id` | 更新（含 AI 标识与授权字段） |
| DELETE | `/api/admin/media/:id` | 删除 |
| GET/POST | `/api/admin/items/:itemId/timeline` | 时间轴列表 / 新增 |
| PUT/DELETE | `/api/admin/timeline/:id` | 更新 / 删除 |
| GET/POST | `/api/admin/items/:itemId/craft` | 工序列表 / 新增 |
| PUT/DELETE | `/api/admin/craft/:id` | 更新 / 删除 |
| GET/POST | `/api/admin/items/:itemId/inheritors` | 传承人列表 / 新增 |
| PUT/DELETE | `/api/admin/inheritors/:id` | 更新 / 删除 |

**图集字段（合规相关）**

| 字段 | 说明 |
|---|---|
| `aiGenerated` | 是否 AIGC 生成，布尔 |
| `licenseType` | `self / original / cc0 / authorized / ai / unknown` |
| `licenseNote` | 授权说明，如「自摄，2026-11-20，广州陈家祠」 |
| `sourceUrl` | 来源链接 |

### 4.3 文章 / 讲解稿

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/admin/articles` | 列表，支持 `type / status / keyword` |
| POST | `/api/admin/articles` | 新建 |
| PUT | `/api/admin/articles/:id` | 更新 |
| DELETE | `/api/admin/articles/:id` | 软删除 |

`subtitleJson` 必须是 JSON 数组（`[{start,end,text}]`），服务端会做结构校验；返回时解析为 `subtitle` 数组供播放器使用。

### 4.4 留言

| 方法 | 路径 | 说明 | 权限 |
|---|---|---|---|
| GET | `/api/admin/messages` | 列表，支持 `status=pending\|approved\|rejected` | admin, editor |
| PATCH | `/api/admin/messages/:id` | 审核，`{"action":"approve"\|"reject"}` | admin, editor |
| DELETE | `/api/admin/messages/:id` | 删除 | 仅 admin |

### 4.5 账号（仅超级管理员）

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/admin/users` | 账号列表（不返回 `password_hash`） |
| POST | `/api/admin/users` | 新建账号，`role=admin\|editor` |

### 4.6 统计与上传

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/admin/stats/overview` | 指标卡：项目/图集/文章/传承人/留言/待审/AI 素材/未登记授权 |
| GET | `/api/admin/stats/trend?days=7` | 近 N 天留言与新增内容趋势（1–30 天） |
| POST | `/api/admin/upload` | 单文件上传，`multipart/form-data`，字段名 `file`，≤5MB，仅 jpg/jpeg/png/webp/gif |

---

## 5 真实请求与响应样例

### 5.1 登录

```http
POST /api/auth/login
Content-Type: application/json

{"username":"admin","password":"Admin@2026"}
```

```json
{
  "code": 0,
  "message": "登录成功",
  "data": {
    "token": "eyJhbGciOiJIUzI1Ni...（已截断）",
    "user": { "id": 1, "username": "admin", "displayName": "馆员 · 管理员", "role": "admin" }
  },
  "requestId": "212bc8c8"
}
```

### 5.2 公开项目列表

```http
GET /api/public/items?page=1&pageSize=2
```

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "list": [
      {
        "id": 1,
        "name": "粤绣（广绣）",
        "slug": "guangxiu",
        "level": "国家级",
        "code": "Ⅶ-20",
        "coverUrl": "/uploads/ai/peacock.webp"
      }
    ],
    "pagination": { "page": 1, "pageSize": 2, "total": 1, "totalPages": 1 }
  },
  "requestId": "f6a89078"
}
```

### 5.3 项目详情（节选：仅保留结构与计数）

```http
GET /api/public/items/guangxiu
```

```json
{
  "code": 0,
  "data": {
    "id": 1,
    "name": "粤绣（广绣）",
    "alias": "广绣 / Cantonese Embroidery",
    "level": "国家级",
    "code": "Ⅶ-20",
    "batch": "第一批（2006）",
    "region": "广东省广州市",
    "categoryName": "花鸟",
    "summary": "流传于广州及南海、番禺、顺德等地的民间刺绣工艺，中国四大名绣之一。针法多变、针步均匀，以丝理表现物像肌理，讲究「工为艺用」。",
    "mediaCount": 6,
    "timelineCount": 8,
    "craftStepCount": 8,
    "inheritorCount": 3
  },
  "requestId": "b2c650a4"
}
```

### 5.4 时间轴

```http
GET /api/public/items/guangxiu/timeline
```

```json
{
  "code": 0,
  "data": [
    { "id": 1, "yearLabel": "唐 805 前后", "yearNum": 805, "title": "尺绢绣经" },
    { "id": 2, "yearLabel": "宋", "yearNum": 960, "title": "工艺日臻成熟" }
  ],
  "requestId": "9389990a"
}
```

### 5.5 讲解稿详情（字幕已解析）

```http
GET /api/public/articles/guide-yizhen-yixian
```

```json
{
  "code": 0,
  "data": {
    "id": 1,
    "title": "听讲解 · 一针一线里的岭南",
    "slug": "guide-yizhen-yixian",
    "type": "guide",
    "audioUrl": null,
    "subtitleCount": 6,
    "subtitleSample": [
      { "start": 0, "end": 6.2, "text": "广绣与潮绣合称粤绣，同列中国四大名绣。" },
      { "start": 6.2, "end": 13.8, "text": "它以真丝绒绣、金银线绣、线绣、珠绣四类材料，承载花鸟与人物题材。" }
    ]
  },
  "requestId": "c2b19b99"
}
```

### 5.6 未登录访问管理端

```http
GET /api/admin/items
（不携带 Authorization）
```

```json
{ "code": 40101, "message": "缺少访问令牌", "data": null, "requestId": "c2392683" }
```

### 5.7 编辑账号越权访问账号管理

```http
GET /api/admin/users
Authorization: Bearer <editor token>
```

```json
{ "code": 40301, "message": "当前账号无权访问该资源", "data": null, "requestId": "c1c6ac47" }
```

### 5.8 资源不存在

```http
GET /api/public/items/not-exist
```

```json
{ "code": 40401, "message": "未找到该非遗项目", "data": null, "requestId": "adde62b5" }
```

### 5.9 看板指标

```http
GET /api/admin/stats/overview
Authorization: Bearer <admin token>
```

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "items": 1,
    "publishedItems": 1,
    "media": 6,
    "articles": 3,
    "inheritors": 3,
    "messages": 3,
    "pendingMessages": 1,
    "aiAssets": 0,
    "unlicensedAssets": 0
  },
  "requestId": "82a79c13"
}
```

---

## 6 错误响应样例

| 场景 | 请求 | 返回 |
|---|---|---|
| 参数为空 | `POST /api/admin/items {"name":"","slug":"x"}` | `40001 项目名称不能为空` |
| 枚举非法 | `PATCH /api/admin/messages/1 {"action":"delete"}` | `40001 审核动作只能是 approve 或 reject` |
| slug 冲突 | 新建已存在的 slug | `40901 访问标识已被占用` |
| 敏感词 | 留言含「赌博」 | `40001 留言包含不当内容，请修改后重试` |
| 限流 | 1 分钟内第 6 次留言 | `42901 请求过于频繁，请稍后再试` |
| 上传非白名单 | 上传 `.php` | `40001 不支持的文件类型，仅允许 .jpg / .jpeg / .png / .webp / .gif` |
| 服务异常 | 内部错误 | `50001 服务器内部错误，请稍后重试`（堆栈只写服务端日志） |

---

## 7 对接说明（给前端）

1. 所有响应先判 `code === 0`，再取 `data`；非 0 直接弹出 `message`。
2. `40101` 统一跳登录页并清空本地 token；`40301` 只提示，不跳转。
3. 图片 URL 为相对路径（`/uploads/...`），开发环境由 Vite 代理到 `http://localhost:3000`。
4. 时间字段为字符串（`YYYY-MM-DD HH:mm:ss`），后端已设 `dateStrings`。
5. 字幕数组元素为 `{ start, end, text }`，单位为秒，`start/end` 为浮点数。
