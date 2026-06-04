-- =========================================================
-- SUPABASE_SCHEMA_V1.sql
-- 用途：
-- 为「企业 SEO 文章自动生成发布助手」前端 V1 创建基础数据库表结构。
--
-- 当前目标：
-- 1. 支撑 V1 前端页面和 mock 逻辑对应的数据实体
-- 2. 先采用 MVP 友好的 text / jsonb / text[] 结构
-- 3. 预留后续接入真实用户体系、AI 能力和发布流程的扩展空间
--
-- 注意：
-- 1. 本文件不包含任何真实 Supabase key
-- 2. 当前先不做正式多用户权限收敛，user_id 仅作预留字段，允许为 null
-- 3. 当前启用 RLS，但使用开发期 permissive policy，方便 anon key 直接读写
-- 4. 上线前必须将这些 policy 收紧到真实用户权限模型
-- =========================================================

begin;

create extension if not exists pgcrypto;

-- =========================================================
-- 通用 updated_at 自动更新时间函数
-- =========================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

comment on function public.set_updated_at() is '通用触发器函数：在 update 时自动刷新 updated_at。';

-- =========================================================
-- 1. data_sources
-- 用途：
-- 存储数据源管理页面中的官网网页、上传文件、公众号/行业文章导入结果。
-- 对应前端：
-- - 数据源管理
-- - 知识来源归类
-- - 后续 AI 文章生成的知识来源选择
-- =========================================================

create table if not exists public.data_sources (
  id uuid primary key default gen_random_uuid(),
  user_id text null,
  name text not null,
  source_type text not null,
  source_category text not null,
  source_subtype text null,
  extraction_mode text null,
  status text not null default '待处理',
  status_tone text null,
  source_url text null,
  file_name text null,
  mime_type text null,
  article_title text null,
  raw_content text null,
  keywords text[] not null default '{}'::text[],
  parsed_summary text null,
  parsed_result jsonb not null default '{}'::jsonb,
  extra_metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.data_sources is '知识资料表：存放官网网页、上传文件、公众号/行业文章等知识来源。';
comment on column public.data_sources.user_id is '预留字段，后续可替换为 auth.users.id；V1 阶段允许为 null。';
comment on column public.data_sources.source_type is '来源类型，建议值：官网 / 文件 / 文章。';
comment on column public.data_sources.source_category is '知识归类，建议值：品牌与企业资料 / 产品与服务资料 / 行业与趋势资料 / 竞品与市场资料 / 案例与用户问题资料。';
comment on column public.data_sources.source_subtype is '更细分的来源子类型，例如企业官网 / 产品页 / 产品介绍 / 行业资讯。';
comment on column public.data_sources.parsed_result is '解析结果 JSON，适合存放摘要、关键词、提炼出的结构化知识。';
comment on column public.data_sources.extra_metadata is '额外元数据，适合存放上传信息、外部来源信息、后续扩展字段。';

create index if not exists idx_data_sources_source_type on public.data_sources (source_type);
create index if not exists idx_data_sources_source_category on public.data_sources (source_category);
create index if not exists idx_data_sources_status on public.data_sources (status);
create index if not exists idx_data_sources_created_at on public.data_sources (created_at desc);
create index if not exists idx_data_sources_keywords on public.data_sources using gin (keywords);

drop trigger if exists trg_data_sources_updated_at on public.data_sources;
create trigger trg_data_sources_updated_at
before update on public.data_sources
for each row
execute function public.set_updated_at();

alter table public.data_sources enable row level security;

drop policy if exists "dev_full_access_data_sources" on public.data_sources;
create policy "dev_full_access_data_sources"
on public.data_sources
for all
to anon, authenticated
using (true)
with check (true);

grant select, insert, update, delete on public.data_sources to anon, authenticated;

-- =========================================================
-- 2. article_task_templates
-- 用途：
-- 存储 AI文章生成页面中点击“保存任务模板”后的模板数据。
-- 对应前端：
-- - AI文章生成 -> 保存任务模板
-- - 任务中心 -> 模板草稿
-- =========================================================

create table if not exists public.article_task_templates (
  id uuid primary key default gen_random_uuid(),
  user_id text null,
  task_type text not null default 'template',
  template_name text not null,
  article_type text null,
  purpose text null,
  channel text null,
  selected_source_categories text[] not null default '{}'::text[],
  selected_source_ids uuid[] not null default '{}'::uuid[],
  form_snapshot jsonb not null default '{}'::jsonb,
  notes text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.article_task_templates is '文章任务模板表：保存 AI文章生成工作台中的模板配置。';
comment on column public.article_task_templates.user_id is '预留字段，后续可替换为 auth.users.id；V1 阶段允许为 null。';
comment on column public.article_task_templates.task_type is '模板类型标记，V1 默认固定为 template，用于和草稿列表统一筛选。';
comment on column public.article_task_templates.selected_source_ids is '预留字段，后续可关联 data_sources.id；V1 允许为空数组。';
comment on column public.article_task_templates.form_snapshot is '完整模板表单快照，建议直接存前端生成表单 JSON。';

create index if not exists idx_article_task_templates_task_type on public.article_task_templates (task_type);
create index if not exists idx_article_task_templates_article_type on public.article_task_templates (article_type);
create index if not exists idx_article_task_templates_created_at on public.article_task_templates (created_at desc);

drop trigger if exists trg_article_task_templates_updated_at on public.article_task_templates;
create trigger trg_article_task_templates_updated_at
before update on public.article_task_templates
for each row
execute function public.set_updated_at();

alter table public.article_task_templates enable row level security;

drop policy if exists "dev_full_access_article_task_templates" on public.article_task_templates;
create policy "dev_full_access_article_task_templates"
on public.article_task_templates
for all
to anon, authenticated
using (true)
with check (true);

grant select, insert, update, delete on public.article_task_templates to anon, authenticated;

-- =========================================================
-- 3. article_drafts
-- 用途：
-- 存储草稿内容。
-- 对应前端：
-- - AI文章生成 -> 保存为草稿
-- - 智能改写中心 -> 保存草稿
-- - 任务中心 -> 文章草稿
--
-- 说明：
-- 这里使用 draft_type 区分来源：
-- - generator：AI文章生成草稿
-- - rewrite：智能改写草稿
-- =========================================================

create table if not exists public.article_drafts (
  id uuid primary key default gen_random_uuid(),
  user_id text null,
  task_type text not null default 'article_draft',
  draft_type text not null default 'generator',
  title text not null,
  article_type text null,
  status text not null default 'draft',
  task_template_id uuid null references public.article_task_templates(id) on delete set null,
  source_generated_article_id uuid null,
  title_tag text null,
  meta_description text null,
  summary text null,
  preview_body text[] not null default '{}'::text[],
  full_text text null,
  seo_score integer null,
  seo_state text null,
  seo_summary text null,
  settings_snapshot jsonb not null default '{}'::jsonb,
  content_snapshot jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.article_drafts is '文章草稿表：保存生成草稿和改写草稿，供任务中心继续编辑。';
comment on column public.article_drafts.user_id is '预留字段，后续可替换为 auth.users.id；V1 阶段允许为 null。';
comment on column public.article_drafts.task_type is '草稿任务类型，V1 固定为 article_draft。';
comment on column public.article_drafts.draft_type is '草稿来源类型，建议值：generator / rewrite。';
comment on column public.article_drafts.source_generated_article_id is '若草稿来自已有正式文章改写，可记录原始正式文章 id；V1 暂不加外键，降低迁移耦合。';
comment on column public.article_drafts.settings_snapshot is '保存生成或改写参数配置快照。';
comment on column public.article_drafts.content_snapshot is '保存草稿正文、段落、SEO 信息等内容快照。';

create index if not exists idx_article_drafts_task_type on public.article_drafts (task_type);
create index if not exists idx_article_drafts_draft_type on public.article_drafts (draft_type);
create index if not exists idx_article_drafts_article_type on public.article_drafts (article_type);
create index if not exists idx_article_drafts_created_at on public.article_drafts (created_at desc);

drop trigger if exists trg_article_drafts_updated_at on public.article_drafts;
create trigger trg_article_drafts_updated_at
before update on public.article_drafts
for each row
execute function public.set_updated_at();

alter table public.article_drafts enable row level security;

drop policy if exists "dev_full_access_article_drafts" on public.article_drafts;
create policy "dev_full_access_article_drafts"
on public.article_drafts
for all
to anon, authenticated
using (true)
with check (true);

grant select, insert, update, delete on public.article_drafts to anon, authenticated;

-- =========================================================
-- 4. generated_articles
-- 用途：
-- 存储正式保存的文章，对应内容生成记录。
-- 对应前端：
-- - AI文章生成 -> 正式保存文章
-- - 智能改写中心 -> 正式保存
-- - 内容生成记录
-- =========================================================

create table if not exists public.generated_articles (
  id uuid primary key default gen_random_uuid(),
  user_id text null,
  source_module text not null default 'article-generator',
  title text not null,
  article_type text not null,
  keywords text[] not null default '{}'::text[],
  title_tag text null,
  meta_description text null,
  summary text null,
  preview_body text[] not null default '{}'::text[],
  body_sections jsonb not null default '[]'::jsonb,
  full_text text null,
  seo_score integer null,
  seo_state text null,
  seo_summary text null,
  status text not null default '已正式保存',
  source_draft_id uuid null,
  source_article_id uuid null,
  publish_status text not null default '未加入发布队列',
  content_snapshot jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.generated_articles is '正式文章表：存放正式保存后的生成文章和改写结果，对应内容生成记录。';
comment on column public.generated_articles.user_id is '预留字段，后续可替换为 auth.users.id；V1 阶段允许为 null。';
comment on column public.generated_articles.source_module is '内容来源模块，建议值：article-generator / rewrite-center。';
comment on column public.generated_articles.body_sections is '文章结构化正文，适合保存段落数组、标题层级等信息。';
comment on column public.generated_articles.source_draft_id is '若正式文章来自草稿转正，可记录对应草稿 id；V1 暂不加外键。';
comment on column public.generated_articles.source_article_id is '若正式文章来自已有正式文章的改写，可记录原文章 id。';
comment on column public.generated_articles.publish_status is '发布状态，建议值：未加入发布队列 / 已加入发布队列 / 已模拟发布。';
comment on column public.generated_articles.content_snapshot is '用于保存完整内容快照和前端预览结构。';

create index if not exists idx_generated_articles_article_type on public.generated_articles (article_type);
create index if not exists idx_generated_articles_source_module on public.generated_articles (source_module);
create index if not exists idx_generated_articles_publish_status on public.generated_articles (publish_status);
create index if not exists idx_generated_articles_created_at on public.generated_articles (created_at desc);
create index if not exists idx_generated_articles_keywords on public.generated_articles using gin (keywords);

drop trigger if exists trg_generated_articles_updated_at on public.generated_articles;
create trigger trg_generated_articles_updated_at
before update on public.generated_articles
for each row
execute function public.set_updated_at();

alter table public.generated_articles enable row level security;

drop policy if exists "dev_full_access_generated_articles" on public.generated_articles;
create policy "dev_full_access_generated_articles"
on public.generated_articles
for all
to anon, authenticated
using (true)
with check (true);

grant select, insert, update, delete on public.generated_articles to anon, authenticated;

-- =========================================================
-- 5. publish_queue
-- 用途：
-- 存储发布准备队列，对应：
-- - 内容生成记录 -> 发布准备
-- - 官网对接 / 导出设置 -> 待发布内容列表
-- =========================================================

create table if not exists public.publish_queue (
  id uuid primary key default gen_random_uuid(),
  user_id text null,
  generated_article_id uuid null references public.generated_articles(id) on delete set null,
  title text not null,
  article_type text not null,
  publish_format text not null default 'Markdown',
  publish_path text not null,
  publish_method text not null default '复制发布内容',
  queue_status text not null default 'pending',
  queued_at timestamptz not null default now(),
  published_at timestamptz null,
  export_config_snapshot jsonb not null default '{}'::jsonb,
  publish_payload jsonb not null default '{}'::jsonb,
  note text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.publish_queue is '发布准备队列表：保存从正式文章加入待发布列表后的发布准备项。';
comment on column public.publish_queue.user_id is '预留字段，后续可替换为 auth.users.id；V1 阶段允许为 null。';
comment on column public.publish_queue.generated_article_id is '关联正式文章 id；若正式文章被删除，队列项保留但外键置空。';
comment on column public.publish_queue.queue_status is '队列状态，建议值：pending / simulated_published / removed。';
comment on column public.publish_queue.export_config_snapshot is '加入队列时的导出/发布配置快照。';
comment on column public.publish_queue.publish_payload is '后续真实 CMS 接口或导出任务所需的请求载荷预留字段。';

create index if not exists idx_publish_queue_article_type on public.publish_queue (article_type);
create index if not exists idx_publish_queue_queue_status on public.publish_queue (queue_status);
create index if not exists idx_publish_queue_queued_at on public.publish_queue (queued_at desc);
create index if not exists idx_publish_queue_created_at on public.publish_queue (created_at desc);

drop trigger if exists trg_publish_queue_updated_at on public.publish_queue;
create trigger trg_publish_queue_updated_at
before update on public.publish_queue
for each row
execute function public.set_updated_at();

alter table public.publish_queue enable row level security;

drop policy if exists "dev_full_access_publish_queue" on public.publish_queue;
create policy "dev_full_access_publish_queue"
on public.publish_queue
for all
to anon, authenticated
using (true)
with check (true);

grant select, insert, update, delete on public.publish_queue to anon, authenticated;

commit;

-- =========================================================
-- 生产环境接入提示
-- =========================================================
-- 1. 当前所有表的 user_id 都只是预留字段。
--    后续建议替换为 uuid，并关联 auth.users(id)。
--
-- 2. 当前 RLS policy 是开发期 permissive policy：
--    anon / authenticated 均可读写。
--    生产环境必须替换为基于 auth.uid() 的权限策略。
--
-- 3. 当前使用 jsonb 和 text[] 来加速 MVP 落地。
--    后续如果查询复杂度提升，再拆为更细的关联表。
-- =========================================================
