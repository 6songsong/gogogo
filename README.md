# FITLAB · 健身计划与饮食助手

一个面向手机端的健身 Web App：训练计划、饮食计算、身体数据、器械与装备内容，以及带邀请码的实时群聊。

## 功能

- **账号与档案**：昵称 + 密码注册登录，httpOnly Cookie 会话；训练目标、身高体重、器械条件、伤病等档案可随时编辑。
- **训练计划**：3 个月 / 1 个月 / 1 周 / 每周五练 / 每周三练五种周期；内置规则匹配 + AI 个性化生成（AI 不可用时自动回退标准计划）；周视图、单日训练执行、组间休息计时、打卡与连续天数统计。
- **饮食方案**：基于 Mifflin-St Jeor 公式计算 BMR、TDEE 与宏量营养素；减脂 / 增肌 / 维持三套目标与内置模板、食材替换、外食建议。
- **身体数据**：体重、体脂率、腰围记录；BMI 与体重/体脂双轴趋势曲线；历史记录查看与删除。
- **内容库**：器械分步教学、装备选购指南、橄榄球入门。
- **实时群聊**：公共健身群可直接进入；橄榄球会员群凭邀请码加入；实时消息、在线人数、正在输入提示、历史消息分页。

## 技术栈

| 层 | 技术 |
| --- | --- |
| 前端 | React 18、TypeScript、Vite、Tailwind CSS、Zustand、Recharts、socket.io-client |
| 后端 | Node.js 20+、Express、better-sqlite3、Socket.IO、Zod、JWT（httpOnly Cookie）、bcrypt |
| 工程 | npm workspaces 单仓库、TypeScript 全量类型检查 |

## 目录结构

```
健身app/
├─ server/                 API 与实时服务
│  ├─ src/
│  │  ├─ db/               建表 SQL、种子数据
│  │  ├─ routes/           REST 接口
│  │  ├─ services/         计划生成、饮食计算等
│  │  ├─ sockets/          Socket.IO 聊天
│  │  └─ index.ts          服务入口（API + 静态托管 + Socket.IO）
│  ├─ data/app.db          运行时自动生成的 SQLite 数据库
│  └─ scripts/             构建资源复制、重置数据库
├─ web/                    前端
│  └─ src/
│     ├─ pages/            页面
│     ├─ components/       通用组件
│     ├─ api/              接口封装
│     └─ content/          器械、装备、橄榄球、饮食模板内容
├─ .env.example            环境变量示例
├─ AGENT.md                项目开发规范与里程碑
└─ package.json            工作区脚本
```

## 快速开始

前置要求：Node.js >= 20（自带 npm）。

```bash
npm install
```

复制环境变量并至少修改 `JWT_SECRET`（不少于 16 个字符，否则服务会拒绝启动）：

```powershell
# Windows PowerShell
Copy-Item .env.example .env
```

```bash
# macOS / Linux
cp .env.example .env
```

启动开发环境（后端 3000 + 前端 5173，前端已代理 `/api` 与 `/socket.io`）：

```bash
npm run dev
```

- 前端：http://localhost:5173
- 接口健康检查：http://localhost:3000/api/health

首次启动会自动创建 `server/data/app.db`、建表并写入两个聊天室种子数据。

## 环境变量

| 变量 | 说明 | 默认 |
| --- | --- | --- |
| `PORT` | 后端端口 | `3000` |
| `NODE_ENV` | 运行环境 | `development` |
| `JWT_SECRET` | 会话签名密钥，至少 16 字符 | 无（必填） |
| `COOKIE_SECURE` | 仅 HTTPS 下发送 Cookie，HTTPS 部署时设为 `true` | `false` |
| `DB_PATH` | SQLite 文件路径 | `./server/data/app.db` |
| `AI_BASE_URL` | OpenAI 兼容接口地址 | `https://api.deepseek.com/v1` |
| `AI_API_KEY` | AI 接口密钥，留空则只使用内置匹配 | 空 |
| `AI_MODEL` | 模型名 | `deepseek-chat` |
| `AI_TIMEOUT_MS` | AI 请求超时（毫秒） | `45000` |
| `RUGBY_INVITE_CODE` | 橄榄球会员群邀请码 | `RUGBY2026` |

## 生产运行

```bash
npm run build
npm start
```

构建完成后，3000 端口会同时提供 API、Socket.IO 和前端静态页面（`web/dist`）。

- 本机访问：http://localhost:3000
- 手机访问（与电脑同一 WiFi）：使用启动日志打印的 `http://<局域网IP>:3000`；若打不开，请检查系统防火墙是否放行 Node。

若通过 Nginx 等反向代理部署，需要透传 Cookie 并开启 WebSocket 升级：

```nginx
location / {
  proxy_pass http://127.0.0.1:3000;
  proxy_set_header Host $host;
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  proxy_set_header X-Forwarded-Proto $scheme;
}

location /socket.io/ {
  proxy_pass http://127.0.0.1:3000;
  proxy_http_version 1.1;
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection "upgrade";
  proxy_set_header Host $host;
}
```

HTTPS 部署时请设置 `COOKIE_SECURE=true`，否则登录 Cookie 不会下发。

## 数据库

- 默认位置：`server/data/app.db`（SQLite，WAL 模式）。
- 首次启动自动建表并写入「公共健身群」「橄榄球会员群」。
- 重置全部数据：

```bash
npm run db:reset
```

该命令会删除数据库文件，下次启动重新建表；账号、计划、打卡、身体数据和聊天记录都会清空。

## AI 计划生成

- 配置 `AI_API_KEY` 后，生成计划会调用 OpenAI 兼容的 Chat Completions 接口。
- 长周期计划只要求 AI 输出代表周，服务端负责展开为完整周数并补齐 7 天。
- 未配置密钥、超时或触发限流时，会自动回退到内置匹配计划并在界面提示。
- 每个用户的 AI 生成次数有限制，超限后同样回退标准计划。

## 会员群

- 「公共健身群」登录后可直接进入。
- 「橄榄球会员群」需要邀请码，默认 `RUGBY2026`，可通过 `RUGBY_INVITE_CODE` 修改；加入后记录保存在数据库中。

## 常见问题

1. **启动报 `JWT_SECRET 至少需要 16 个字符`**：没有创建 `.env`，或密钥太短。
2. **端口被占用**：修改 `.env` 中的 `PORT`；前端开发端口冲突时 Vite 会自动切换。
3. **手机打不开页面**：确认手机与电脑在同一 WiFi、使用启动日志中的局域网地址，并放行防火墙。
4. **登录后刷新掉线**：反向代理未透传 Cookie，或 HTTPS 环境未设置 `COOKIE_SECURE=true`。
5. **聊天一直显示连接中**：代理未开启 WebSocket 升级（参考上方 Nginx 配置）。
6. **备份数据**：停止服务后复制 `server/data/app.db`（连同 `-wal`、`-shm` 文件）。

## 验收建议

- 375px / 414px 宽度下逐页检查，无横向滚动、底部导航不遮挡内容。
- 完整走一遍：注册登录 → 完善档案 → 生成并保存计划 → 完成训练打卡 → 查看饮食与身体数据 → 进入群聊互发消息。
- 断网时页面顶部出现提示，恢复网络后接口自动可用。
- 提交前执行 `npm run typecheck` 与 `npm run build`。
