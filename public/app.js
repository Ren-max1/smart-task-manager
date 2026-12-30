// ============================================
// 前端逻辑：与后端 /api/tasks 交互
// ============================================
const API = '/api/tasks';

const form = document.getElementById('task-form');
const titleInput = document.getElementById('task-title');
const prioritySelect = document.getElementById('task-priority');
const formTip = document.getElementById('form-tip');
const taskList = document.getElementById('task-list');
const emptyBox = document.getElementById('empty');
const loadingBox = document.getElementById('loading');
const statsBox = document.getElementById('stats');
const filtersBox = document.getElementById('filters');

let currentFilter = 'all'; // all | high | medium | low
let tasks = [];

const PRIORITY_TEXT = { high: '高优先级', medium: '中优先级', low: '低优先级' };

// ---------- 工具函数 ----------
function formatTime(iso) {
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function escapeHtml(str) {
  return str.replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function showTip(msg) {
  formTip.textContent = msg || '';
  if (msg) {
    clearTimeout(showTip.timer);
    showTip.timer = setTimeout(() => { formTip.textContent = ''; }, 2500);
  }
}

// ---------- 渲染 ----------
function render() {
  const shown = tasks;

  taskList.innerHTML = shown.map((t) => `
    <li class="task-item ${t.completed ? 'done' : ''}" data-id="${t.id}">
      <div class="task-main">
        <div>
          <div class="task-title">${escapeHtml(t.title)}</div>
          <div class="task-meta">
            <span class="badge ${t.priority}">${PRIORITY_TEXT[t.priority]}</span>
            <span class="status ${t.completed ? 'done' : ''}">${t.completed ? '已完成' : '未完成'}</span>
            <span class="time">${formatTime(t.created_at)}</span>
          </div>
        </div>
      </div>
      <div class="task-actions">
        <button class="btn-sm btn-toggle ${t.completed ? 'is-done' : ''}" data-action="toggle">
          ${t.completed ? '标记未完成' : '标记完成'}
        </button>
        <button class="btn-sm btn-delete" data-action="delete">删除</button>
      </div>
    </li>
  `).join('');

  emptyBox.style.display = shown.length === 0 ? 'block' : 'none';
  emptyBox.textContent = currentFilter === 'all'
    ? '暂无任务，先添加一条吧 👆'
    : '当前筛选下暂无任务';

  const doneCount = tasks.filter((t) => t.completed).length;
  statsBox.textContent = `共 ${tasks.length} 项 · 已完成 ${doneCount} 项`;
}

// ---------- 请求 ----------
async function fetchTasks() {
  loadingBox.style.display = 'block';
  try {
    const res = await fetch(`${API}?priority=${currentFilter}`);
    const json = await res.json();
    if (!json.success) throw new Error(json.message);
    tasks = json.data;
    render();
  } catch (err) {
    showTip('加载失败：' + err.message);
  } finally {
    loadingBox.style.display = 'none';
  }
}

// 新增任务
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const title = titleInput.value.trim();
  if (!title) {
    showTip('请先输入任务内容');
    titleInput.focus();
    return;
  }

  try {
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, priority: prioritySelect.value }),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.message);

    titleInput.value = '';
    prioritySelect.value = 'medium';
    showTip('');
    await fetchTasks();
    titleInput.focus();
  } catch (err) {
    showTip('添加失败：' + err.message);
  }
});

// 切换完成 / 删除（事件委托）
taskList.addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;

  const li = btn.closest('.task-item');
  const id = li.dataset.id;
  const task = tasks.find((t) => t.id === id);
  if (!task) return;

  btn.disabled = true;

  try {
    if (btn.dataset.action === 'toggle') {
      const res = await fetch(`${API}/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: !task.completed }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.message);
      task.completed = json.data.completed;
      render();
    } else if (btn.dataset.action === 'delete') {
      const res = await fetch(`${API}/${id}`, { method: 'DELETE' });
      const json = await res.json();
      if (!json.success) throw new Error(json.message);
      tasks = tasks.filter((t) => t.id !== id);
      render();
    }
  } catch (err) {
    showTip('操作失败：' + err.message);
    btn.disabled = false;
  }
});

// 优先级筛选
filtersBox.addEventListener('click', (e) => {
  const btn = e.target.closest('.filter');
  if (!btn) return;

  filtersBox.querySelectorAll('.filter').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');

  currentFilter = btn.dataset.priority;
  fetchTasks();
});

// 首次加载
fetchTasks();
