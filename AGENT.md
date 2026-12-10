# AGENT.md — 健身 App 项目开发指南

> 本文件是本项目的**唯一事实来源**。任何 Agent 接手开发前必须先通读本文件，并严格按其中的技术选型、目录结构、数据模型、接口约定和验收标准执行。与本文件冲突的临时想法，先改本文件再写代码。

---

## 1. 项目定位

一个**手机优先的响应式 Web App**，浏览器输入网址即可使用，无需上架应用商店。核心是"练什么、怎么吃、用什么、怎么用"，外加一个橄榄球主题的社区小群作为差异化亮点。

### 1.1 已确认的产品决策

| 决策项 | 结论 |
| --- | --- |
| 产品形态 | 手机优先的响应式网页，单服务部署，局域网/公网均可访问 |
| 账号与聊天 | 自建 Node 后端 + SQLite + WebSocket（Socket.IO），真实多人实时聊天 |
| 内容来源 | **内置专业内容库为主 + AI 个性化生成为辅**，AI 不可用时自动回退内置模板 |
| 视觉风格 | 暗色运动科技风（深黑底 + 荧光绿高亮 + 大字号数据） |
| AI 模型 | OpenAI 兼容接口（`baseURL` + `apiKey` 走 `.env`），可接 DeepSeek / 豆包 / 智谱 / OpenAI |
| 运行环境 | 本地运行优先，代码同时满足可上云（环境变量化、单端口、Dockerfile 可选） |
| 附加能力 | 训练计时 + 打卡记录、身体数据与进度曲线、橄榄球知识库扩充 |

### 1.2 目标用户

- 健身 0–2 年的新手和进阶者，需要"拿来就能练"的成套计划。
- 想减脂/增肌/塑形，但不会自己排训练和饮食的人。
- 对橄榄球有兴趣、想找同好交流的人（会员群是留存钩子）。

### 1.3 不做的事（本期范围外）

- 不做支付、会员订阅、电商下单。
- 不做视频课程上传与转码（动作演示用静态图/示意图 + 文字步骤）。
- 不做社交动态流、私信、关注体系（只有群聊）。
- 不做原生 App 打包（PWA manifest 可作为后续增量，不在本期验收项）。

---

## 2. 功能清单

### 2.1 健身计划

必须覆盖 5 种计划形态：

| 类型 | 标识 | 说明 |
| --- | --- | --- |
| 三月计划 | `3month` | 12 周周期，分基础期/强化期/冲刺期，含每周训练安排与阶段目标 |
| 一月计划 | `1month` | 4 周周期，每周一个重点（适应/积累/强化/减量） |
| 一周计划 | `1week` | 7 天完整安排，含 2 个休息日或主动恢复日 |
| 一周五练 | `5day` | 5 个训练日 + 2 个恢复日，适合有一定基础者 |
| 一周三练 | `3day` | 3 个全身训练日 + 4 个恢复日，适合新手/时间少的人 |

**生成方式（双通道）：**

1. **内置匹配**：用户选择 目标（减脂/增肌/塑形/力量/体能）× 水平（新手/进阶）× 每周天数 × 器械条件（徒手/家用哑铃/健身房）× 单次时长，从内置内容库直接命中成套计划。
2. **AI 个性化**：在匹配基础上，叠加用户身体数据（身高/体重/体脂/年龄/性别）、伤病限制、偏好动作，调用大模型生成个性化计划。

**硬性规则：**

- AI 返回必须是**严格 JSON**，通过 Zod 校验；校验失败自动重试 1 次；仍失败则回退内置匹配结果，并在界面标注"已为你匹配标准计划"。
- 生成结果可保存到"我的计划"，可反复查看，不重复调用 AI。
- 同一用户 24 小时内 AI 生成次数上限 10 次（防刷）。

### 2.2 健身饮食

- 基于身体数据与目标计算：BMR（Mifflin-St Jeor）、TDEE、目标热量、三大营养素配比。
- 提供：三餐 + 加餐方案、每餐示例食谱、食材替换建议、外食/外卖选择建议。
- 支持按目标切换（减脂缺口 300–500 kcal / 增肌盈余 200–300 kcal / 维持）。
- 内置至少 3 套完整饮食模板（减脂/增肌/维持），AI 可在其基础上个性化调整。

### 2.3 健身装备

- 分类：训练鞋、手套/助力带、护具（护膝/护腕/腰带）、服装、补剂、配件（筋膜枪/泡沫轴/跳绳）。
- 每个条目包含：适用场景、选购要点、价位区间、推荐人群、注意事项。
- 支持收藏。

### 2.4 器械介绍与使用方式

- 分类：自由重量（杠铃/哑铃/壶铃）、固定器械、绳索类、自重/功能性器械、有氧器械。
- 每个条目包含：目标肌群、**分步骤使用说明（3–6 步）**、常见错误、安全提示、替代动作、示意图。
- 必须带"安全提示"字段且不可为空——这是内容质量红线。

### 2.5 橄榄球板块（小惊喜）

- **橄榄球介绍**：起源、比赛形式（英式 Rugby Union / 美式 Football 的区分）、场地、得分方式、基本规则、常见位置与职责、术语表、观赛入门。
- **会员小群**：登录后可进入"橄榄球会员群"聊天室，实时收发消息，支持历史消息分页、在线人数、正在输入提示。
- 会员群用**邀请码**控制进入（邀请码放 `.env`，默认 `RUGBY2026`），未输入正确邀请码只能看介绍、不能进群。

### 2.6 附加能力

1. **训练计时 + 打卡**：训练执行页支持组间休息倒计时、组数/次数记录；完成一天训练后打卡入库；首页展示连续打卡天数。
2. **身体数据与进度曲线**：记录身高/体重/体脂/围度；折线图展示体重与体脂趋势；展示 BMI 与目标进度。
3. **橄榄球知识库扩充**：规则速查、位置图解、术语表、观赛清单。

---

## 3. 技术栈

### 3.1 前端

| 项 | 选型 | 说明 |
| --- | --- | --- |
| 框架 | React 18 + TypeScript（strict） | |
| 构建 | Vite | 开发热更新，产物交给后端托管 |
| 路由 | React Router v6 | |
| 样式 | TailwindCSS + CSS 变量 | 设计 token 统一在 `web/src/styles/tokens.css` |
| 状态 | Zustand（全局：登录态、用户档案）+ TanStack Query（服务端数据） | 不引入 Redux |
| 图表 | Recharts | 体重/体脂曲线 |
| 图标 | lucide-react | |
| 实时 | socket.io-client | |

### 3.2 后端

| 项 | 选型 | 说明 |
| --- | --- | --- |
| 运行时 | Node 20+（本机 22） | |
| 框架 | Express + TypeScript | |
| 数据库 | SQLite（better-sqlite3） | 开启 WAL；单文件 `server/data/app.db` |
| 实时 | Socket.IO | 与 Express 同端口 |
| 鉴权 | JWT（httpOnly Cookie）+ bcryptjs | 单服务同源，Cookie 比 localStorage 更安全 |
| 校验 | Zod | 所有入参必须校验 |
| AI | OpenAI 兼容 HTTP 接口（服务端内置 fetch 调用，无需额外 SDK） | 配置 `baseURL` + `apiKey`，兼容 DeepSeek / 豆包 / 智谱 / OpenAI |
| 日志 | pino | 结构化日志，开发环境 pretty |

### 3.3 工程形态

**单仓库 + npm workspaces，生产环境单端口。**

- `server` 启动时：先挂 `/api` 与 `/socket.io`，再把 `web/dist` 作为静态资源托管，并对非 `/api` 路径回退 `index.html`（SPA history 路由）。
- 开发时：`web` 用 Vite dev server（5173），通过 proxy 把 `/api`、`/socket.io` 转发到 `server`（3000）。
- 服务监听 `0.0.0.0`，启动时在控制台打印局域网访问地址（`http://192.168.x.x:3000`），方便手机直接扫码/输入访问。

---

## 4. 目录结构

```
健身app/
├─ AGENT.md
├─ package.json                  # workspaces: web, server；根脚本 dev/build/start
├─ .env.example                  # 所有环境变量样例，禁止提交真实 .env
├─ .gitignore
├─ server/
│  ├─ package.json
│  ├─ tsconfig.json
│  ├─ data/app.db                # 运行时生成，加入 .gitignore
│  └─ src/
│     ├─ index.ts                # Express + Socket.IO + 静态托管
│     ├─ env.ts                  # 环境变量读取与校验（启动即 fail-fast）
│     ├─ db/
│     │  ├─ index.ts             # 连接、WAL、迁移执行
│     │  ├─ schema.sql           # 建表语句（幂等）
│     │  └─ seed.ts              # 聊天室、示例数据初始化
│     ├─ middleware/
│     │  ├─ auth.ts              # JWT 校验，挂 req.user
│     │  ├─ error.ts             # 统一错误处理
│     │  └─ rateLimit.ts
│     ├─ routes/
│     │  ├─ auth.ts
│     │  ├─ profile.ts
│     │  ├─ body.ts
│     │  ├─ plans.ts
│     │  ├─ checkins.ts
│     │  └─ chat.ts
│     ├─ services/
│     │  ├─ ai.ts                # OpenAI 兼容调用、JSON 修复、重试
│     │  ├─ planEngine.ts        # 内置计划匹配算法
│     │  ├─ nutrition.ts         # BMR/TDEE/宏量计算
│     │  └─ profile.ts           # 训练档案读写
│     └─ sockets/chat.ts         # 房间、消息、在线人数、typing
└─ web/
   ├─ package.json
   ├─ vite.config.ts
   ├─ tailwind.config.ts
   ├─ index.html
   └─ src/
      ├─ main.tsx
      ├─ App.tsx                 # 路由表 + 布局
      ├─ styles/
      │  ├─ tokens.css           # 设计 token
      │  └─ global.css
      ├─ components/             # 通用组件
      ├─ pages/                  # 页面，见 §5
      ├─ content/                # 内置内容库（器械/装备/橄榄球/计划模板）
      ├─ api/                    # fetch 封装
      ├─ store/                  # Zustand
      └─ lib/                    # 工具函数与文案映射
```

---

## 5. 页面与路由

移动优先，内容区最大宽度 480px 居中；桌面端左右留白，不做多栏布局。

| 路由 | 页面 | 关键内容 |
| --- | --- | --- |
| `/` | 首页仪表盘 | 今日训练、连续打卡、体重/BMI、四大模块快捷入口、会员群入口 |
| `/login` | 登录/注册 | 昵称 + 密码；支持"游客体验"（只读内容，不能聊天/保存） |
| `/plans` | 计划中心 | 5 类计划入口 + 我的计划列表 |
| `/plans/new` | 计划生成 | 目标/水平/天数/器械/时长表单 → 内置匹配 或 AI 生成 |
| `/plans/:id` | 计划详情 | 周期概览、每周安排、单日动作（组数/次数/组间休息） |
| `/plans/:id/day/:day` | 训练执行 | 动作清单、组间倒计时、完成打勾、结束打卡 |
| `/diet` | 饮食 | 热量与宏量目标、三餐+加餐、替换建议 |
| `/gear` | 装备 | 分类筛选 + 卡片列表 |
| `/gear/:id` | 装备详情 | 选购要点、价位、注意事项、收藏 |
| `/equipment` | 器械 | 分类 + 列表 |
| `/equipment/:id` | 器械详情 | 目标肌群、步骤、常见错误、安全提示、替代动作 |
| `/rugby` | 橄榄球 | 介绍、规则速查、位置图解、术语表、会员群入口 |
| `/chat` | 聊天室列表 | 公共健身群 + 橄榄球会员群（需邀请码） |
| `/chat/:roomId` | 聊天界面 | 消息流、输入框、在线人数、typing、历史分页 |
| `/me` | 我的 | 身体数据、进度曲线、打卡日历、我的计划、设置/退出 |
| `*` | 404 | 返回首页 |

导航：底部 Tab 五项——首页 / 计划 / 饮食 / 橄榄球 / 我的。装备与器械从首页入口和"我的"二级入口进入。

---

## 6. 数据模型（SQLite）

所有时间字段统一存 **ISO 8601 字符串（UTC）**，展示层转本地时区。

```sql
-- 用户
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  nickname      TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  avatar        TEXT,
  role          TEXT NOT NULL DEFAULT 'user',      -- user | admin
  is_guest      INTEGER NOT NULL DEFAULT 0,
  created_at    TEXT NOT NULL
);

-- 用户档案（一对一，用于计划与饮食个性化）
CREATE TABLE IF NOT EXISTS profiles (
  user_id        INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  gender         TEXT,            -- male | female | other
  age            INTEGER,
  height_cm      REAL,
  goal           TEXT,            -- fat_loss | muscle_gain | shaping | strength | endurance
  level          TEXT,            -- beginner | intermediate
  days_per_week  INTEGER,
  equipment      TEXT,            -- none | dumbbell | gym
  session_min    INTEGER,
  injuries       TEXT,            -- 文本描述，如"左膝旧伤"
  updated_at     TEXT NOT NULL
);

-- 身体数据
CREATE TABLE IF NOT EXISTS body_records (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  weight_kg   REAL,
  body_fat    REAL,
  waist_cm    REAL,
  recorded_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_body_user_time ON body_records(user_id, recorded_at DESC);

-- 计划
CREATE TABLE IF NOT EXISTS plans (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type         TEXT NOT NULL,     -- 3month | 1month | 1week | 5day | 3day
  title        TEXT NOT NULL,
  goal         TEXT NOT NULL,
  level        TEXT NOT NULL,
  source       TEXT NOT NULL,     -- builtin | ai
  content_json TEXT NOT NULL,     -- 计划完整结构，见 §7.2
  created_at   TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_plans_user ON plans(user_id, created_at DESC);

-- 打卡
CREATE TABLE IF NOT EXISTS checkins (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan_id      INTEGER REFERENCES plans(id) ON DELETE SET NULL,
  day_index    INTEGER,
  duration_sec INTEGER,
  note         TEXT,
  completed_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_checkins_user_time ON checkins(user_id, completed_at DESC);

-- 收藏
CREATE TABLE IF NOT EXISTS favorites (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  item_type TEXT NOT NULL,        -- gear | equipment
  item_id   TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE(user_id, item_type, item_id)
);

-- 聊天室
CREATE TABLE IF NOT EXISTS chat_rooms (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  slug         TEXT NOT NULL UNIQUE,   -- public-fitness | rugby-members
  name         TEXT NOT NULL,
  description  TEXT,
  is_member_only INTEGER NOT NULL DEFAULT 0,
  created_at   TEXT NOT NULL
);

-- 聊天消息
CREATE TABLE IF NOT EXISTS chat_messages (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  room_id    INTEGER NOT NULL REFERENCES chat_rooms(id) ON DELETE CASCADE,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content    TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_msg_room ON chat_messages(room_id, id DESC);

-- 会员群准入
CREATE TABLE IF NOT EXISTS member_access (
  user_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  room_id   INTEGER NOT NULL REFERENCES chat_rooms(id) ON DELETE CASCADE,
  joined_at TEXT NOT NULL,
  PRIMARY KEY (user_id, room_id)
);
```

种子数据：两个聊天室（`public-fitness` 公共健身群、`rugby-members` 橄榄球会员群，后者 `is_member_only=1`）。

---

## 7. 核心数据结构

### 7.1 计划 JSON（`plans.content_json`）

```ts
type PlanContent = {
  summary: string;                 // 一句话说明
  cycleWeeks: number;              // 12 | 4 | 1
  frequencyPerWeek: number;        // 3 | 5 | 7
  sessionMinutes: number;
  goals: string[];                 // 阶段目标
  weeks: Array<{
    weekIndex: number;
    focus: string;                 // 本周重点
    days: Array<{
      dayIndex: number;            // 1-7
      label: string;               // 如"上肢推"
      type: 'train' | 'rest' | 'active_recovery';
      durationMin: number;
      exercises: Array<{
        name: string;
        targetMuscles: string[];
        sets: number;
        reps: string;              // "8-12" 或 "30s"
        restSec: number;
        note?: string;
        equipment?: string[];
      }>;
    }>;
  }>;
  progression: string[];           // 进阶/减量策略
  cautions: string[];              // 安全提示
};
```

### 7.2 内置内容库条目

```ts
// equipment.json
type Equipment = {
  id: string;
  name: string;
  category: 'free_weight' | 'machine' | 'cable' | 'bodyweight' | 'cardio';
  targetMuscles: string[];
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  steps: string[];                 // 3-6 步，必填
  commonMistakes: string[];
  safety: string[];                // 必填，不可为空
  alternatives: string[];
  image?: string;
};

// gear.json
type Gear = {
  id: string;
  name: string;
  category: 'shoes' | 'gloves' | 'protection' | 'apparel' | 'supplement' | 'accessory';
  scenes: string[];
  buyingTips: string[];
  priceRange: string;              // 如 "¥200-600"
  suitableFor: string[];
  cautions: string[];
  image?: string;
};

// rugby.json
type RugbySection = {
  id: string;
  title: string;
  category: 'intro' | 'rules' | 'positions' | 'glossary' | 'watching';
  blocks: Array<{ heading: string; text: string; bullets?: string[] }>;
};
```

---

## 8. API 设计

统一前缀 `/api`，统一响应包：

```json
{ "ok": true, "data": {}, "error": null }
{ "ok": false, "data": null, "error": { "code": "AUTH_REQUIRED", "message": "请先登录" } }
```

错误码：`AUTH_REQUIRED` `INVALID_CREDENTIALS` `FORBIDDEN` `VALIDATION_ERROR` `NOT_FOUND` `RATE_LIMITED` `AI_UNAVAILABLE` `INTERNAL_ERROR`。

### 8.1 认证与档案

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/api/auth/register` | 昵称+密码注册，返回用户信息并下发 Cookie |
| POST | `/api/auth/login` | 登录 |
| POST | `/api/auth/logout` | 退出，清除 Cookie |
| GET | `/api/auth/me` | 当前用户 + 档案 + 会员身份 |
| PUT | `/api/profile` | 更新档案（Zod 校验枚举值） |

### 8.2 身体数据与打卡

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/body-records` | 列表（支持 `from`/`to`） |
| POST | `/api/body-records` | 新增记录 |
| DELETE | `/api/body-records/:id` | 删除 |
| POST | `/api/checkins` | 打卡（planId、dayIndex、durationSec） |
| GET | `/api/checkins` | 历史（分页） |
| GET | `/api/stats/overview` | 连续天数、本周完成数、体重变化 |

### 8.3 计划

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/plans` | 我的计划列表 |
| GET | `/api/plans/:id` | 计划详情（校验归属） |
| GET | `/api/plans/active` | 当前计划 + 本周/今日安排（首页「今日训练」用） |
| POST | `/api/plans/match` | 内置匹配，返回候选计划（不落库） |
| POST | `/api/plans/generate` | AI 生成，返回 PlanContent（不落库，前端确认后再 save） |
| POST | `/api/plans` | 保存计划（source=builtin/ai） |
| DELETE | `/api/plans/:id` | 删除 |

`POST /api/plans/generate` 请求体：

```json
{
  "type": "5day",
  "goal": "muscle_gain",
  "level": "beginner",
  "daysPerWeek": 5,
  "sessionMinutes": 60,
  "equipment": "gym",
  "injuries": "左膝旧伤"
}
```

**AI 实现要求：**

- 系统提示词固定放在 `server/src/services/ai.ts`，要求"只输出 JSON，不要 markdown 代码块，不要解释"。
- 使用 `response_format: { type: 'json_object' }`（服务不支持时降级为纯文本 + JSON 提取）。
- 用 Zod 校验 `PlanContent`；失败时把错误信息回传模型重试 1 次。
- 长周期计划（三月/一月）由模型只输出 4 个代表周，服务端按周期自动展开为 12/4 周，避免超长 JSON 与 token 浪费；每周统一补齐 7 天（缺失日补休息日）。
- 超时 45s；失败返回 `AI_UNAVAILABLE`，前端展示"已为你匹配标准计划"并回退 `/api/plans/match`。
- v1 用**非流式**返回 + 前端分阶段加载文案（"正在分析你的身体数据…"）。流式留作 v2，避免 JSON 增量解析的复杂度。

### 8.4 聊天

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/chat/rooms` | 房间列表 + 是否已加入 + 在线人数 |
| POST | `/api/chat/rooms/:slug/join` | 加入房间（会员群需 `inviteCode`） |
| GET | `/api/chat/rooms/:roomId/messages` | 历史消息，`?before=<id>&limit=30`，倒序分页 |

Socket.IO 事件（namespace `/chat`，握手时校验 JWT Cookie）：

| 方向 | 事件 | 载荷 |
| --- | --- | --- |
| C→S | `room:join` | `{ roomId }` |
| C→S | `message:send` | `{ roomId, content }` |
| C→S | `typing` | `{ roomId, isTyping }` |
| S→C | `message:new` | `{ id, roomId, userId, nickname, content, createdAt }` |
| S→C | `presence` | `{ roomId, onlineCount }` |
| S→C | `typing` | `{ roomId, userId, nickname, isTyping }` |
| S→C | `error` | `{ code, message }` |

规则：消息长度 1–500 字；服务端落库后再广播（以库中 id 为准）；房间内广播用 `io.to(roomId)`；在线人数按 socket 房间成员数计算。

### 8.5 内容

装备/器械/橄榄球内容体量小且静态，**前端直接打包内置 JSON**，减少请求；后端 `routes/content.ts` 仅作为可选接口保留（用于后续后台维护）。

---

## 9. 设计规范（暗色运动科技风）

### 9.1 设计 token（`web/src/styles/tokens.css`）

```css
:root {
  --bg: #0A0B0D;
  --surface: #14161A;
  --surface-2: #1C1F25;
  --border: #262A31;

  --primary: #C6FF00;        /* 荧光绿：主按钮、进度、强调数字 */
  --primary-ink: #0A0B0D;    /* 主色上的文字 */
  --accent: #FF6B2C;         /* 橙：橄榄球板块、警示 */
  --danger: #FF4D4F;

  --text: #F5F7FA;
  --text-muted: #8A9099;
  --text-dim: #5C636E;

  --radius-sm: 10px;
  --radius: 16px;
  --radius-lg: 22px;

  --shadow: 0 8px 28px rgba(0, 0, 0, 0.45);
  --safe-bottom: env(safe-area-inset-bottom, 0px);
}
```

### 9.2 视觉规则

- 背景纯深色，卡片用 `--surface`，靠 1px `--border` 和微阴影分层，不用大面积渐变。
- 主色只用于**行动点**（主按钮、当前 Tab、进度环、关键数字），面积不超过单屏 15%。
- 数据大字号：关键数值 32–40px，`font-variant-numeric: tabular-nums`。
- 圆角 16px 起，卡片内边距 16–20px；列表项高度不低于 56px（触控友好）。
- 字体：系统字体栈；数字与英文标题可用 `Inter`/`DIN` 风格回退。
- 动效：仅用于状态反馈（按钮按压 `scale(0.97)`、页面切换淡入 150ms），不做花哨转场。
- 底部 Tab 固定，高度 56px + 安全区；页面内容底部预留 `calc(56px + var(--safe-bottom) + 16px)`。
- 空状态、加载态、错误态三态必须有设计，不能白屏。
- 橄榄球板块可用 `--accent` 做局部主题色，与主色区分。

### 9.3 图片

- 装备/器械配图可用 `https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt={prompt}&image_size={size}` 生成。
- 所有图片必须有 `alt`、固定宽高比容器（避免布局抖动）、加载失败占位。
- 禁止使用纯色占位块冒充真实图片。

---

## 10. 安全与质量底线

- 密码 bcrypt（cost 10+），任何接口不返回 `password_hash`。
- JWT 存 httpOnly + SameSite=Lax Cookie；生产环境 `secure=true`。密钥 `JWT_SECRET` 必须来自环境变量，缺失时启动报错。
- 所有写接口用 Zod 校验；SQL 全部参数化（better-sqlite3 prepared statement）。
- 聊天内容按纯文本渲染，禁止 `dangerouslySetInnerHTML`。
- AI 接口限流：单用户 24h 10 次；全局并发上限 3。
- `.env` 不提交；`.env.example` 列全字段并注明用途。
- 前端不出现任何密钥；所有模型调用只在服务端。
- 依赖安装后跑 `npm audit`，高危项必须处理或说明。

---

## 11. 环境变量（`.env.example`）

```ini
# 服务
PORT=3000
NODE_ENV=development
JWT_SECRET=change-me-to-a-long-random-string
COOKIE_SECURE=false

# 数据库
DB_PATH=./server/data/app.db

# AI（OpenAI 兼容）
AI_BASE_URL=https://api.deepseek.com/v1
AI_API_KEY=
AI_MODEL=deepseek-chat
AI_TIMEOUT_MS=45000

# 会员群邀请码
RUGBY_INVITE_CODE=RUGBY2026
```

---

## 12. 开发里程碑与验收标准

按顺序推进，**每个模块生成完成后必须与前面所有已完成模块做一次联调（前后端接口、登录态、路由跳转、数据读写全部走通），联调成功并自测通过后才能进入下一步**。

### M0 工程脚手架（0.5 天）

- npm workspaces 初始化，`web` 与 `server` 可分别 `dev`。
- 根目录 `npm run dev` 同时启动两端，Vite 代理生效。
- `GET /api/health` 返回 `{ ok: true }`。
- 验收：浏览器打开 5173 能看到占位首页；`/api/health` 正常。

### M1 认证 + 数据库（1 天）

- 建表、迁移、种子数据可重复执行不报错。
- 注册/登录/退出/`me` 全通；Cookie 生效，刷新保持登录。
- 验收：两个浏览器分别登录不同账号，互不干扰。

### M2 内容浏览（1.5 天）

- 装备、器械、橄榄球三个模块列表 + 详情完成，数据来自内置库。
- 器械详情步骤与安全提示完整；橄榄球知识库含规则/位置/术语。
- 验收：所有条目可打开、无空字段、移动端无横向滚动。

### M3 计划 + 训练 + 打卡（2 天）

- 5 类计划内置匹配可用，覆盖 5 种目标 × 2 种水平。
- AI 生成可用（有 Key 时）；无 Key/失败时正确回退并提示。
- 计划详情、训练执行页、组间倒计时、打卡入库、连续天数统计完成。
- 验收：完整走通"选条件 → 生成 → 保存 → 打开某天 → 计时 → 打卡 → 首页连续天数 +1"。

### M4 饮食 + 身体数据（1 天）

- BMR/TDEE/宏量计算正确（用已知样例核对，如 70kg/175cm/30 岁男性）。
- 饮食页按目标展示三餐方案与替换建议。
- 身体数据录入 + 体重/体脂折线图 + BMI 展示。
- 验收：录入 3 条不同日期数据，曲线正确；切换目标后热量随之变化。

### M5 实时聊天（1 天）

- 公共群可直接进；会员群邀请码校验正确。
- 两账号实时收发消息，历史分页、在线人数、typing 正常。
- 刷新后历史消息不丢。
- 验收：手机与电脑同时进群，互发消息延迟 < 1s。

### M6 打磨与整体验收（1 天）

- 移动端 375px / 414px 全页面无溢出、无遮挡、Tab 不遮内容。
- 空/加载/错误三态齐全；断网有提示。
- 全流程回归一遍，修复所有阻塞问题。
- 输出根目录 `README.md`：安装、配置、启动、手机访问、常见问题。

---

## 13. Agent 开发约定

1. **先读后写**：改任何模块前先读相关文件与本文件对应章节。
2. **小步提交**：每个里程碑至少一次提交，提交信息用 `feat:` / `fix:` / `chore:` 前缀，正文说明"为什么"。
3. **不留半成品**：不允许提交 TODO 占位实现；未完成的功能不合并进主流程。
4. **类型优先**：前后端共享的计划/内容类型定义放 `web/src/types` 与 `server/src/types`，字段保持一致，改动需同步。
5. **错误可读**：所有用户可见错误使用中文、可执行（如"邀请码不正确，请向群主索取"），不暴露堆栈。
6. **不要过度设计**：不引入本文件未列出的框架（如 GraphQL、Prisma、Redis），确有需要先更新本文件说明理由。
7. **数据可重置**：提供 `npm run db:reset`（删库重建 + 种子），方便反复验收。
8. **验收即证据**：每个里程碑完成时，在提交信息或对话中给出可复现的验收步骤。

---

## 14. 启动方式（目标形态）

```bash
# 1. 安装
npm install

# 2. 配置
copy .env.example .env    # 填入 JWT_SECRET 与 AI_API_KEY

# 3. 开发
npm run dev               # 前端 5173，后端 3000

# 4. 生产（单端口，手机可访问）
npm run build
npm start                 # 控制台打印 http://<局域网IP>:3000
```

手机与电脑连同一 WiFi，浏览器输入控制台打印的局域网地址即可使用。

---

## 15. 后续可扩展（本期不做，仅记录）

- PWA 安装与离线缓存。
- 训练动作短视频/动图。
- 计划分享与社区排行。
- 橄榄球活动报名、线下约球。
- 数据导出（CSV/PDF 体测报告）。
