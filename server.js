// ============================================
// 智能任务管理系统 —— 后端服务（Express + Supabase）
// 启动：npm install && npm start
// ============================================
require('dotenv').config();

const express = require('express');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

const app = express();
const PORT = process.env.PORT || 3000;

// ---------- 1. 校验环境变量 ----------
const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('❌ 缺少环境变量：请复制 .env.example 为 .env，并填写 SUPABASE_URL 与 SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

// ---------- 2. 初始化 Supabase 客户端 ----------
// 注意：service_role 密钥权限最高，只能在服务端使用，绝不能暴露给浏览器
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

const TABLE = 'tasks';
const PRIORITIES = ['high', 'medium', 'low'];

// 数据库里的 priority 存的是中文值（高/中/低），对外接口统一用 high/medium/low
// 这样前端、URL 保持英文语义，数据库按实际约束存储
const TO_DB_PRIORITY = { high: '高', medium: '中', low: '低' };
const TO_API_PRIORITY = { '高': 'high', '中': 'medium', '低': 'low' };

const toDbPriority = (p) => TO_DB_PRIORITY[p] || p;
const toDbWhere = (p) => TO_DB_PRIORITY[p] || p;

// 行记录归一化：中文优先级 → 英文，id 统一转成字符串
function normalizeRow(row) {
  if (!row) return row;
  return {
    ...row,
    id: String(row.id),
    priority: TO_API_PRIORITY[row.priority] || row.priority,
  };
}

// ---------- 3. 中间件 ----------
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// 统一错误处理包装
const wrap = (fn) => (req, res) => fn(req, res).catch((err) => {
  console.error('接口异常：', err);
  res.status(500).json({ success: false, message: err.message || '服务器内部错误' });
});

// ---------- 4. 接口 ----------

// 4.1 获取任务列表（按创建时间倒序，可按优先级筛选）
// GET /api/tasks?priority=all|high|medium|low
app.get('/api/tasks', wrap(async (req, res) => {
  const priority = req.query.priority || 'all';

  let query = supabase
    .from(TABLE)
    .select('id, title, priority, completed, created_at')
    .order('created_at', { ascending: false });

  if (priority !== 'all') {
    if (!PRIORITIES.includes(priority)) {
      return res.status(400).json({ success: false, message: '优先级参数不合法' });
    }
    query = query.eq('priority', toDbWhere(priority));
  }

  const { data, error } = await query;
  if (error) throw error;

  res.json({ success: true, data: data.map(normalizeRow) });
}));

// 4.2 新增任务
// POST /api/tasks  { title: string, priority: 'high'|'medium'|'low' }
app.post('/api/tasks', wrap(async (req, res) => {
  const title = (req.body.title || '').trim();
  const priority = req.body.priority || 'medium';

  if (!title) {
    return res.status(400).json({ success: false, message: '任务标题不能为空' });
  }
  if (title.length > 200) {
    return res.status(400).json({ success: false, message: '任务标题不能超过 200 个字符' });
  }
  if (!PRIORITIES.includes(priority)) {
    return res.status(400).json({ success: false, message: '优先级只能是 high / medium / low' });
  }

  const { data, error } = await supabase
    .from(TABLE)
    .insert([{ title, priority: toDbPriority(priority) }])
    .select()
    .single();

  if (error) throw error;

  res.status(201).json({ success: true, data: normalizeRow(data) });
}));

// 4.3 切换完成状态
// PATCH /api/tasks/:id  { completed: boolean }
app.patch('/api/tasks/:id', wrap(async (req, res) => {
  const { id } = req.params;
  const { completed } = req.body;

  if (typeof completed !== 'boolean') {
    return res.status(400).json({ success: false, message: 'completed 必须是布尔值' });
  }

  const { data, error } = await supabase
    .from(TABLE)
    .update({ completed })
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  if (!data) return res.status(404).json({ success: false, message: '任务不存在' });

  res.json({ success: true, data: normalizeRow(data) });
}));

// 4.4 删除任务
// DELETE /api/tasks/:id
app.delete('/api/tasks/:id', wrap(async (req, res) => {
  const { id } = req.params;

  const { error } = await supabase.from(TABLE).delete().eq('id', id);
  if (error) throw error;

  res.json({ success: true, message: '已删除' });
}));

// ---------- 5. 兜底：前端路由回退到首页 ----------
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ---------- 6. 启动（本地运行时才监听端口；Vercel 下由 serverless 接管） ----------
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`✅ 智能任务管理系统已启动：http://localhost:${PORT}`);
  });
}

module.exports = app;
