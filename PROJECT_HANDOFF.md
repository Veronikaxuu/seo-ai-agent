# PROJECT_HANDOFF

## 1. 项目概述

### 项目名称

企业 SEO 文章自动生成发布助手

### 项目定位

面向企业内容运营团队的 AI SEO 内容生产工作台。

当前版本不是单纯的页面 Demo，也不是生产级发布系统，而是一个已经接入 Supabase 持久化、本地 Node/Express AI 服务、DeepSeek 内容生成与改写能力的 V1 工作流产品。

### 核心目标

将企业资料、官网网页、公司文档和行业文章沉淀为知识库，并基于这些资料进行 AI 文章生成、智能改写和发布准备。

核心链路是：

`数据源管理 -> 知识库沉淀 -> AI文章生成 -> 智能改写 -> 正式内容资产管理 -> 发布准备 -> 导出 / 模拟发布`

### 当前版本判断

- 已实现：Supabase 数据持久化、DeepSeek 调用链、本地 AI Server、数据源解析、文章生成、改写、正式内容记录、发布准备队列、导出格式化
- 未实现：真实 CMS 发布、生产级权限体系、PDF / Word 真实解析、整站抓取、多用户协作

## 2. 技术栈

### 前端

- React 19
- TypeScript
- Vite
- 轻量 hash 路由，路由定义位于 `src/App.tsx`

### 数据与后端能力

- Supabase
- DeepSeek API
- Node.js
- Express

### 样式方案

- 全局 CSS
- 主要样式文件为 `src/App.css` 和 `src/index.css`
- 没有引入 Tailwind、CSS Modules、styled-components 等额外方案

### 其他实际使用的库

- `@supabase/supabase-js`
- `cheerio`
- `cors`
- `dotenv`

### 当前架构特点

- 前端直接通过 Supabase anon key 访问数据表
- AI 相关请求不直接从前端访问 DeepSeek，而是经过本地 Express server 代理
- 工作台恢复状态使用 `localStorage`
- 网页正文抽取由后端 `cheerio` 完成

## 3. 项目目录结构

```text
.
├── server/
│   ├── index.js
│   ├── deepseekClient.js
│   └── websiteFetcher.js
├── src/
│   ├── components/
│   ├── data/
│   ├── lib/
│   ├── pages/
│   ├── App.tsx
│   ├── App.css
│   └── index.css
├── README.md
├── FRONTEND_V1_SPEC.md
├── SUPABASE_SCHEMA_V1.sql
├── .env.example
└── package.json
```

### 目录与文件职责

#### `src/pages`

页面层，负责业务页面和页面级状态管理：

- `Dashboard.tsx`
- `DataSourceManagement.tsx`
- `ArticleGenerator.tsx`
- `RewriteCenter.tsx`
- `TaskCenter.tsx`
- `ContentGenerationRecords.tsx`
- `ExportSettings.tsx`

#### `src/components`

通用 UI 组件和布局组件：

- `DashboardLayout.tsx`
- `WorkspaceLayout.tsx`
- `SectionCard.tsx`
- `DataSourceTable.tsx`
- `StatusBadge.tsx`

#### `src/lib`

核心业务逻辑层，主要分为：

- Supabase 访问封装
- AI 接口请求封装
- 数据源、草稿、正式文章、发布队列的读写逻辑
- Dashboard 统计逻辑
- 本地工作台恢复逻辑
- 内容清洗与格式化逻辑

关键文件包括：

- `supabaseClient.ts`
- `dataSources.ts`
- `sourceAnalysis.ts`
- `websiteFetch.ts`
- `aiGeneration.ts`
- `aiRewrite.ts`
- `articleGeneration.ts`
- `generatedArticles.ts`
- `publishQueue.ts`
- `publishSettings.ts`
- `articleWorkspace.ts`
- `contentFormatters.ts`
- `dashboardStats.ts`

#### `server`

本地 Node/Express AI 服务：

- `index.js`
  - 定义所有 HTTP 接口
- `deepseekClient.js`
  - 负责 DeepSeek 配置、Prompt 构造、请求发送、JSON 解析与结果清洗
- `websiteFetcher.js`
  - 负责抓取单个公开网页并提取正文

#### `README.md`

面向项目展示和交付说明的文档，已按当前代码真实实现范围更新。

#### `FRONTEND_V1_SPEC.md`

前端早期规格文档。当前文档明显落后于代码现状，仍把项目描述为“仅前端 state + mock 数据、不接数据库、不接真实 API”。

接手时需要注意：

- 可将其视为早期交互与页面结构参考
- 不能把它当作当前实际实现说明
- 真实实现范围应以代码、`README.md`、本交接文档为准

#### `SUPABASE_SCHEMA_V1.sql`

V1 数据库建表脚本，定义了当前项目所依赖的核心表、索引、触发器和开发期宽松 RLS 策略。

## 4. 核心功能模块说明

### Dashboard

当前实现内容：

- 首页展示 4 个统计卡：
  - 已配置数据源
  - 已生成文章
  - 本月生成任务
  - 待优化文章
- 统计值通过 `src/lib/dashboardStats.ts` 从 Supabase 实时计数
- 页面还展示核心流程、快捷入口、最近任务列表

当前边界：

- 最近任务列表来自 `src/data/mockData.ts`
- 只有统计卡是真实数据，不是整页都基于实时任务表

### 数据源管理

#### 官网单页抓取

- 用户输入单个公开网页 URL
- 前端调用 `POST /api/fetch-website`
- 后端抓取网页 HTML 并抽取正文
- 前端再调用 `POST /api/analyze-source`
- AI 解析结果与原始正文一起保存到 `data_sources`

#### txt / md 公司资料解析

- 支持上传 `txt` / `md` 文件
- 支持直接粘贴资料正文
- 文件读取在前端通过 `FileReader` 完成
- 正文提交到 `POST /api/analyze-source`
- 解析结果保存到 `data_sources`

#### 公众号 / 行业文章手动输入解析

- 支持录入文章来源、文章链接、文章标题和正文
- 正文提交给 `POST /api/analyze-source`
- 结果保存到 `data_sources`

#### 当前实际读写

- 读取：`data_sources`
- 写入：`data_sources`
- 删除：`data_sources`

#### 当前边界

- “重新解析”按钮尚未接真实逻辑
- PDF / Word 选择后会提示暂不支持真实解析

### AI文章生成

当前实现内容：

- 从 Supabase 读取 `data_sources` 内容作为知识来源
- 用户配置 Brief、文章类型、SEO 关键词、结构规则
- 前端调用 `POST /api/generate-article`
- 服务端调用 DeepSeek 生成文章
- 返回标题、SEO 标题、Meta Description、正文、关键词、分数和摘要
- 前端支持编辑 Title Tag / Meta Description
- 支持保存任务模板、保存草稿、正式保存文章
- 支持把当前结果带入智能改写中心
- 支持工作台本地恢复

当前实际读写：

- 读取：`data_sources`
- 写入模板：`article_task_templates`
- 写入草稿：`article_drafts`
- 写入正式文章：`generated_articles`

### 智能改写中心

当前实现内容：

- 支持两种模式：
  - 内容优化
  - 内容再利用
- 支持从 `generated_articles` 中选择正式文章
- 也支持手动粘贴原文
- 前端调用 `POST /api/rewrite-article`
- 服务端调用 DeepSeek 生成改写结果
- 支持保存改写草稿和正式保存改写结果
- 支持从 AI文章生成页面带入内容
- 支持工作台本地恢复

当前实际读写：

- 读取：`generated_articles`
- 写入草稿：`article_drafts`
- 写入正式文章：`generated_articles`

### 任务中心

当前实现内容：

- 从 Supabase 读取模板和草稿
- 支持搜索、筛选、查看详情
- 支持继续编辑
- 支持删除

当前实际读写：

- 读取：`article_task_templates`
- 读取：`article_drafts`
- 删除：`article_task_templates`
- 删除：`article_drafts`

注意：

- 模板会恢复到 AI文章生成页
- 草稿当前统一带入后续编辑恢复逻辑
- 这是接手时需要重点重新梳理的一个区域

### 内容生成记录

当前实现内容：

- 从 `generated_articles` 读取正式文章列表
- 支持搜索、筛选、查看详情
- 支持删除
- 支持“发布准备”
- 发布准备会把内容写入 `publish_queue`

当前实际读写：

- 读取：`generated_articles`
- 删除：`generated_articles`
- 写入：`publish_queue`

注意：

- 页面里的“导出”按钮目前仍是轻量 toast 演示
- 真正的格式化导出逻辑在“官网对接 / 导出设置”页面

### 官网对接 / 导出设置

当前实现内容：

- 维护默认发布方式、默认导出格式、默认发布路径
- 读取并展示 `publish_queue`
- 支持查看格式化内容
- 支持复制内容
- 支持导出内容
- 支持标记已导出 / 模拟发布
- 支持删除队列项

当前实际读写：

- 读取：`publish_queue`
- 更新：`publish_queue`
- 删除：`publish_queue`
- 默认发布设置保存在浏览器 `localStorage`

注意：

- 官网 API 配置只是前端演示配置
- 不会真实发请求到外部 CMS

## 5. 数据流说明

完整链路如下：

1. 用户在数据源管理中录入资料
   - 官网单页 URL
   - txt/md 公司资料
   - 行业文章 / 公众号文章正文
2. 资料经过抓取或 AI 解析后，写入 Supabase `data_sources`
3. AI文章生成页面从 `data_sources` 中选择知识来源
4. 前端将表单参数和所选数据源正文发送到本地 AI Server
5. AI Server 调用 DeepSeek 生成文章
6. 生成结果可写入：
   - `article_drafts`
   - `generated_articles`
7. 智能改写中心从 `generated_articles` 读取正式文章，或接收手动粘贴内容
8. 改写结果再次写入：
   - `article_drafts`
   - `generated_articles`
9. 内容生成记录页展示 `generated_articles`
10. 用户从内容生成记录发起发布准备
11. 发布准备写入 `publish_queue`
12. 官网对接 / 导出设置读取 `publish_queue`
13. 最终执行：
   - 复制发布内容
   - 导出 Markdown / HTML / 纯文本
   - 模拟发布

简写链路：

`数据源管理 -> Supabase data_sources -> AI文章生成选择知识来源 -> DeepSeek 生成文章 -> article_drafts / generated_articles -> 智能改写中心 -> generated_articles -> 内容生成记录 -> publish_queue -> 官网对接 / 导出设置 -> 导出 / 模拟发布`

## 6. Supabase 数据表说明

## `data_sources`

### 用途

存储知识来源，包括官网网页、公司资料、行业文章等。

### 主要字段

- `id`
- `name`
- `source_type`
- `source_category`
- `source_subtype`
- `source_url`
- `file_name`
- `mime_type`
- `article_title`
- `raw_content`
- `keywords`
- `parsed_summary`
- `parsed_result`
- `extra_metadata`
- `status`
- `created_at`
- `updated_at`

### 读写页面

- 数据源管理：读 / 写 / 删
- AI文章生成：读

## `article_task_templates`

### 用途

保存 AI文章生成页面的任务模板。

### 主要字段

- `id`
- `template_name`
- `article_type`
- `purpose`
- `channel`
- `selected_source_categories`
- `selected_source_ids`
- `form_snapshot`
- `notes`
- `created_at`
- `updated_at`

### 读写页面

- AI文章生成：写
- 任务中心：读 / 删

## `article_drafts`

### 用途

保存文章草稿和改写草稿。

### 主要字段

- `id`
- `draft_type`
- `title`
- `article_type`
- `task_template_id`
- `source_generated_article_id`
- `title_tag`
- `meta_description`
- `summary`
- `preview_body`
- `full_text`
- `seo_score`
- `seo_state`
- `seo_summary`
- `settings_snapshot`
- `content_snapshot`
- `created_at`
- `updated_at`

### 读写页面

- AI文章生成：写
- 智能改写中心：写
- 任务中心：读 / 删

### 当前实现注意点

- schema 注释里草稿类型建议值是 `generator / rewrite`
- 当前页面代码保存改写草稿时使用的是 `rewrite_draft`
- 这是一个实现与 schema 注释不完全一致的地方，后续建议统一

## `generated_articles`

### 用途

保存正式内容资产，包括 AI文章生成结果和改写后的正式文章。

### 主要字段

- `id`
- `source_module`
- `title`
- `article_type`
- `keywords`
- `title_tag`
- `meta_description`
- `summary`
- `preview_body`
- `body_sections`
- `full_text`
- `seo_score`
- `seo_state`
- `seo_summary`
- `status`
- `source_draft_id`
- `source_article_id`
- `publish_status`
- `content_snapshot`
- `created_at`
- `updated_at`

### 读写页面

- AI文章生成：写
- 智能改写中心：读 / 写
- 内容生成记录：读 / 删

## `publish_queue`

### 用途

保存发布准备项，作为正式文章进入导出 / 模拟发布前的中间队列。

### 主要字段

- `id`
- `generated_article_id`
- `title`
- `article_type`
- `publish_format`
- `publish_path`
- `publish_method`
- `queue_status`
- `queued_at`
- `published_at`
- `export_config_snapshot`
- `publish_payload`
- `note`
- `created_at`
- `updated_at`

### 读写页面

- 内容生成记录：写
- 官网对接 / 导出设置：读 / 更 / 删

### 当前实现注意点

- SQL 注释建议的状态值偏向 `pending / simulated_published / removed`
- 当前前端实际使用的状态值主要是：
  - `prepared`
  - `exported`
  - `simulated_published`
- 这是 schema 注释与运行时实现不完全一致的地方，后续建议统一

## 7. 后端接口说明

当前接口定义在 `server/index.js`。

## `GET /api/health`

### 用途

服务健康检查。

### 请求体

无。

### 返回结果核心字段

- `ok`
- `message`

### 是否调用 DeepSeek

否。

### 是否只是抓取 / 解析

否，纯健康检查。

## `GET /api/ai-config-check`

### 用途

检查 AI 服务端配置是否可用。

### 请求体

无。

### 返回结果核心字段

- `provider`
- `hasApiKey`
- `baseUrl`
- `model`

### 是否调用 DeepSeek

否。

### 是否只是抓取 / 解析

否，纯配置检查。

## `POST /api/generate-article`

### 用途

根据知识来源和文章生成参数调用 DeepSeek 生成 SEO 文章。

### 请求体核心字段

- `articleTopic`
- `articleType`
- `targetAudience`
- `contentBrief`
- `painPoints`
- `sellingPoints`
- `primaryKeywords`
- `secondaryKeywords`
- `semanticKeywords`
- `longTailKeywords`
- `selectedSources`
- `articleLength`
- `tone`
- `structureOptions`
- `useMock`

### 返回结果核心字段

- `title`
- `seoTitle`
- `metaDescription`
- `content`
- `primaryKeywords`
- `secondaryKeywords`
- `semanticKeywords`
- `longTailKeywords`
- `score`
- `scoreLabel`
- `summary`

### 是否调用 DeepSeek

是。

### 是否只是抓取 / 解析

否，是文章生成接口。

## `POST /api/rewrite-article`

### 用途

对已有文章做内容优化或内容再利用。

### 请求体核心字段

- `mode`
- `sourceTitle`
- `sourceContent`
- `articleType`
- `rewriteRequirement`
- `optimizationGoals`
- `rewriteStrength`
- `tone`
- `targetChannel`
- `outputFormat`
- `outputLength`
- `primaryKeywords`
- `secondaryKeywords`
- `useMock`

### 返回结果核心字段

- `title`
- `summary`
- `content`
- `optimizationNotes`
- `channelSuggestions`
- `primaryKeywords`
- `secondaryKeywords`
- `score`
- `scoreLabel`

### 是否调用 DeepSeek

是。

### 是否只是抓取 / 解析

否，是改写接口。

## `POST /api/analyze-source`

### 用途

把非结构化资料转为结构化知识结果。

### 请求体核心字段

- `sourceType`
- `sourceName`
- `sourceUrl`
- `title`
- `rawContent`
- `userKeywords`
- `sourceCategory`

### 返回结果核心字段

- `sourceCategory`
- `summary`
- `coreInsights`
- `keywords`
- `reusableTopics`
- `valueTags`
- `suggestedArticleTypes`
- `confidence`

### 是否调用 DeepSeek

是。

### 是否只是抓取 / 解析

是，属于 AI 结构化解析接口。

## `POST /api/fetch-website`

### 用途

抓取单个公开网页并抽取正文文本。

### 请求体核心字段

- `url`

### 返回结果核心字段

- `url`
- `title`
- `metaDescription`
- `textContent`
- `wordCount`
- `status`

### 是否调用 DeepSeek

否。

### 是否只是抓取 / 解析

是，只做抓取和正文抽取。

## 8. AI Prompt 与能力边界

### 当前 AI 能力

#### AI文章生成

- 用于生成中文 SEO 文章
- 输入包括主题、文章类型、受众、关键词、结构要求和知识来源
- 输出包括标题、SEO 标题、Meta Description、正文、关键词和摘要

#### 智能改写

- 支持两种模式：
  - 内容优化
  - 内容再利用
- 内容优化偏向标题、结构、关键词覆盖和专业表达优化
- 内容再利用偏向多渠道适配和输出形式调整

#### 数据源解析

- 用于把网页正文、文件正文、行业文章正文转成结构化结果
- 结构化结果包括：
  - 摘要
  - 关键词
  - 核心观点 / 核心信息
  - 可复用选题
  - 参考价值标签
  - 建议文章类型

### 已做内容清洗

服务端在 `deepseekClient.js` 中已经做了部分清洗逻辑，用于避免以下占位内容进入正式正文：

- `正文内容1`
- `正文内容2`
- `正文预览`
- `CTA`
- `结构标题`
- `模块1`
- `section 1`

这部分逻辑主要通过 `cleanStandalonePlaceholderHeadings()` 和相关 normalize 逻辑实现。

### 能力边界

- 当前能力更接近“AI 内容生成与改写工作台”
- 不是一个完全自动 SEO 决策系统
- 没有独立的搜索量分析、竞争度分析、SERP 监控或自动化投放能力
- SEO 分数仍是模型返回结果和展示逻辑的一部分，不是独立评分引擎

## 9. V1 已实现

- Supabase 数据持久化
- DeepSeek 文章生成
- DeepSeek 智能改写
- 数据源真实解析入库
- txt/md 文件读取
- 单个公开网页 URL 抓取
- 内容资产管理
- 发布准备队列
- Dashboard 真实统计
- Markdown / HTML / 纯文本导出格式逻辑

补充展开：

- `data_sources`、`article_task_templates`、`article_drafts`、`generated_articles`、`publish_queue` 都已接入真实读写
- 文章生成和改写都经过本地 Express server 再调用 DeepSeek
- 网站抓取已支持 HTML 清洗、正文提取、标题和 Meta Description 提取
- 正式文章可以加入发布准备队列，并在导出设置页复制、导出、标记状态

## 10. V1 边界

- 不支持真实 CMS 发布
- 官网对接仍为模拟对接 / 导出准备
- 网页抓取只支持单个公开静态网页
- 不支持整站爬取
- 不支持登录页面抓取
- 不支持强反爬页面
- 不支持复杂 JS 动态渲染页面完整抓取
- PDF / Word 真实解析暂未实现
- 未接 Supabase Auth 多用户权限
- 不做生产级权限隔离

还应注意：

- 当前 RLS 采用开发期宽松策略，不适合直接用于生产环境
- 发布 API 配置不做真实加密保存和真实连通性测试
- Dashboard 最近任务是静态展示数据
- 数据源“重新解析”尚未完成

## 11. 环境变量说明

以下只写变量名和用途，不包含任何真实 key。

### 前端变量

#### `VITE_SUPABASE_URL`

Supabase 项目 URL，供前端初始化客户端使用。

#### `VITE_SUPABASE_ANON_KEY`

Supabase anon key，供前端直接访问受限数据表使用。

#### `VITE_AI_SERVER_BASE_URL`

可选。前端请求本地或部署后 AI Server 的基地址，未配置时默认指向本机 `8787` 端口。

### 服务端变量

#### `AI_PROVIDER`

当前默认值为 `deepseek`，用于标记 AI 提供方。

#### `DEEPSEEK_API_KEY`

服务端调用 DeepSeek API 所需密钥。

#### `DEEPSEEK_BASE_URL`

DeepSeek API 基础地址。

#### `DEEPSEEK_MODEL`

DeepSeek 模型名称。

#### `AI_SERVER_PORT`

本地 Express server 端口，默认 `8787`。

## 12. 本地启动方式

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量

在项目根目录准备前端和服务端环境变量。

前端至少需要：

```bash
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

服务端至少需要：

```bash
AI_PROVIDER=deepseek
DEEPSEEK_API_KEY=
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-chat
AI_SERVER_PORT=8787
```

可选：

```bash
VITE_AI_SERVER_BASE_URL=http://localhost:8787
```

### 3. 初始化数据库

在 Supabase SQL Editor 中执行：

```sql
-- 执行项目根目录的 SUPABASE_SCHEMA_V1.sql
```

### 4. 启动前端

```bash
npm run dev
```

### 5. 启动后端

```bash
npm run dev:server
```

### 6. 验证接口

```bash
curl http://localhost:8787/api/health
curl http://localhost:8787/api/ai-config-check
```

### 7. 访问本地页面

- 前端默认访问地址：`http://localhost:5173`
- AI Server 默认访问地址：`http://localhost:8787`

## 13. 部署建议

### 推荐方案

- 前端：Vercel
- 后端：Render 或 Railway
- 数据库：Supabase Cloud
- AI：DeepSeek API
- 代码仓库：GitHub

### 部署注意事项

- `DEEPSEEK_API_KEY` 只能放在后端部署平台环境变量中
- 不要放到 `VITE_` 前端变量里
- Supabase anon key 可以放前端
- `service_role` 绝对不能放前端
- 如果前后端分离部署，需要配置前端的 `VITE_AI_SERVER_BASE_URL`
- 后端部署后需要根据前端域名配置 CORS
- 生产环境应重新收紧 Supabase RLS，不要沿用当前开发期 permissive policy

### 当前项目部署时特别注意

- 前端直接请求 Supabase，因此前端环境变量必须完整
- 前端也会请求 AI Server，因此 AI Server 域名必须对前端可达
- 当前 `websiteFetcher` 依赖服务端网络访问目标网页，部署环境可能受目标站点反爬影响

## 14. 面试演示流程

推荐 6-8 步：

1. 打开 Dashboard，说明统计卡来自 Supabase 实时计数，而不是纯静态数字。
2. 进入数据源管理，演示输入一个公开网页 URL 或粘贴行业文章正文，完成解析并写入 `data_sources`。
3. 进入 AI文章生成，选择刚入库的知识来源，填写 Brief 和关键词策略，调用 DeepSeek 生成文章。
4. 现场演示保存正式文章，说明结果会写入 `generated_articles`。
5. 进入智能改写中心，选择正式文章做一次内容优化或内容再利用，并再次正式保存。
6. 进入内容生成记录，展示正式内容列表、详情和“发布准备”入口。
7. 将文章加入发布准备队列，说明该操作会写入 `publish_queue`。
8. 进入官网对接 / 导出设置，展示待发布列表、复制内容、导出文件和模拟发布状态更新。

## 15. V2 规划

- Supabase Auth
- 团队多用户和权限
- PDF / Word 真实解析
- 更稳定的网页正文抽取
- 真实 CMS API 发布
- SEO 评分模型
- 多渠道内容日历
- 更完整的数据源引用追踪

可继续演进的方向还包括：

- 数据源重新解析与批量任务
- 更清晰的任务状态机
- 数据源引用片段与来源回溯
- 正式文章与发布记录的状态联动
- AI 生成质量评估与人工审核节点

## 附：接手开发时的关键提醒

### 1. 不要完全相信 `FRONTEND_V1_SPEC.md`

该文档属于早期前端规格说明，已经落后于当前代码实现。当前项目已经不再是“纯 mock 前端”。

### 2. 优先以代码和当前文档为准

建议按以下优先级理解项目现状：

1. 代码实现
2. `README.md`
3. `PROJECT_HANDOFF.md`
4. `SUPABASE_SCHEMA_V1.sql`
5. `FRONTEND_V1_SPEC.md`

### 3. 下一阶段最值得先统一的点

- 统一 schema 注释与运行时状态值
- 统一草稿类型枚举
- 把任务中心“继续编辑”恢复逻辑进一步理顺
- 收紧 RLS 与接入 Auth
- 补齐真实 CMS 发布与文件解析能力
