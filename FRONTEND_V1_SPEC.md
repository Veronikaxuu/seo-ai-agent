# FRONTEND V1 Spec

## 1. 文档目的

本文档用于说明当前前端 V1 Demo 的实际实现范围，帮助后续前端、后端、AI 工程和产品设计协同对齐。

当前项目定位为：

- 面向企业内容运营人员的「企业 SEO 文章自动生成发布助手」前端 Demo
- 以 React + Vite + TypeScript 实现
- 当前仅使用前端 state 和 mock 数据
- 不接真实 API
- 不接数据库
- 不做真实登录鉴权
- 不做真实抓取、文件解析、内容发布

本文档覆盖：

- 页面结构
- 模块功能
- 核心用户流程
- 各主要按钮的预期行为
- mock 数据结构
- 后续需要接入真实后端和 AI 能力的位置

## 2. 技术与架构概览

### 2.1 技术栈

- 框架：React
- 构建：Vite
- 语言：TypeScript
- 路由：基于 `window.location.hash` 的轻量 hash 路由
- 样式：全局 CSS，统一 B 端 SaaS 风格

### 2.2 当前路由

路由定义位于 `src/App.tsx`，当前页面包括：

- `#dashboard` -> Dashboard 首页
- `#data-sources` -> 数据源管理
- `#article-generator` -> AI文章生成
- `#rewrite-center` -> 智能改写中心
- `#task-center` -> 任务中心
- `#records` -> 内容生成记录
- `#export-settings` -> 官网对接 / 导出设置

### 2.3 页面布局模式

当前有两类主布局：

- 后台内容页布局：`DashboardLayout`
  - 用于 `Dashboard`、`数据源管理`、`任务中心`、`内容生成记录`、`官网对接 / 导出设置`
  - 左侧为导航栏，右侧为主内容区
- 工作台布局：`WorkspaceLayout`
  - 用于 `AI文章生成`、`智能改写中心`
  - 顶部为工作台标题区，下面为左右双栏工作区

## 3. 全局信息架构

### 3.1 产品模块职责

- `Dashboard`
  - 展示全局概览、核心流程、快捷入口、最近任务
- `数据源管理`
  - 管理官网网页、公司资料、公众号/行业文章等知识来源
- `AI文章生成`
  - 配置知识来源、Brief、文章规则、SEO 策略并生成文章
- `智能改写中心`
  - 对正式保存文章或手动输入内容进行优化和再利用
- `任务中心`
  - 存放文章草稿和任务模板
- `内容生成记录`
  - 存放正式保存的文章/改写结果
- `官网对接 / 导出设置`
  - 管理发布配置、模拟连接和待发布内容

### 3.2 当前职责边界

- 草稿和模板不进入正式记录
- 正式保存的内容进入 `内容生成记录`
- 从 `内容生成记录` 发起 `发布准备`
- 待发布内容进入 `官网对接 / 导出设置`
- `官网对接 / 导出设置` 只做模拟发布准备，不做真实发布

## 4. 页面规格

## 4.1 Dashboard 首页

### 页面目标

帮助用户快速理解产品结构、当前内容资产状态和核心工作流入口。

### 模块结构

1. 页面标题区
2. 数据概览卡片
3. 核心流程
4. 快捷入口
5. 最近任务列表

### 主要展示内容

- 统计卡：已配置数据源、已生成文章、本月生成任务、待优化文章
- 流程卡：数据源沉淀 -> 内容 Brief -> SEO 策略 -> AI 生成 -> 智能改写 -> 导出发布
- 快捷入口：添加数据源、AI文章生成、进入智能改写中心
- 最近任务列表：展示任务名称、文章类型、状态、更新时间、操作

### 主要按钮行为

- `AI文章生成`
  - 跳转到 `#article-generator`
- `添加数据源`
  - 跳转到 `#data-sources`
- 最近任务 `查看`
  - 跳转到 `#article-generator`
- 最近任务 `继续`
  - 如果任务未完成，跳转到 `#article-generator`
- 最近任务 `改写`
  - 如果任务已完成，跳转到 `#rewrite-center`

### Dashboard 侧边栏账号区

仅在 Dashboard 页面显示账号 / 工作区卡片。

#### 当前工作区

- 工作区名称：`企业内容运营团队`

#### 当前账号 mock

- 默认账号：
  - `Hanyi Xu`
  - `veronikaxu1258@gmail.com`

#### 账号相关按钮行为

- `切换账号` / `登录 / 切换账号`
  - 打开切换账号 Modal
  - 可选已有 mock 账号
  - 可输入邮箱新增账号
  - 确认后更新左侧账号信息
  - toast：`已切换账号。`
- `添加账号`
  - 如果邮箱非空，新增一条账号数据
  - toast：`已添加账号。`
- `退出登录`
  - 打开确认 Modal
  - 确认后将当前账号设为未登录
  - toast：`已退出登录`

## 4.2 数据源管理

### 页面目标

沉淀企业内容知识库，为文章生成提供知识来源。

### 模块结构

1. 页面标题区
2. 官网网页抓取
3. 公司资料知识库上传
4. 公众号 / 行业文章导入
5. 已配置数据源列表

### 模块 1：官网网页抓取

#### 当前字段

- 数据源名称
- 网页 URL
- 数据源类型
- 内容提取方式
- 正文输入框（仅在手动粘贴正文时显示）

#### 按钮行为

- `测试抓取内容`
  - 将 `websiteParsed` 设为 `true`
  - 右侧显示 mock 解析结果
- `保存为数据源`
  - toast：`已保存到企业内容知识库`

#### mock 解析结果

来源：`getWebsiteParsedResult(sourceType)`

包括：

- 系统归类
- 页面标题
- 正文摘要
- 企业名称
- 企业介绍
- 产品 / 服务
- 核心卖点
- 目标客户
- 行业关键词
- 长尾关键词建议

### 模块 2：公司资料知识库上传

#### 当前字段

- 上传区占位
- 文件类型
- 已上传文件列表

#### 按钮行为

- `解析文件`
  - 将 `fileParsed` 设为 `true`
  - 右侧显示 mock AI 解析结果
- `保存到知识库`
  - toast：`文件已保存到企业内容知识库`

#### 当前 mock 文件

- `玻尿酸保湿精华液产品介绍.pdf`
- `公司年度报告2026.docx`
- `产品FAQ.md`

#### mock 解析结果

来源：`getFileParsedResult(fileType)`

包括：

- 系统归类
- 文档摘要
- 产品信息
- 目标客户
- 核心卖点
- 行业关键词
- 可生成文章主题

### 模块 3：公众号 / 行业文章导入

#### 当前字段

- 文章来源名称
- 文章链接
- 文章标题
- 文章正文
- 关键词标签
- 资料类型

#### 按钮行为

- `解析文章`
  - 将 `articleParsed` 设为 `true`
  - 右侧显示 mock AI 解析结果
- `保存为行业参考资料`
  - toast：`已保存为行业参考资料`

#### mock 解析结果

来源：`getArticleParsedResult(materialType)`

包括：

- 系统归类
- 文章摘要
- 核心观点
- 行业关键词
- 可复用选题
- 参考价值标签

### 模块 4：已配置数据源列表

#### 展示字段

- 数据源名称
- 类型
- 关键词标签
- 解析状态
- 更新时间
- 操作

#### 操作按钮行为

- `查看摘要`
  - 当前仅按钮展示，未绑定事件
- `重新解析`
  - 当前仅按钮展示，未绑定事件
- `删除`
  - 当前仅按钮展示，未绑定事件

说明：数据源列表按钮目前主要用于 UI 占位和后续交互扩展。

## 4.3 AI文章生成

### 页面目标

基于企业知识来源、Brief 和 SEO 策略生成适合官网发布的 SEO 文章。

### 页面结构

- 顶部工作台标题区
- 左侧配置面板
- 右侧生成与预览面板

### 左侧模块

1. 选择知识来源
2. 内容 Brief 设置
3. 文章类型与生成规则
4. SEO关键词策略
5. 底部操作栏

### 模块 1：选择知识来源

#### 当前字段与交互

- 搜索特定文件
- 知识来源多选项
- 已选择特定文件（当前默认无数据）
- 选择结果摘要

#### 按钮 / 控件行为

- 勾选知识来源
  - 更新 `selectedSources`
  - 状态从 `已保存` 变为 `编辑中`
- 移除已选文件
  - 从 `selectedFiles` 中删除
- 摘要说明
  - 文案格式：`已关联 X 类知识来源，已指定 Y 个特定文件`

### 模块 2：内容 Brief 设置

#### 当前字段

- 生成对象类型
- 具体对象名称
- 文章主题
- 目标受众
- 内容 Brief
- 用户痛点（折叠）
- 重点卖点（折叠）
- 生成目的
- 目标渠道

#### 关键行为

- 修改任意字段
  - 更新表单 state
  - `saveStatus` 置为 `编辑中`
- 修改 `文章主题`
  - 同步更新 `taskTitle`

### 模块 3：文章类型与生成规则

#### 当前字段

- 文章类型
- 文章长度
- 段落数量
- 标题生成方式
- 手动标题（条件显示）
- 内容结构开关
  - 引言
  - 目录
  - 结论
  - CTA
- 文章风格

### 模块 4：SEO关键词策略

#### 当前字段

- 主关键词
- 次核心关键词
- 语义扩展词
  - 自动补充 / 自定义
- 长尾关键词
  - 自动补充 / 自定义
- AI 推荐关键词

#### 按钮行为

- `AI 推荐关键词`
  - 当前为视觉占位按钮，未绑定行为
- 点击推荐关键词 chip
  - 将关键词追加到 `semanticKeywords`
  - 自动切换 `semanticMode` 为 `custom`

### 左侧底部操作

- `生成文章`
  - 使用 `generatedArticlePreview` 覆盖右侧预览数据
  - 若为手动标题，则覆盖生成结果标题
  - `saveStatus` 置为 `已保存`
  - toast：`文章已生成`
- `保存任务模板`
  - 打开保存模板 Modal

### 保存模板 Modal

#### 当前字段

- 任务模板名称

#### 按钮行为

- `取消`
  - 关闭 Modal
- `确认保存`
  - `saveStatus` 置为 `已保存`
  - toast：`已保存为任务模板，可在任务中心查看`

### 右侧模块

1. SEO 评分
2. SEO 信息
3. 文章预览

### 右侧按钮行为

- `保存为草稿`
  - toast：`已保存为草稿，可在任务中心继续编辑。`
- `正式保存文章`
  - toast：`文章已正式保存，可在 SEO文章生成记录中查看。`
  - 注意：当前 toast 文案仍保留旧名称 `SEO文章生成记录`
- `进入智能改写`
  - 跳转到 `#rewrite-center`
- `复制全文`
  - 复制右侧文章标题、正文、CTA 到剪贴板
  - toast：`已复制全文。`

### 当前右侧 SEO 信息字段

- Title Tag
- Meta Description

这两个字段可直接编辑当前预览数据。

## 4.4 智能改写中心

### 页面目标

对正式保存内容做二次优化，或复用为其他渠道内容。

### 页面结构

- 顶部工作台标题区
- 左侧参数工作区
- 右侧结果预览区

### Tab 结构

- `内容优化`
- `内容再利用`

### 内容优化 Tab

#### 当前字段

- 搜索正式文章
- 搜索结果列表
- 已选中文章卡片
- 手动输入或粘贴文章内容
- 改写需求描述
- 优化目标
- 改写强度
- 文章风格
- SEO 优化关键词
- 字数调整

#### 交互行为

- 搜索文章
  - 从 `formalArticleRecords` 里按标题过滤
- 选择搜索结果
  - 填充搜索框
  - 设置 `selectedOptimizeArticle`
- `取消选择`
  - 清空已选中文章
- 修改任意字段
  - `saveStatus` 置为 `编辑中`
- `开始优化`
  - 使用 `optimizedRewriteResult`
  - toast：`优化结果已生成`

### 内容再利用 Tab

#### 当前字段

- 搜索正式文章
- 搜索结果列表
- 已选中文章卡片
- 手动输入或粘贴原始内容
- 再利用需求描述
- 目标渠道
- 输出形式
- 目标受众
- 语气风格
- 保留关键词

#### 交互行为

- 搜索文章
  - 从 `formalArticleRecords` 里按标题过滤
- 选择搜索结果
  - 填充搜索框
  - 设置 `selectedRepurposeArticle`
- `取消选择`
  - 清空已选文章
- 点击渠道 chip
  - 切换 `channel`
- `生成再利用内容`
  - 使用 `repurposedRewriteResult`
  - toast：`再利用内容已生成`

### 右侧结果区

#### 模块内容

- 改写结果预览
- 关键词覆盖提示
- 渠道适配建议

#### 右侧按钮行为

- `保存草稿`
  - toast：`已保存为改写草稿，可在任务中心继续编辑。`
- `正式保存`
  - toast：`改写结果已正式保存，可在 SEO文章生成记录中查看。`
  - 注意：当前 toast 文案仍保留旧名称 `SEO文章生成记录`
- `复制内容`
  - 复制改写结果标题、摘要、正文
  - toast：`已复制改写内容。`

## 4.5 任务中心

### 页面目标

管理文章草稿和任务模板，不承载正式内容资产。

### 模块结构

1. 页面标题区
2. 筛选任务
3. 任务列表

### 筛选字段

- 搜索任务名称
- 任务类型
- 文章类型

### 筛选规则

- 默认按 `savedAt` 倒序
- 文章类型筛选仅在 `任务类型 = 文章草稿` 时启用

### 列表字段

- 任务名称
- 任务类型
- 文章类型
- 保存时间
- 操作

### 操作按钮行为

- `查看`
  - toast：`查看任务详情`
- `继续编辑`
  - toast：`进入编辑流程`
- `删除`
  - toast：`已删除该任务`

### 空状态

当筛选结果为空时，展示空状态提示，不做跳转。

## 4.6 内容生成记录

### 页面目标

管理正式保存的内容资产，支持查看、导出、发布准备、删除。

### 模块结构

1. 页面标题区
2. 筛选内容
3. 内容列表
4. 内容详情 Modal
5. 发布准备 Modal
6. 删除确认 Modal

### 筛选字段

- 搜索内容
- 文章类型
- 时间范围

### 列表字段

- 文章标题
- 文章类型
- SEO关键词
- 保存时间
- 操作

### 列表操作按钮行为

- `查看`
  - 打开内容详情 Modal
- `导出`
  - toast：`已模拟导出内容。`
- `发布准备`
  - 打开发布准备 Modal
  - 初始化默认值：
    - 发布格式：`Markdown`
    - 发布路径：`/blog/seo-articles`
    - 发布方式：`复制发布内容`
- `删除`
  - 打开删除确认 Modal

### 内容详情 Modal

#### 展示字段

- 文章标题
- 文章类型
- SEO关键词
- Meta Description
- 文章摘要
- 正文预览
- 保存时间

#### 按钮行为

- `关闭`
  - 关闭 Modal

### 发布准备 Modal

#### 当前字段

- 文章标题（只读）
- 发布格式
- 发布方式
- 发布路径

#### 按钮行为

- `取消`
  - 关闭 Modal
- `复制发布内容`
  - 关闭 Modal
  - toast：`已复制发布内容。`
- `加入待发布列表`
  - 关闭 Modal
  - toast：`已加入待发布列表，可在官网对接 / 导出设置中继续处理。`
- `去官网对接设置`
  - 跳转到 `#export-settings`

### 删除确认 Modal

- `取消`
  - 关闭 Modal
- `确认删除`
  - 从本地 `records` state 中移除
  - toast：`已删除内容记录`

## 4.7 官网对接 / 导出设置

### 页面目标

承接正式内容的发布准备流程，管理导出方式、模拟官网 API 配置和待发布内容。

### 模块结构

1. 页面标题区
2. 发布方式设置
3. 官网 API 配置
4. 模拟连接测试
5. 待发布内容列表

### 模块 1：发布方式设置

#### 当前字段

- 默认发布方式
- 默认导出格式
- 默认保存状态
- 默认发布路径

#### 按钮 / 交互

- 发布方式 radio card 选择
  - 更新 `defaultPublishMethod`

### 模块 2：官网 API 配置

#### 当前字段

- 官网 API 地址
- 接口访问密钥
- 文章发布路径
- 请求方式
- 内容格式
- 是否启用模拟 API 对接

#### 按钮行为

- `保存配置`
  - toast：`配置已保存，当前为 Demo 模式，不会请求真实接口。`

### 模块 3：模拟连接测试

#### 展示信息

- 当前连接状态
- 当前发布路径
- 当前默认格式
- 当前发布方式

#### 按钮行为

- `测试连接`
  - 如果 `apiUrl`、`apiPublishPath` 有值且启用了模拟 API，则连接成功
  - 否则为配置缺失

#### 状态规则

- `未测试`
- `模拟连接成功`
- `配置缺失`

### 模块 4：待发布内容列表

#### 展示字段

- 内容标题
- 文章类型
- 发布格式
- 发布路径
- 加入时间
- 操作

#### 操作按钮行为

- `复制内容`
  - toast：`已复制发布内容。`
- `模拟发布`
  - toast：`已完成模拟发布，Demo 模式下不会真正发布到官网。`
- `移除`
  - 从本地 `pendingItems` state 中删除
  - toast：`已从待发布列表移除。`

### 当前职责说明文案

页面中已明确说明：

- 内容生成记录负责正式内容资产管理
- 官网对接 / 导出设置负责全局发布配置、模拟连接和待发布内容管理

## 5. 核心用户流程

## 5.1 主流程：从知识沉淀到发布准备

1. 用户进入 `数据源管理`
2. 录入官网网页、文件资料、行业文章
3. 查看 mock 解析结果并保存为数据源
4. 进入 `AI文章生成`
5. 选择知识来源，配置 Brief、文章规则和 SEO 策略
6. 点击 `生成文章`
7. 在右侧预览中调整 SEO 信息
8. 点击 `正式保存文章`
9. 进入 `内容生成记录`
10. 查看正式内容
11. 点击 `发布准备`
12. 点击 `加入待发布列表`
13. 进入 `官网对接 / 导出设置`
14. 对待发布内容执行 `复制内容` / `模拟发布` / `移除`

## 5.2 草稿与模板流程

1. 在 `AI文章生成` 中点击 `保存为草稿`
2. 草稿预期进入 `任务中心`
3. 在 `AI文章生成` 中点击 `保存任务模板`
4. 模板预期进入 `任务中心`

说明：当前为前端 mock 逻辑，页面之间的数据未做真实联动存储，任务中心内容来自固定 mock 数据。

## 5.3 正式内容改写流程

1. 在 `内容生成记录` 中已有正式内容
2. 进入 `智能改写中心`
3. 搜索正式文章或手动粘贴内容
4. 选择 `内容优化` 或 `内容再利用`
5. 点击 `开始优化` 或 `生成再利用内容`
6. 在右侧预览结果
7. 点击 `保存草稿` 或 `正式保存`

## 6. 主要按钮行为总表

以下只记录当前前端已经实现的主要按钮行为。

### 全局导航

- 左侧导航菜单
  - 通过 hash 路由切换页面

### Dashboard

- `AI文章生成` -> 跳转 `#article-generator`
- `添加数据源` -> 跳转 `#data-sources`
- 最近任务 `查看` -> 跳转 `#article-generator`
- 最近任务 `继续` -> 跳转 `#article-generator`
- 最近任务 `改写` -> 跳转 `#rewrite-center`

### 数据源管理

- `测试抓取内容` -> 显示网页解析结果
- `保存为数据源` -> 成功 toast
- `解析文件` -> 显示文件解析结果
- `保存到知识库` -> 成功 toast
- `解析文章` -> 显示文章解析结果
- `保存为行业参考资料` -> 成功 toast

### AI文章生成

- `生成文章` -> 生成 mock 结果
- `保存任务模板` -> 打开模板保存 Modal
- `确认保存` -> 模板保存 toast
- `保存为草稿` -> 草稿保存 toast
- `正式保存文章` -> 正式保存 toast
- `进入智能改写` -> 跳转 `#rewrite-center`
- `复制全文` -> 复制全文并提示

### 智能改写中心

- `开始优化` -> 生成优化结果
- `生成再利用内容` -> 生成再利用结果
- `保存草稿` -> 草稿保存 toast
- `正式保存` -> 正式保存 toast
- `复制内容` -> 复制结果并提示
- `取消选择` -> 取消已选文章

### 任务中心

- `清除筛选` -> 重置筛选条件
- `查看` -> toast
- `继续编辑` -> toast
- `删除` -> toast

### 内容生成记录

- `清除筛选` -> 重置筛选条件
- `查看` -> 打开详情 Modal
- `导出` -> 导出 toast
- `发布准备` -> 打开发布准备 Modal
- `复制发布内容` -> toast
- `加入待发布列表` -> toast
- `去官网对接设置` -> 跳转 `#export-settings`
- `删除` -> 打开删除确认 Modal
- `确认删除` -> 从本地 state 删除

### 官网对接 / 导出设置

- `保存配置` -> 配置保存 toast
- `测试连接` -> 切换连接状态
- `复制内容` -> toast
- `模拟发布` -> toast
- `移除` -> 从本地 state 删除

## 7. mock 数据结构说明

mock 数据集中定义于 `src/data/mockData.ts`。

## 7.1 路由与导航

### `RouteId`

```ts
type RouteId =
  | 'dashboard'
  | 'data-sources'
  | 'article-generator'
  | 'rewrite-center'
  | 'task-center'
  | 'records'
  | 'export-settings'
```

### `NavigationItem`

```ts
type NavigationItem = {
  id: RouteId
  label: string
  helper: string
}
```

## 7.2 Dashboard 相关

### `StatCardItem`

```ts
type StatCardItem = {
  title: string
  value: string
  description: string
  icon: 'sources' | 'articles' | 'tasks' | 'optimize'
  tone: 'purple' | 'pink' | 'green' | 'yellow'
}
```

### `TaskItem`

```ts
type TaskItem = {
  id: string
  name: string
  articleType: string
  status: string
  statusTone: BadgeTone
  updatedAt: string
}
```

### `QuickAction`

```ts
type QuickAction = {
  title: string
  description: string
  route: RouteId
}
```

## 7.3 AI文章生成 / 智能改写

### `KnowledgeSourceOption`

```ts
type KnowledgeSourceOption = {
  label: string
  description: string
}
```

### `Option`

```ts
type Option = {
  label: string
  value: string
}
```

### `ArticlePreviewData`

```ts
type ArticlePreviewData = {
  seoScore: number
  seoState: string
  seoSummary: string
  titleTag: string
  metaDescription: string
  wordCount: string
  sections: Array<{
    heading: string
    paragraphs: string[]
  }>
  cta: string
}
```

### `RewriteResult`

```ts
type RewriteResult = {
  title: string
  summary: string
  body: string[]
  keywordTips: string[]
  channelAdvice: string[]
}
```

### `FormalArticleRecord`

```ts
type FormalArticleRecord = {
  id: string
  title: string
  articleType: string
  keywords: string
  status: string
}
```

## 7.4 数据源管理

### `ParsedResultItem`

```ts
type ParsedResultItem = {
  label: string
  value: string | string[]
}
```

### `DataSourceRecord`

```ts
type DataSourceRecord = {
  id: string
  name: string
  type: '官网' | '文件' | '文章'
  keywords: string
  status: string
  statusTone: BadgeTone
  updatedAt: string
}
```

### 数据源分类映射

当前存在三类归类映射：

- `websiteKnowledgeCategoryMap`
- `fileKnowledgeCategoryMap`
- `articleKnowledgeCategoryMap`

用于把不同资料自动归类到以下知识来源大类：

- 品牌与企业资料
- 产品与服务资料
- 行业与趋势资料
- 竞品与市场资料
- 案例与用户问题资料

## 7.5 任务中心

### `TaskCenterRecord`

```ts
type TaskCenterRecord = {
  id: string
  name: string
  taskType: '文章草稿' | '模板草稿'
  articleType: string | null
  savedAt: string
}
```

## 7.6 内容生成记录

### `ContentRecord`

```ts
type ContentRecord = {
  id: string
  title: string
  articleType: string
  keywords: string[]
  savedAt: string
  metaDescription: string
  summary: string
  previewBody: string[]
}
```

## 7.7 官网对接 / 导出设置

### `PendingPublishRecord`

```ts
type PendingPublishRecord = {
  id: string
  title: string
  articleType: string
  publishFormat: 'Markdown' | 'HTML' | '纯文本'
  publishPath: string
  queuedAt: string
}
```

### 发布相关类型

```ts
type WebsitePublishMethod =
  | '手动复制发布'
  | '导出 Markdown'
  | '导出 HTML'
  | '模拟官网 API 对接'

type WebsiteDefaultSaveState = '保存为官网草稿' | '加入待发布列表'

type WebsiteRequestMethod = 'POST' | 'PUT'

type WebsiteContentFormat = 'JSON' | 'Markdown' | 'HTML'
```

## 8. 当前 V1 的真实限制

当前 V1 仍然是演示型前端，不具备真实生产能力。

### 8.1 未接入后端

- 所有列表均来自本地 mock 数据
- 跨页面数据不会真实落库
- 页面之间不存在真正的状态同步
- 刷新页面后 state 级别改动会丢失

### 8.2 未接入 AI

- 文章生成结果使用固定 `generatedArticlePreview`
- 改写结果使用固定 `optimizedRewriteResult` / `repurposedRewriteResult`
- 数据源解析结果使用固定 mock 函数返回
- 推荐关键词和 SEO 评分不是实时 AI 计算结果

### 8.3 未接入真实发布

- 官网 API 配置不发送请求
- 模拟连接仅做前端条件判断
- 导出不生成真实文件
- 待发布内容不写入真实 CMS

### 8.4 未接入真实鉴权

- 账号切换仅为 Dashboard 侧边栏本地 state
- 不存在用户体系、权限控制、token 校验

## 9. 后续接入真实后端的位置

本节用于指导下一阶段后端接入。

## 9.1 路由与页面层

建议保留当前页面结构，在页面内部逐步把本地 `useState` 和 `mockData` 替换为 API 请求和异步数据流。

## 9.2 数据源管理

### 需要接入的真实能力

- 新建数据源 API
- 文件上传 API
- 网页抓取任务创建 API
- 文章导入 API
- 数据源列表查询 API
- 删除 / 重新解析 API

### 推荐替换点

- `saveToast(...)` -> 成功回调
- `setWebsiteParsed(true)` / `setFileParsed(true)` / `setArticleParsed(true)` -> 调用真实解析任务
- `configuredDataSources` -> 后端分页列表
- `uploadedFileNames` -> 上传结果列表

## 9.3 AI文章生成

### 需要接入的真实能力

- 创建文章生成任务 API
- 获取知识来源 API
- 获取文件搜索结果 API
- 保存草稿 API
- 保存模板 API
- 正式保存文章 API
- 获取 SEO 建议 API

### 推荐替换点

- `knowledgeSourceOptions` -> 后端知识来源分类配置
- `selectedFiles` / 文件搜索 -> 后端搜索接口
- `handleGenerate()` -> 调用 AI 生成接口
- `generatedArticlePreview` -> 真实模型返回内容
- `handleSaveDraft()` -> 草稿保存接口
- `handleSaveTemplate()` -> 模板保存接口
- `handleFormalSave()` -> 正式内容保存接口

## 9.4 智能改写中心

### 需要接入的真实能力

- 正式文章搜索 API
- AI 改写 / 优化 API
- AI 多渠道再利用 API
- 保存改写草稿 API
- 正式保存改写结果 API

### 推荐替换点

- `formalArticleRecords` -> 正式文章查询接口
- `filteredOptimizeArticles` / `filteredRepurposeArticles` -> 服务端搜索
- `handleOptimize()` -> 调用优化模型
- `handleRepurpose()` -> 调用再利用模型
- `optimizedRewriteResult` / `repurposedRewriteResult` -> 模型返回结果

## 9.5 任务中心

### 需要接入的真实能力

- 草稿列表查询 API
- 模板列表查询 API
- 草稿删除 API
- 继续编辑加载 API

### 推荐替换点

- `taskCenterRecords` -> 后端任务 / 模板列表
- `showToast('进入编辑流程')` -> 跳转到带任务 ID 的编辑入口

## 9.6 内容生成记录

### 需要接入的真实能力

- 正式内容列表 API
- 正式内容详情 API
- 删除 API
- 导出任务 API
- 发布准备写入 API

### 推荐替换点

- `contentRecords` -> 后端正式内容列表
- `confirmDelete()` -> 删除接口
- `showToast('已模拟导出内容。')` -> 导出接口
- 发布准备 Modal -> 写入待发布队列接口

## 9.7 官网对接 / 导出设置

### 需要接入的真实能力

- 导出配置读取 / 保存 API
- 官网 API 配置加密保存
- 模拟 / 真实连接测试 API
- 待发布列表查询 API
- 发布任务创建 API
- 发布状态回写 API

### 推荐替换点

- `pendingPublishRecords` -> 后端待发布列表
- `handleSaveConfig()` -> 保存配置接口
- `handleTestConnection()` -> 连接测试接口
- `handleMockPublish()` -> 真实发布任务接口或测试接口
- `handleRemovePending()` -> 队列删除接口

## 10. 后续接入真实 AI 能力的位置

## 10.1 数据源解析能力

当前页面已有解析入口，后续可接入：

- 网页正文抽取
- 页面结构识别
- 文档解析
- OCR
- 摘要提取
- 知识分类
- 关键词抽取
- 选题建议

### 建议输出结构

- 原文清洗结果
- 结构化知识片段
- 关键词
- 摘要
- 可复用主题
- 来源追踪信息

## 10.2 文章生成能力

建议生成接口返回：

- SEO 分数
- SEO 解释
- 标题
- Meta Description
- 分节内容
- CTA
- 关键词覆盖情况
- 模型版本 / 生成时间

## 10.3 改写与再利用能力

建议改写接口返回：

- 改写标题
- 摘要
- 正文分段
- 关键词优化建议
- 渠道适配建议
- 风格控制结果

## 10.4 推荐与评分能力

后续可单独接入：

- 关键词推荐
- SEO 评分
- 结构完整性评分
- CTA 质量建议
- 可发布性检查

## 11. 建议的后端实体模型

基于当前前端结构，后续后端至少需要以下核心实体：

- 用户 `User`
- 工作区 `Workspace`
- 数据源 `DataSource`
- 数据源解析任务 `DataSourceParseJob`
- 文章生成任务 `GenerationTask`
- 任务模板 `TaskTemplate`
- 草稿内容 `DraftContent`
- 正式内容 `PublishedContent`
- 改写任务 `RewriteTask`
- 发布配置 `PublishConfig`
- 待发布队列项 `PublishQueueItem`
- 发布任务 / 发布记录 `PublishJob`

## 12. 当前已知前后端差距

- `AI文章生成` 和 `智能改写中心` 的正式保存 toast 仍然引用旧名称 `SEO文章生成记录`
- `数据源管理` 列表中的 `查看摘要 / 重新解析 / 删除` 尚未有实际事件逻辑
- `任务中心` 当前仍是静态 mock 列表，不与草稿保存动作实时联动
- `内容生成记录 -> 官网对接` 的待发布数据尚未形成真实共享状态
- 账号切换功能仅作用于 Dashboard 左侧卡片，不影响应用级权限或数据范围

## 13. V1 交付结论

当前前端 V1 已完成以下目标：

- 建立完整的内容生产闭环页面结构
- 覆盖知识沉淀、文章生成、改写复用、正式资产管理、发布准备配置
- 统一了视觉系统和交互语言
- 使用 mock 数据完成产品逻辑演示

当前前端 V1 尚未完成：

- 真正的跨页面数据流
- 真正的后端持久化
- 真正的 AI 生成 / 解析 / 改写
- 真正的官网发布能力

这意味着当前版本适合：

- 求职作品集演示
- 产品方案走查
- 交互评审
- 后端与 AI 接口设计对齐

不适合：

- 真实生产环境上线
- 真实内容生成和发布
- 多用户协作场景
