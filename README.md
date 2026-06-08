# 企业 SEO 文章自动生成发布助手

一个面向企业内容运营团队的 AI Web App，用于把数据源沉淀、知识库管理、SEO 文章生成、智能改写、内容记录与发布准备串成一条可演示、可运行的内容工作流。

项目当前基于 React + TypeScript + Vite 构建前端，使用 Supabase 作为数据存储，使用本地 Node/Express 服务代理 DeepSeek 能力，并把数据源、文章草稿、正式文章和发布准备队列统一管理。

## 项目简介

- 面向企业内容运营团队的 AI Web App
- 通过数据源管理沉淀企业知识库
- 使用 DeepSeek 生成 SEO 文章和智能改写
- 使用 Supabase 管理数据源、文章草稿、正式文章和发布准备队列
- 适合作为前端工程、AI 应用集成、Supabase 数据建模和内容工作流设计的项目展示

## 核心亮点

- 企业知识库驱动内容生成
  - 数据源先入库，再被 AI 文章生成和智能改写模块复用，而不是直接用固定 mock 文案生成结果。
- 数据源真实解析入库
  - 支持单个公开网页抓取正文、txt/md 文本资料读取、行业文章正文粘贴解析，并保存到 `data_sources`。
- AI 文章生成
  - 前端根据所选知识来源拼装上下文，通过本地 Express 服务调用 DeepSeek，生成标题、Meta Description、正文、关键词和摘要。
- 智能改写与内容再利用
  - 支持基于正式文章或手动输入内容做优化/再利用，两条链路都接入 DeepSeek 改写接口。
- 内容生成记录
  - 正式保存内容会进入 `generated_articles`，可检索、查看、删除，并继续加入发布准备。
- 发布准备队列
  - 内容生成记录可加入 `publish_queue`，后续在导出设置页统一做复制、导出和模拟发布。
- Dashboard 真实数据统计
  - 首页统计卡来自 Supabase 实际计数，而不是纯静态数字。

## 技术栈

- React
- TypeScript
- Vite
- Supabase
- DeepSeek API
- Node.js + Express
- CSS

补充说明：

- 路由使用轻量 hash 路由
- 前端工作台状态使用 `localStorage` 做离开页面后的恢复
- 网页正文抽取使用 `cheerio`

## 核心功能模块

### 1. Dashboard

- 展示已配置数据源、已生成文章、本月任务数、待优化文章数
- 统计卡来自 Supabase 实时计数
- 核心流程、快捷入口、最近任务列表用于演示整体工作流

### 2. 数据源管理

- 官网网页抓取
  - 调用本地服务抓取单个公开网页正文
  - 再调用 DeepSeek 解析为结构化知识结果
  - 可保存到 `data_sources`
- 公司资料知识库上传
  - 当前真实支持 `txt` / `md` 文件读取
  - 也支持手动粘贴正文后解析
  - 解析结果可保存到 `data_sources`
- 公众号 / 行业文章导入
  - 支持链接录入 + 手动正文粘贴
  - 通过 DeepSeek 输出摘要、关键词、可复用选题等结构化信息
  - 可保存为行业参考资料
- 已配置数据源列表
  - 从 Supabase 读取并展示已入库数据源
  - 支持查看摘要、删除

### 3. AI文章生成

- 从 Supabase 读取已沉淀的数据源内容
- 以知识来源分类作为选材入口
- 配置内容 Brief、文章类型、结构规则、SEO 关键词策略
- 调用本地 AI Server -> DeepSeek 生成文章
- 支持编辑 Title Tag / Meta Description
- 支持保存任务模板、保存草稿、正式保存文章
- 支持从当前生成结果一键带入智能改写中心
- 支持工作台内容本地恢复

### 4. 智能改写中心

- 支持两种模式
  - 内容优化
  - 内容再利用
- 可从 `generated_articles` 搜索正式文章作为改写输入
- 也支持手动粘贴原文
- 调用 DeepSeek 生成改写结果、优化建议、渠道建议、关键词结果
- 支持保存改写草稿、正式保存改写结果
- 支持从 AI文章生成页直接带入当前文章继续改写
- 支持工作台内容本地恢复

### 5. 任务中心

- 从 Supabase 读取任务模板和文章草稿
- 支持筛选、查看详情、删除
- 支持把模板恢复到 AI文章生成页继续使用
- 支持把草稿带入后续编辑流程

### 6. 内容生成记录

- 从 `generated_articles` 读取正式文章列表
- 支持搜索、筛选、查看详情、删除
- 支持发起“发布准备”
- 发布准备会把文章写入 `publish_queue`

### 7. 官网对接 / 导出设置

- 维护全局默认发布方式、默认导出格式、默认发布路径
- 查看并管理待发布内容列表
- 支持复制格式化内容
- 支持导出 Markdown / HTML / 纯文本文件
- 支持模拟连接测试与模拟发布状态更新

## 数据流说明

当前项目的数据流可以概括为：

`数据源管理 -> Supabase 知识库 -> AI文章生成 -> 智能改写 -> 内容资产库 -> 发布准备队列 -> 导出 / 模拟发布`

更具体一点：

1. 在数据源管理中录入官网网页、文本资料、行业文章
2. 解析后的结构化结果保存到 Supabase `data_sources`
3. AI文章生成从知识库选择来源并调用 DeepSeek 生成文章
4. 生成结果可保存为草稿或正式文章
5. 正式文章进入 `generated_articles`，成为内容资产库
6. 智能改写中心可基于正式文章继续优化或做多渠道再利用
7. 内容生成记录中的正式文章可加入 `publish_queue`
8. 官网对接 / 导出设置页统一处理复制、导出和模拟发布

## 本地运行方式

### 1. 安装依赖

```bash
npm install
```

### 2. 配置前端环境变量

在项目根目录新建 `.env.local`：

```bash
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

可选：

```bash
VITE_AI_SERVER_BASE_URL=http://localhost:8787
```

### 3. 配置服务端环境变量

可直接复制 `.env.example` 后补齐服务端变量，或在根目录创建自己的环境文件：

```bash
AI_PROVIDER=deepseek
DEEPSEEK_API_KEY=your-deepseek-api-key
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-chat
AI_SERVER_PORT=8787
```

注意：

- `DEEPSEEK_API_KEY` 只能放在服务端环境变量中，不要使用 `VITE_` 前缀暴露到前端
- 如果没有配置 `DEEPSEEK_API_KEY`，数据源 AI 解析、AI文章生成、智能改写都会报错

### 4. 初始化数据库

在 Supabase SQL Editor 中执行项目根目录的 `SUPABASE_SCHEMA_V1.sql`，创建以下核心表：

- `data_sources`
- `article_task_templates`
- `article_drafts`
- `generated_articles`
- `publish_queue`

### 5. 启动前端

```bash
npm run dev
```

### 6. 启动后端 AI 服务

```bash
npm run dev:server
```

默认服务地址：

- 前端：`http://localhost:5173`
- 本地 AI Server：`http://localhost:8787`

### 7. 可选检查

```bash
curl http://localhost:8787/api/health
curl http://localhost:8787/api/ai-config-check
```

## 环境变量说明

以下仅为示例，不包含任何真实密钥。

### 前端

```bash
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

### 服务端

```bash
DEEPSEEK_API_KEY=your-deepseek-api-key
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-chat
```

可选补充：

```bash
AI_PROVIDER=deepseek
AI_SERVER_PORT=8787
VITE_AI_SERVER_BASE_URL=http://localhost:8787
```

## 数据库说明

当前 V1 的核心表如下：

### `data_sources`

- 存放官网网页、文本资料、行业文章等知识来源
- 保存原文、关键词、解析摘要、结构化解析结果

### `article_task_templates`

- 存放 AI文章生成页保存的任务模板
- 保存来源分类、表单快照和文章配置

### `article_drafts`

- 存放文章草稿和改写草稿
- 保存标题、摘要、正文预览、配置快照、内容快照

### `generated_articles`

- 存放正式保存的内容资产
- 包含 AI文章生成和智能改写保存的正式文章

### `publish_queue`

- 存放加入发布准备列表的内容
- 用于后续复制、导出、模拟发布和状态更新

补充说明：

- 项目已提供 `SUPABASE_SCHEMA_V1.sql`
- 当前 schema 已开启 RLS，但仍是开发期宽松策略，方便 V1 演示

## V1 已实现

以下内容为当前代码中已经落地的能力：

### 已打通的真实链路

- Supabase 数据读写已经接入
  - 数据源、模板、草稿、正式文章、发布队列都不是纯内存状态
- 本地 Express AI 服务已经接入
  - 支持 `/api/fetch-website`
  - 支持 `/api/analyze-source`
  - 支持 `/api/generate-article`
  - 支持 `/api/rewrite-article`
- DeepSeek Prompt 构造已经实现
  - 数据源解析、文章生成、文章改写均有独立 prompt 逻辑和 JSON 结果归一化

### 前端模块能力

- Dashboard 统计卡读取真实 Supabase 计数
- 数据源管理支持保存、读取、删除数据源
- AI文章生成支持从真实知识库取数并生成文章
- 智能改写中心支持从正式文章中选文并生成改写结果
- 任务中心支持真实读取模板和草稿
- 内容生成记录支持真实读取和删除正式文章
- 发布准备队列支持真实入库、读取、删除和状态变更
- 官网对接 / 导出设置支持复制内容与浏览器本地导出文件

### 状态恢复与演示友好能力

- AI文章生成支持本地恢复未完成工作台状态
- 智能改写中心支持本地恢复未完成工作台状态
- 支持从文章生成页把结果带入改写中心
- 支持从任务中心恢复模板和部分草稿继续编辑

## V1 边界 / 未实现

以下内容在 README 中需要明确区分，不作为“已完成能力”表述：

- 官网发布为模拟发布，不请求真实 CMS
- 网页抓取只支持单个公开静态网页
- PDF / Word 真实解析暂未支持
- 登录权限为后续扩展
- 不支持整站爬取

结合当前代码，V1 还存在这些边界：

- 文件上传虽然允许选择 PDF / Word，但当前真实可解析的只有 `txt` / `md`
- 发布页的 API 配置仅用于演示字段结构，不做真实鉴权存储与真实接口调用
- 数据源列表中的“重新解析”按钮仍是占位，尚未接真实逻辑
- Dashboard 的最近任务列表仍为展示型静态数据，不是任务表实时联动
- 内容生成记录里的“导出”按钮当前是轻量演示；真正的导出文件能力在“官网对接 / 导出设置”页完成
- 当前无 Supabase Auth，RLS 仍是开发期宽松策略，不适合直接生产上线

## V2 规划

- Supabase Auth
- 更完整的权限与 RLS
- PDF / Word 解析
- 真实 CMS 发布
- 多用户团队协作
- 更完整的 SEO 评分模型

也包括以下可继续演进方向：

- 数据源重新解析与批量管理
- 多文件知识检索 / 引用溯源
- 更完整的站点抓取与结构化抽取
- 发布日志、失败重试、真实发布回执

## 面试展示建议

推荐按照 5-7 步演示，尽量突出“已实现链路”而不是只展示页面：

1. 先打开 Dashboard，说明它不是纯静态首页，统计卡来自 Supabase 实际计数。
2. 进入数据源管理，现场演示录入一个公开网页或粘贴一段行业文章正文，完成 AI 解析并保存到知识库。
3. 进入 AI文章生成，选择刚保存的知识来源，填写 Brief 和关键词策略，调用 DeepSeek 生成文章。
4. 展示生成结果中的 Title Tag、Meta Description、正文预览，并演示“保存草稿”或“正式保存文章”。
5. 进入内容生成记录，展示刚才保存的正式文章确实已经入库，可检索、查看详情、加入发布准备。
6. 进入智能改写中心，基于正式文章做一次“内容优化”或“内容再利用”，再正式保存一版改写结果。
7. 最后进入官网对接 / 导出设置，展示待发布队列、复制内容、导出文件和模拟发布，明确说明 V1 只做到发布准备，不做真实 CMS 发布。

## 项目结构

```text
.
├── server/                 # 本地 Node/Express AI 服务
├── src/
│   ├── components/         # 通用组件
│   ├── data/               # 静态选项与部分展示数据
│   ├── lib/                # Supabase、AI、发布队列、工作台状态等逻辑
│   └── pages/              # 各业务页面
├── SUPABASE_SCHEMA_V1.sql  # V1 数据库建表脚本
└── .env.example            # 环境变量示例
```

## 说明

- 本项目更适合展示“前端 + Supabase + AI 集成 + 内容工作流设计”的完整能力。
- README 已按当前代码真实实现情况编写，刻意区分了 V1 已实现与 V2 规划，避免把未落地能力写成已完成。
