-- ============================================
-- 智能任务管理系统 数据库初始化脚本
-- 在 Supabase 控制台 → SQL Editor 中整段粘贴执行
-- ============================================

-- 1. 创建任务表
create table if not exists public.tasks (
  id         uuid primary key default gen_random_uuid(),
  title      text not null check (char_length(trim(title)) > 0),
  priority   text not null default 'medium' check (priority in ('high', 'medium', 'low')),
  completed  boolean not null default false,
  created_at timestamptz not null default now()
);

-- 2. 按创建时间倒序查询的索引
create index if not exists idx_tasks_created_at on public.tasks (created_at desc);

-- 3. 开启行级安全（RLS）
alter table public.tasks enable row level security;

-- 说明：本项目由后端使用 service_role 密钥访问，service_role 会绕过 RLS，
-- 因此这里只给匿名用户（前端直连场景）留最小演示策略，正式项目请改成按用户隔离。
drop policy if exists "tasks public read"   on public.tasks;
drop policy if exists "tasks public insert" on public.tasks;
drop policy if exists "tasks public update" on public.tasks;
drop policy if exists "tasks public delete" on public.tasks;

create policy "tasks public read"   on public.tasks for select using (true);
create policy "tasks public insert" on public.tasks for insert with check (true);
create policy "tasks public update" on public.tasks for update using (true);
create policy "tasks public delete" on public.tasks for delete using (true);

-- 4. 授予表权限（关键！缺少这一步会出现 permission denied for table tasks）
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on table public.tasks to anon, authenticated, service_role;
