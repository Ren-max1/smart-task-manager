# 智能任务管理系统（Node.js + Supabase）

一个中文界面的轻量任务管理系统：输入框 + 优先级下拉添加任务，列表按创建时间倒序展示，可切换完成/未完成、删除任务，并支持按优先级筛选，已完成任务自动加删除线。

技术栈：**Node.js 18+ · Express · Supabase（PostgreSQL）· 原生 HTML/CSS/JS**

---

## 一、文件结构

```
smart-task-manager/
├── api/
│   └── index.js          # Vercel Serverless 入口（把 Express 应用导出为函数）
├── public/               # 前端静态资源
│   ├── index.html        # 页面结构（输入框、优先级下拉、筛选、任务列表）
│   ├── style.css         # 样式（卡片式简洁 UI、优先级徽章、删除线）
│   └── app.js            # 前端逻辑（调接口、渲染、交互）
├── .env.example          # 环境变量示例（复制成 .env 使用）
├── .gitignore
├── package.json
├── server.js             # Express 后端 + 4 个 REST 接口
├── supabase.sql          # 数据库建表 + 索引 + RLS 策略
├── vercel.json           # Vercel 部署路由配置
└── README.md
```

---

## 二、Supabase 准备（3 步）

1. 打开 [supabase.com](https://supabase.com) → **New project**，创建项目（记录数据库密码，区域选 Singapore 更快）。
2. 左侧 **SQL Editor** → 粘贴 `supabase.sql` 全文 → **Run**，会创建 `tasks` 表并开启 RLS。
3. 左下 **Project Settings → API**，复制两个值：
   - `Project URL` → 填入 `.env` 的 `SUPABASE_URL`
   - `service_role` 密钥（**secret / service_role**，不是 anon）→ 填入 `SUPABASE_SERVICE_ROLE_KEY`

> ⚠️ `service_role` 拥有最高权限，**只能放在服务端 `.env` 里**，绝不能写进前端代码或提交到 GitHub。

表结构如下：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | uuid | 主键，默认 `gen_random_uuid()` |
| title | text | 任务标题，非空 |
| priority | text | `high` / `medium` / `low`，默认 `medium` |
| completed | boolean | 是否完成，默认 `false` |
| created_at | timestamptz | 创建时间，默认 `now()` |

---

## 三、本地运行

```bash
# 1. 进入项目目录
cd smart-task-manager

# 2. 安装依赖
npm install

# 3. 配置环境变量
cp .env.example .env
# 用编辑器打开 .env，填入 SUPABASE_URL 和 SUPABASE_SERVICE_ROLE_KEY

# 4. 启动
npm start
# 或热重载开发： npm run dev
```

浏览器访问 **http://localhost:3000** 即可使用。

---

## 四、接口说明

| 方法 | 路径 | 请求体/参数 | 作用 |
| --- | --- | --- | --- |
| GET | `/api/tasks?priority=all\|high\|medium\|low` | — | 查询任务，按 `created_at` 倒序，可按优先级筛选 |
| POST | `/api/tasks` | `{ "title": "写实验报告", "priority": "high" }` | 新增任务 |
| PATCH | `/api/tasks/:id` | `{ "completed": true }` | 切换完成状态 |
| DELETE | `/api/tasks/:id` | — | 删除任务 |

返回格式统一为：

```json
{ "success": true, "data": [ ... ] }
{ "success": false, "message": "错误原因" }
```

---

## 五、推送到 GitHub

先在 GitHub 新建仓库（例如 `Ren-max1/smart-task-manager`，**不要**勾选初始化 README），然后：

```bash
cd smart-task-manager
git init
git add .
git commit -m "feat: 智能任务管理系统（Node.js + Supabase）"
git branch -M main
git remote add origin https://github.com/Ren-max1/smart-task-manager.git
git push -u origin main
```

后续改动走分支 + PR：

```bash
git checkout -b feature/priority-filter
git add .
git commit -m "feat: 增加优先级筛选"
git push -u origin feature/priority-filter
```

> 提交前确认 `.env` 已在 `.gitignore` 中，运行 `git status` 不应看到 `.env`。

---

## 六、部署到 Vercel

方式一（网页，最省事）：

1. [vercel.com](https://vercel.com) → **Add New → Project** → 导入上面的 GitHub 仓库。
2. Framework Preset 选 **Other**，Build Command 与 Output Directory 留空。
3. 展开 **Environment Variables**，添加：
   - `SUPABASE_URL` = 你的 Project URL
   - `SUPABASE_SERVICE_ROLE_KEY` = 你的 service_role 密钥
4. 点击 **Deploy**，完成后访问 `https://<项目名>.vercel.app`。

方式二（命令行）：

```bash
npm i -g vercel
cd smart-task-manager
vercel            # 首次会引导登录与关联项目
vercel env add SUPABASE_URL
vercel env add SUPABASE_SERVICE_ROLE_KEY
vercel --prod
```

`vercel.json` 已配置好：`/api/*` 走 `api/index.js` 的 Serverless 函数，其余路径走 `public/` 静态资源。

---

## 七、功能自测清单

- [ ] 输入任务 + 选优先级 → 点“添加任务”，列表顶部出现新任务（倒序）
- [ ] 标题为空时提示“请先输入任务内容”，不会写入数据库
- [ ] 点“标记完成” → 状态变“已完成”，标题出现删除线；“标记未完成”可还原
- [ ] 点“删除” → 该任务从列表消失，刷新后仍不存在（已落库）
- [ ] 点击“全部/高/中/低” → 列表只显示对应优先级的任务，统计数字同步更新
- [ ] 窄屏（手机）下表单与按钮自动换行排列

---

## 八、常见问题

- **启动报“缺少环境变量”**：`.env` 没创建或没填值，按第三步重新配置。
- **接口返回 `relation "public.tasks" does not exist`**：`supabase.sql` 没执行成功，回 Supabase SQL Editor 重跑。
- **接口返回 `Invalid API key`**：把 anon key 当成了 service_role，去 Project Settings → API 重新复制 `service_role`。
- **Vercel 上 404**：确认环境变量在 Vercel 项目里也配置了（本地 `.env` 不会自动上传），配置后需 **Redeploy** 一次。
