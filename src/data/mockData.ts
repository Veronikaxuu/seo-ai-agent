export type RouteId =
  | 'dashboard'
  | 'data-sources'
  | 'article-generator'
  | 'rewrite-center'
  | 'task-center'
  | 'records'
  | 'export-settings'

export type BadgeTone = 'green' | 'purple' | 'yellow' | 'gray' | 'pink'

export type NavigationItem = {
  id: RouteId
  label: string
  helper: string
}

export type StatCardItem = {
  title: string
  value: string
  description: string
  icon: 'sources' | 'articles' | 'tasks' | 'optimize'
  tone: 'purple' | 'pink' | 'green' | 'yellow'
}

export type TaskItem = {
  id: string
  name: string
  articleType: string
  status: string
  statusTone: BadgeTone
  updatedAt: string
}

export type QuickAction = {
  title: string
  description: string
  route: RouteId
}

export type KnowledgeSourceOption = {
  label: string
  description: string
}

export type Option = {
  label: string
  value: string
}

export type ArticlePreviewData = {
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

export type RewriteResult = {
  title: string
  summary: string
  body: string[]
  keywordTips: string[]
  channelAdvice: string[]
}

export type ParsedResultItem = {
  label: string
  value: string | string[]
}

export type DataSourceRecord = {
  id: string
  name: string
  type: '官网' | '文件' | '文章'
  keywords: string
  status: string
  statusTone: BadgeTone
  updatedAt: string
}

export type PlaceholderMockSection = {
  title: string
  tone: BadgeTone
  items: Array<{
    title: string
    meta: string
    status: string
    statusTone: BadgeTone
  }>
}

export type FormalArticleRecord = {
  id: string
  title: string
  articleType: string
  keywords: string
  status: string
}

export type TaskCenterRecord = {
  id: string
  name: string
  taskType: '文章草稿' | '模板草稿'
  articleType: string | null
  savedAt: string
}

export type ContentRecord = {
  id: string
  title: string
  articleType: string
  keywords: string[]
  savedAt: string
  metaDescription: string
  summary: string
  previewBody: string[]
}

export type WebsitePublishMethod = '手动复制发布' | '导出 Markdown' | '导出 HTML' | '模拟官网 API 对接'

export type WebsiteDefaultSaveState = '保存为官网草稿' | '加入待发布列表'

export type WebsiteRequestMethod = 'POST' | 'PUT'

export type WebsiteContentFormat = 'JSON' | 'Markdown' | 'HTML'

export type PendingPublishRecord = {
  id: string
  title: string
  articleType: string
  publishFormat: 'Markdown' | 'HTML' | '纯文本'
  publishPath: string
  queuedAt: string
}

export const navigationItems: NavigationItem[] = [
  { id: 'dashboard', label: 'Dashboard 首页', helper: '总览' },
  { id: 'data-sources', label: '数据源管理', helper: 'Knowledge Hub' },
  { id: 'article-generator', label: 'AI文章生成', helper: 'Generator' },
  { id: 'rewrite-center', label: '智能改写中心', helper: 'Rewrite Lab' },
  { id: 'task-center', label: '任务中心', helper: 'Queue' },
  { id: 'records', label: '内容生成记录', helper: 'History' },
  { id: 'export-settings', label: '官网对接 / 导出设置', helper: 'Export' },
]

export const dashboardStats: StatCardItem[] = [
  {
    title: '已配置数据源',
    value: '12',
    description: '官网资料、PDF、行业文章与知识库内容已完成归档。',
    icon: 'sources',
    tone: 'purple',
  },
  {
    title: '已生成文章',
    value: '86',
    description: '覆盖产品介绍、问题解答、对比测评与行业资讯。',
    icon: 'articles',
    tone: 'pink',
  },
  {
    title: '本月生成任务',
    value: '24',
    description: '内容团队正在持续补齐官网 SEO 主题内容池。',
    icon: 'tasks',
    tone: 'green',
  },
  {
    title: '待优化文章',
    value: '7',
    description: '建议优先进入智能改写中心优化结构与关键词覆盖。',
    icon: 'optimize',
    tone: 'yellow',
  },
]

export const flowSteps = [
  '数据源沉淀',
  '内容 Brief',
  'SEO 策略',
  'AI 生成',
  '智能改写',
  '导出发布',
] as const

export const recentTasks: TaskItem[] = [
  {
    id: 'task-001',
    name: '玻尿酸保湿精华液产品介绍',
    articleType: '产品介绍',
    status: '已完成',
    statusTone: 'green',
    updatedAt: '今天 15:10',
  },
  {
    id: 'task-002',
    name: '中小企业如何提升官网SEO',
    articleType: '解决方案',
    status: '运行中',
    statusTone: 'purple',
    updatedAt: '今天 14:36',
  },
  {
    id: 'task-003',
    name: '2026年美妆行业内容趋势',
    articleType: '行业资讯',
    status: '待优化',
    statusTone: 'yellow',
    updatedAt: '今天 11:42',
  },
  {
    id: 'task-004',
    name: '敏感肌如何选择补水产品',
    articleType: '问题解答',
    status: '草稿',
    statusTone: 'gray',
    updatedAt: '昨天 18:20',
  },
  {
    id: 'task-005',
    name: 'AI内容运营工具对比',
    articleType: '对比测评',
    status: '已完成',
    statusTone: 'green',
    updatedAt: '昨天 10:18',
  },
]

export const quickActions: QuickAction[] = [
  {
    title: '添加数据源',
    description: '导入官网资料、产品 PDF 与行业文章，作为知识来源。',
    route: 'data-sources',
  },
  {
    title: 'AI文章生成',
    description: '创建文章任务并基于知识库生成适合官网 SEO 的内容。',
    route: 'article-generator',
  },
  {
    title: '进入智能改写中心',
    description: '优化现有文章结构与关键词覆盖，并做多渠道再利用。',
    route: 'rewrite-center',
  },
]

export const knowledgeSourceOptions: KnowledgeSourceOption[] = [
  {
    label: '品牌与企业资料',
    description: '用于提供企业背景、品牌定位、企业动态和可信背书。',
  },
  {
    label: '产品与服务资料',
    description: '用于提供产品功能、卖点、适用人群和服务细节。',
  },
  {
    label: '行业与趋势资料',
    description: '用于补充行业背景、趋势观点和内容选题。',
  },
  {
    label: '竞品与市场资料',
    description: '用于支持竞品对比、市场差异化和定位分析。',
  },
  {
    label: '案例与用户问题资料',
    description: '用于补充真实场景、FAQ、用户痛点和解决方案表达。',
  },
]

export const fileSearchResults = [
  '玻尿酸保湿精华液产品介绍.pdf',
  '公司年度报告2026.docx',
  '敏感肌补水行业文章.md',
  '企业官网首页抓取内容',
] as const

export const objectTypeOptions: Option[] = [
  { label: '产品', value: '产品' },
  { label: '服务', value: '服务' },
  { label: '解决方案', value: '解决方案' },
  { label: '行业话题', value: '行业话题' },
  { label: '案例', value: '案例' },
]

export const purposeOptions: Option[] = [
  { label: 'SEO获客', value: 'SEO获客' },
  { label: '产品转化', value: '产品转化' },
  { label: '用户教育', value: '用户教育' },
  { label: '品牌背书', value: '品牌背书' },
]

export const channelOptions: Option[] = [
  { label: '企业官网', value: '企业官网' },
  { label: '公众号', value: '公众号' },
  { label: '知乎', value: '知乎' },
  { label: '小红书', value: '小红书' },
]

export const articleTypeOptions: Option[] = [
  { label: '产品介绍', value: '产品介绍' },
  { label: '对比测评', value: '对比测评' },
  { label: '解决方案', value: '解决方案' },
  { label: '问题解答', value: '问题解答' },
  { label: '行业资讯', value: '行业资讯' },
  { label: '合集清单', value: '合集清单' },
  { label: '教程指南', value: '教程指南' },
  { label: '案例分析', value: '案例分析' },
  { label: '技术文档', value: '技术文档' },
]

export const articleLengthOptions: Option[] = [
  { label: '短篇 500-800字', value: '短篇 500-800字' },
  { label: '中篇 1000-1500字', value: '中篇 1000-1500字' },
  { label: '长篇 2000字以上', value: '长篇 2000字以上' },
]

export const titleModeOptions: Option[] = [
  { label: '自动生成', value: '自动生成' },
  { label: '手动输入', value: '手动输入' },
]

export const articleStyleOptions: Option[] = [
  { label: '专业可信', value: '专业可信' },
  { label: '营销转化', value: '营销转化' },
  { label: '科普易懂', value: '科普易懂' },
  { label: '技术严谨', value: '技术严谨' },
]

export const keywordRecommendationTags = [
  '玻尿酸保湿精华液',
  '敏感肌补水精华',
  '保湿精华液推荐',
  '玻尿酸精华功效',
  '精华液使用方法',
  '秋冬补水护肤方案',
] as const

export const defaultArticlePreview: ArticlePreviewData = {
  seoScore: 87,
  seoState: 'Ready to rank / SEO表现良好',
  seoSummary: '当前文章标题、关键词和结构较完整，适合进入优化阶段。',
  titleTag: '玻尿酸保湿精华液产品介绍：适合敏感肌的补水修护选择',
  metaDescription:
    '基于企业知识库生成的产品介绍文章，覆盖玻尿酸保湿精华液功效、适用人群、使用方法与购买建议，适合官网 SEO 发布。',
  wordCount: '1420',
  sections: [
    {
      heading: '玻尿酸保湿精华液为什么值得写成官网 SEO 文章',
      paragraphs: [
        '对于内容运营团队而言，产品介绍类文章既承担搜索流量获取任务，也承担官网转化承接任务。围绕玻尿酸保湿精华液这类高需求品类，通过企业自有资料与行业知识沉淀，可以快速形成兼顾专业度与可读性的内容资产。',
        '相比单纯堆砌产品参数，更有效的写法是从功效、人群、使用场景和差异化卖点展开，既满足用户检索意图，也为官网后续的 CTA 转化留出空间。',
      ],
    },
    {
      heading: '适用人群、核心卖点与使用建议',
      paragraphs: [
        '这款玻尿酸保湿精华液适合关注补水、维稳和轻修护需求的人群，尤其适用于秋冬换季、长期处于空调环境或屏障脆弱的用户。内容上可以优先强调高保湿、清爽吸收和温和不刺激三类卖点。',
        '在正文结构上，建议补充产品成分亮点、日常护肤搭配建议和常见疑问解答，让文章既能满足搜索需求，又能承接咨询与转化。',
      ],
    },
    {
      heading: '如何让产品介绍更符合 SEO 与 AI 搜索优化要求',
      paragraphs: [
        '可以在标题、摘要和 H2 中自然覆盖主关键词与长尾词，同时确保正文段落具备清晰问题导向。对于 AI 搜索场景，建议增加“适合谁”“怎么用”“和其他产品区别是什么”等自然语言问答表达。',
        '如果后续需要多渠道复用，还可以进一步改写为 FAQ、测评摘要或公众号图文版本，提升单篇内容的使用效率。',
      ],
    },
  ],
  cta: '如果你正在为官网内容增长寻找更高效的方法，可以继续进入智能改写中心，对标题、摘要和正文结构做进一步优化与多渠道复用。',
}

export const generatedArticlePreview: ArticlePreviewData = {
  seoScore: 91,
  seoState: 'Ready to publish / 已达到发布建议线',
  seoSummary: 'AI 已根据知识来源、SEO 关键词与结构规则生成完整初稿，可直接进入改写或导出流程。',
  titleTag: '玻尿酸保湿精华液产品介绍：适合官网 SEO 的专业内容写法',
  metaDescription:
    '自动生成的官网 SEO 产品文章示例，覆盖玻尿酸保湿精华液的核心卖点、适用人群、使用建议与搜索优化写法，支持后续改写和导出发布。',
  wordCount: '1688',
  sections: [
    {
      heading: '为什么企业官网需要一篇真正可检索、可转化的产品介绍文章',
      paragraphs: [
        '很多企业在官网上已经有产品详情页，却缺少围绕用户检索意图展开的内容文章。对于玻尿酸保湿精华液这类搜索需求高、用户教育成本低的品类，一篇结构清晰的 SEO 文章，往往比单一详情页更容易获得自然流量。',
        '通过整合官网资料、产品 PDF 与行业文章信息，内容运营团队可以更快生成兼顾品牌表达、产品卖点和搜索规则的文章，为官网积累持续可复用的内容资产。',
      ],
    },
    {
      heading: '玻尿酸保湿精华液的核心卖点应该如何表达',
      paragraphs: [
        '建议围绕高保湿、轻肤感、温和修护和日常适用四个方向展开。写作时要避免单纯列参数，而是将成分优势、肤感体验和实际使用场景结合起来，用更接近用户真实问题的方式来解释产品价值。',
        '例如，针对“敏感肌适合什么样的补水精华”“秋冬皮肤起皮用什么精华更合适”等高频问题，可以在 H2 小标题中直接回应，既增强 SEO 覆盖，也更符合 AI 搜索对问答语义的理解。',
      ],
    },
    {
      heading: '如何把一篇产品介绍文章写成长期可复用的内容资产',
      paragraphs: [
        '除了正文中的产品介绍模块，还可以预留 FAQ、小结和行动召唤等结构，方便后续在智能改写中心快速拆解成公众号推文、FAQ 页面或导购摘要。这样一篇文章就不只是单次产出，而是企业知识库中的可复用节点。',
        '对于内容运营人员而言，真正高效的流程不是单篇写作，而是让一条内容生产链路从知识沉淀、文章生成到改写复用形成闭环。',
      ],
    },
  ],
  cta: '下一步建议进入智能改写中心，进一步优化标题转化感、补充长尾关键词，并导出适配官网或公众号的最终版本。',
}

export const historyArticles = [
  '玻尿酸保湿精华液产品介绍',
  '中小企业如何提升官网SEO',
  'AI内容运营工具对比',
  '修护面霜成分解析',
] as const

export const optimizeGoalOptions = [
  '提升专业度',
  '提升转化感',
  '增强 SEO 关键词覆盖',
  '优化标题和摘要',
  '缩短冗余表达',
  '增强结构清晰度',
] as const

export const rewriteStrengthOptions: Option[] = [
  { label: '轻度', value: '轻度' },
  { label: '中度', value: '中度' },
  { label: '大幅', value: '大幅' },
]

export const wordAdjustOptions: Option[] = [
  { label: '保持', value: '保持' },
  { label: '扩写', value: '扩写' },
  { label: '缩写', value: '缩写' },
]

export const repurposeChannelOptions: Option[] = [
  { label: '公众号', value: '公众号' },
  { label: '小红书', value: '小红书' },
  { label: '知乎', value: '知乎' },
  { label: 'LinkedIn', value: 'LinkedIn' },
  { label: '邮件 Newsletter', value: '邮件 Newsletter' },
]

export const repurposeOutputOptions: Option[] = [
  { label: '长文', value: '长文' },
  { label: '短文', value: '短文' },
  { label: '标题清单', value: '标题清单' },
  { label: '摘要卡片', value: '摘要卡片' },
  { label: '宣传文案', value: '宣传文案' },
  { label: 'FAQ 问答', value: 'FAQ 问答' },
]

export const repurposeToneOptions: Option[] = [
  { label: '专业', value: '专业' },
  { label: '亲和', value: '亲和' },
  { label: '种草', value: '种草' },
  { label: '干货', value: '干货' },
  { label: '销售转化', value: '销售转化' },
]

export const optimizedRewriteResult: RewriteResult = {
  title: '玻尿酸保湿精华液产品介绍：如何兼顾补水、修护与官网转化',
  summary: '已强化标题专业度、关键词覆盖和段落层级，适合进入官网发布或继续做摘要优化。',
  body: [
    '优化后正文将产品卖点与用户问题做了更直接的连接，减少了泛泛描述，增强了专业可信度和搜索友好性。',
    '在内容结构上，新增了“适用人群”“核心卖点”“常见问题”和“使用建议”四类模块，有利于提高内容的阅读完成度和 AI 搜索可理解性。',
    '对于 SEO 角度，文章已补充长尾关键词和语义相近表达，避免单一主词重复堆叠带来的阅读割裂感。',
  ],
  keywordTips: ['主关键词密度更均衡', '已补充长尾词 4 个', 'H2 层级与摘要更贴近搜索问题'],
  channelAdvice: ['适合官网产品栏目发布', '也可拆分为 FAQ 页面', '推荐保留 CTA 并接入咨询入口'],
}

export const repurposedRewriteResult: RewriteResult = {
  title: '为什么你的官网需要一篇真正能带来自然流量的产品介绍文章',
  summary: '已基于原始 SEO 文章，生成更适合公众号/知乎传播的再利用版本，强调观点表达与内容可读性。',
  body: [
    '很多企业官网并不缺产品页面，但缺少能够被搜索、被理解、被转化的内容文章。真正有效的内容，不只是介绍产品参数，而是先回答用户为什么会搜索、在担心什么、希望获得什么信息。',
    '以玻尿酸保湿精华液为例，用户更关心的是它是否适合自己、功效是否稳定、和同类产品相比有什么差异。这类问题天然适合作为 SEO 与内容营销的切入点。',
    '将已有文章进一步改写成适合公众号或知乎的版本，可以帮助企业用同一份知识资产覆盖更多触点，提高内容复用效率。',
  ],
  keywordTips: ['已保留核心 SEO 词', '正文减少参数化表达', '更适合社媒与知识平台传播'],
  channelAdvice: ['公众号适合加入开头故事化场景', '知乎适合补充对比观点', 'Newsletter 建议再压缩为 3 段摘要'],
}

export const formalArticleRecords: FormalArticleRecord[] = [
  {
    id: 'formal-001',
    title: '玻尿酸保湿精华液产品介绍',
    articleType: '产品介绍',
    keywords: '玻尿酸、保湿、敏感肌',
    status: '已正式保存',
  },
  {
    id: 'formal-002',
    title: '2026年美妆行业内容趋势',
    articleType: '行业资讯',
    keywords: '美妆趋势、内容营销、SEO',
    status: '已正式保存',
  },
  {
    id: 'formal-003',
    title: 'AI内容运营工具对比',
    articleType: '对比测评',
    keywords: 'AI工具、内容运营、效率',
    status: '已正式保存',
  },
  {
    id: 'formal-004',
    title: '敏感肌补水产品选择指南',
    articleType: '问题解答',
    keywords: '敏感肌、补水、护肤',
    status: '已正式保存',
  },
]

export const taskTypeOptions: Option[] = [
  { label: '全部任务类型', value: '全部任务类型' },
  { label: '文章草稿', value: '文章草稿' },
  { label: '模板草稿', value: '模板草稿' },
]

export const taskCenterRecords: TaskCenterRecord[] = [
  {
    id: 'task-center-001',
    name: '玻尿酸保湿精华液产品介绍',
    taskType: '文章草稿',
    articleType: '产品介绍',
    savedAt: '2026-05-29 16:30',
  },
  {
    id: 'task-center-002',
    name: '敏感肌补水产品选择指南',
    taskType: '文章草稿',
    articleType: '问题解答',
    savedAt: '2026-05-29 15:20',
  },
  {
    id: 'task-center-003',
    name: '2026年美妆行业内容趋势',
    taskType: '文章草稿',
    articleType: '行业资讯',
    savedAt: '2026-05-29 14:10',
  },
  {
    id: 'task-center-004',
    name: 'AI内容运营工具对比',
    taskType: '文章草稿',
    articleType: '对比测评',
    savedAt: '2026-05-28 18:40',
  },
  {
    id: 'task-center-005',
    name: '保湿精华液产品介绍模板',
    taskType: '模板草稿',
    articleType: null,
    savedAt: '2026-05-28 17:20',
  },
  {
    id: 'task-center-006',
    name: '中小企业SEO解决方案模板',
    taskType: '模板草稿',
    articleType: null,
    savedAt: '2026-05-28 16:05',
  },
  {
    id: 'task-center-007',
    name: '官网SEO内容增长模板',
    taskType: '模板草稿',
    articleType: null,
    savedAt: '2026-05-27 19:30',
  },
  {
    id: 'task-center-008',
    name: '防晒霜品牌推荐草稿',
    taskType: '文章草稿',
    articleType: '合集清单',
    savedAt: '2026-05-27 13:45',
  },
]

export const contentRecordTimeRangeOptions: Option[] = [
  { label: '全部时间', value: '全部时间' },
  { label: '今天', value: '今天' },
  { label: '近7天', value: '近7天' },
  { label: '近30天', value: '近30天' },
]

export const websitePublishMethodOptions: Option[] = [
  { label: '手动复制发布', value: '手动复制发布' },
  { label: '导出 Markdown', value: '导出 Markdown' },
  { label: '导出 HTML', value: '导出 HTML' },
  { label: '模拟官网 API 对接', value: '模拟官网 API 对接' },
]

export const websiteExportFormatOptions: Option[] = [
  { label: 'Markdown', value: 'Markdown' },
  { label: 'HTML', value: 'HTML' },
  { label: '纯文本', value: '纯文本' },
]

export const websiteDefaultSaveStateOptions: Option[] = [
  { label: '保存为官网草稿', value: '保存为官网草稿' },
  { label: '加入待发布列表', value: '加入待发布列表' },
]

export const websiteRequestMethodOptions: Option[] = [
  { label: 'POST', value: 'POST' },
  { label: 'PUT', value: 'PUT' },
]

export const websiteContentFormatOptions: Option[] = [
  { label: 'JSON', value: 'JSON' },
  { label: 'Markdown', value: 'Markdown' },
  { label: 'HTML', value: 'HTML' },
]

export const contentRecords: ContentRecord[] = [
  {
    id: 'content-001',
    title: '玻尿酸保湿精华液产品介绍',
    articleType: '产品介绍',
    keywords: ['玻尿酸', '保湿精华', '敏感肌'],
    savedAt: '2026-05-29 17:30',
    metaDescription: '围绕玻尿酸保湿精华液的功效、适用人群和使用场景展开，适合官网 SEO 与转化承接。',
    summary: '正式保存的产品介绍类内容，强调补水修护卖点和敏感肌适用场景。',
    previewBody: [
      '这篇文章围绕产品核心卖点、适用人群和使用建议展开，适合作为企业官网的产品介绍型 SEO 内容。',
      '正文同时补充了 FAQ 和自然语言问答表达，便于后续继续用于 AI 搜索优化和渠道再利用。',
    ],
  },
  {
    id: 'content-002',
    title: '2026年美妆行业内容趋势',
    articleType: '行业资讯',
    keywords: ['美妆趋势', '内容营销', 'SEO'],
    savedAt: '2026-05-29 16:20',
    metaDescription: '总结美妆行业的内容营销趋势、SEO 布局方向和品牌内容建设机会。',
    summary: '行业趋势文章，适合作为品牌内容策略输入和选题参考。',
    previewBody: [
      '文章聚焦 2026 年美妆行业内容趋势，包括渠道变化、用户搜索行为和品牌官网内容结构升级。',
      '适合内容团队用作行业观察、专题策划和 SEO 选题池补充。',
    ],
  },
  {
    id: 'content-003',
    title: 'AI内容运营工具对比',
    articleType: '对比测评',
    keywords: ['AI工具', '内容运营', '效率'],
    savedAt: '2026-05-28 18:40',
    metaDescription: '对比多类 AI 内容运营工具的能力边界、使用门槛和效率收益。',
    summary: '正式保存的对比测评文章，用于支持工具选型和官网内容沉淀。',
    previewBody: [
      '文章通过能力维度、适用场景和团队协作成本，对不同 AI 内容运营工具进行了结构化比较。',
      '后续可继续拆分为 FAQ、渠道摘要卡片或销售资料。',
    ],
  },
  {
    id: 'content-004',
    title: '敏感肌补水产品选择指南',
    articleType: '问题解答',
    keywords: ['敏感肌', '补水', '护肤'],
    savedAt: '2026-05-28 15:10',
    metaDescription: '从用户问题出发，解释敏感肌如何选择补水产品以及常见误区。',
    summary: '面向问题检索场景的问答型内容，适合承接高意图搜索流量。',
    previewBody: [
      '文章采用问题导向结构，从肤质判断、成分选择和使用频率三个角度回应用户疑问。',
      '内容兼顾可读性与专业表达，适合作为 FAQ 与 SEO 长尾词承接内容。',
    ],
  },
  {
    id: 'content-005',
    title: '中小企业官网SEO解决方案',
    articleType: '解决方案',
    keywords: ['官网SEO', '内容增长', '企业官网'],
    savedAt: '2026-05-27 14:30',
    metaDescription: '围绕中小企业官网内容增长诉求，提供可执行的 SEO 解决方案框架。',
    summary: '解决方案类内容，适合官网服务页和咨询转化场景。',
    previewBody: [
      '文章从现状诊断、内容策略、知识库沉淀和发布机制四个部分展开，帮助中小企业建立官网 SEO 增长闭环。',
      '适合进一步拆解为销售物料和客户教育文章。',
    ],
  },
  {
    id: 'content-006',
    title: '秋冬补水护肤产品合集',
    articleType: '合集清单',
    keywords: ['秋冬护肤', '补水产品', '护肤推荐'],
    savedAt: '2026-05-27 11:20',
    metaDescription: '围绕秋冬补水需求整理的产品合集内容，兼顾搜索流量和导购价值。',
    summary: '合集清单型内容，适合专题页和季节性内容运营。',
    previewBody: [
      '文章按肤质和使用场景进行分类推荐，帮助用户更快筛选适合自己的补水产品。',
      '内容中保留了专题导购和 CTA 结构，便于后续发布准备。',
    ],
  },
  {
    id: 'content-007',
    title: '日常精简护肤流程',
    articleType: '教程指南',
    keywords: ['精简护肤', '护肤流程', '日常护肤'],
    savedAt: '2026-05-26 09:40',
    metaDescription: '为忙碌用户设计的精简护肤流程指南，突出步骤清晰和可执行性。',
    summary: '教程指南类内容，适合知识型流量获取和社媒再利用。',
    previewBody: [
      '文章通过清晨和夜间两条主线，说明如何在有限时间内完成高效护肤流程。',
      '结构清晰、步骤明确，适合继续拆分成图文摘要或 FAQ 模块。',
    ],
  },
  {
    id: 'content-008',
    title: '玻尿酸精华液用户案例分析',
    articleType: '案例分析',
    keywords: ['玻尿酸精华', '用户案例', '补水修护'],
    savedAt: '2026-05-26 08:50',
    metaDescription: '基于真实使用场景和问题反馈，对玻尿酸精华液的效果与适用人群进行案例分析。',
    summary: '案例分析类正式内容，适合增强产品可信度和场景化表达。',
    previewBody: [
      '文章整理了典型用户在换季敏感、空调房干燥等场景下的使用反馈与改善路径。',
      '可继续作为销售资料、问答文章和转化内容的基础素材。',
    ],
  },
]

export const pendingPublishRecords: PendingPublishRecord[] = [
  {
    id: 'publish-001',
    title: '玻尿酸保湿精华液产品介绍',
    articleType: '产品介绍',
    publishFormat: 'Markdown',
    publishPath: '/blog/seo-articles',
    queuedAt: '2026-05-29 18:20',
  },
  {
    id: 'publish-002',
    title: '2026年美妆行业内容趋势',
    articleType: '行业资讯',
    publishFormat: 'HTML',
    publishPath: '/blog/industry',
    queuedAt: '2026-05-29 17:10',
  },
  {
    id: 'publish-003',
    title: 'AI内容运营工具对比',
    articleType: '对比测评',
    publishFormat: 'Markdown',
    publishPath: '/blog/tools',
    queuedAt: '2026-05-28 19:40',
  },
]

export const placeholderContent: Record<
  Exclude<RouteId, 'dashboard' | 'article-generator' | 'rewrite-center'>,
  { title: string; description: string }
> = {
  'data-sources': {
    title: '数据源管理',
    description: '用于管理官网资料、文件素材、行业文章和知识库连接关系。',
  },
  'task-center': {
    title: '任务中心',
    description: '管理保存的任务模板和草稿内容，支持后续继续生成、编辑或导出。',
  },
  records: {
    title: '内容生成记录',
    description: '查看和管理正式保存的 SEO 内容资产，支持搜索、筛选、查看、导出和发布准备。',
  },
  'export-settings': {
    title: '官网对接 / 导出设置',
    description: '用于配置导出格式、CMS 对接方式和发布前校验规则。',
  },
}

export const placeholderMockSections: Partial<
  Record<Exclude<RouteId, 'dashboard' | 'article-generator' | 'rewrite-center' | 'data-sources'>, PlaceholderMockSection[]>
> = {
  'task-center': [
    {
      title: '任务模板',
      tone: 'purple',
      items: [
        {
          title: '保湿精华液产品介绍模板',
          meta: '用于复用知识来源、内容 Brief、文章规则与 SEO 策略',
          status: '模板',
          statusTone: 'purple',
        },
        {
          title: '中小企业SEO解决方案模板',
          meta: '用于后续继续生成或调整目标受众与渠道',
          status: '模板',
          statusTone: 'purple',
        },
      ],
    },
    {
      title: '草稿内容',
      tone: 'yellow',
      items: [
        {
          title: '玻尿酸保湿精华液产品介绍草稿',
          meta: '已生成初稿，可继续编辑或进入正式保存流程',
          status: '草稿',
          statusTone: 'gray',
        },
        {
          title: '敏感肌补水行业文章草稿',
          meta: '待继续编辑并补充关键词策略',
          status: '待继续编辑',
          statusTone: 'yellow',
        },
      ],
    },
  ],
  records: [
    {
      title: '正式文章资产',
      tone: 'green',
      items: [
        {
          title: '玻尿酸保湿精华液产品介绍',
          meta: '产品介绍',
          status: '已正式保存',
          statusTone: 'green',
        },
        {
          title: '2026年美妆行业内容趋势',
          meta: '行业资讯',
          status: '已正式保存',
          statusTone: 'green',
        },
        {
          title: 'AI内容运营工具对比',
          meta: '对比测评',
          status: '已正式保存',
          statusTone: 'green',
        },
      ],
    },
  ],
}

export const websiteSourceTypeOptions: Option[] = [
  { label: '企业官网', value: '企业官网' },
  { label: '产品页', value: '产品页' },
  { label: '博客页', value: '博客页' },
  { label: '竞品页面', value: '竞品页面' },
]

export const contentExtractionOptions: Option[] = [
  { label: '智能识别正文（推荐）', value: '智能识别正文（推荐）' },
  { label: '手动粘贴正文', value: '手动粘贴正文' },
]

export const fileTypeOptions: Option[] = [
  { label: '产品介绍', value: '产品介绍' },
  { label: '公司介绍', value: '公司介绍' },
  { label: '年度报告', value: '年度报告' },
  { label: '销售资料', value: '销售资料' },
  { label: 'FAQ', value: 'FAQ' },
]

export const articleMaterialTypeOptions: Option[] = [
  { label: '行业资讯', value: '行业资讯' },
  { label: '竞品内容', value: '竞品内容' },
  { label: '企业动态', value: '企业动态' },
  { label: '产品案例', value: '产品案例' },
]

export const uploadedFileNames = [
  '玻尿酸保湿精华液产品介绍.pdf',
  '公司年度报告2026.docx',
  '产品FAQ.md',
] as const

export const websiteKnowledgeCategoryMap: Record<string, string> = {
  企业官网: '品牌与企业资料',
  产品页: '产品与服务资料',
  博客页: '行业与趋势资料',
  竞品页面: '竞品与市场资料',
}

export const fileKnowledgeCategoryMap: Record<string, string> = {
  产品介绍: '产品与服务资料',
  公司介绍: '品牌与企业资料',
  年度报告: '品牌与企业资料',
  销售资料: '产品与服务资料',
  FAQ: '案例与用户问题资料',
}

export const articleKnowledgeCategoryMap: Record<string, string> = {
  行业资讯: '行业与趋势资料',
  竞品内容: '竞品与市场资料',
  企业动态: '品牌与企业资料',
  产品案例: '案例与用户问题资料',
}

const websiteParsedResultBase: ParsedResultItem[] = [
  { label: '页面标题', value: '企业官网首页｜专注敏感肌修护与科学护肤方案' },
  {
    label: '正文摘要',
    value:
      '系统识别到官网首页主要围绕品牌定位、核心产品、适用人群与服务承诺进行表达，内容适合作为品牌背书和产品介绍类文章的知识来源。',
  },
  { label: '企业名称', value: '润澈生物科技' },
  {
    label: '企业介绍',
    value: '一家聚焦敏感肌护理和科学护肤解决方案的品牌企业，强调温和配方、成分透明与长期内容经营。',
  },
  { label: '产品 / 服务', value: ['玻尿酸保湿精华液', '修护面霜', '防晒乳', '官网内容代运营咨询'] },
  { label: '核心卖点', value: ['温和补水', '屏障修护', '轻薄肤感', '成分专业可信'] },
  { label: '目标客户', value: '关注敏感肌补水修护的消费者，以及需要官网 SEO 内容增长的企业客户。' },
  { label: '行业关键词', value: ['敏感肌护理', '补水修护', '科学护肤', '官网 SEO'] },
  { label: '长尾关键词建议', value: ['敏感肌适合什么补水精华', '秋冬修护精华怎么选', '官网产品介绍文章怎么写'] },
]

const fileParsedResultBase: ParsedResultItem[] = [
  {
    label: '文档摘要',
    value:
      '该资料主要介绍产品成分亮点、适用人群、使用场景与常见问题，可直接沉淀为产品知识库内容。',
  },
  { label: '产品信息', value: ['玻尿酸保湿精华液', '修护面霜组合方案', '日常护肤流程建议'] },
  { label: '目标客户', value: '敏感肌、秋冬干燥肌、关注温和补水与修护的人群。' },
  { label: '核心卖点', value: ['高保湿', '温和配方', '轻薄肤感', '搭配修护流程使用'] },
  { label: '行业关键词', value: ['保湿精华液', '敏感肌补水', '玻尿酸功效', '护肤修护'] },
  { label: '可生成文章主题', value: ['玻尿酸保湿精华液产品介绍', '敏感肌如何选择补水精华', '秋冬补水修护指南'] },
]

const articleParsedResultBase: ParsedResultItem[] = [
  {
    label: '文章摘要',
    value:
      '文章聚焦 2026 年内容营销与美妆行业趋势，强调品牌内容长期化、SEO 与 AI 搜索优化的重要性，适合作为行业洞察类参考资料。',
  },
  { label: '核心观点', value: ['内容资产化', '官网 SEO 长期投入', 'AI 搜索语义优化', '多渠道复用'] },
  { label: '行业关键词', value: ['内容运营', '美妆行业趋势', 'AI SEO', '官网获客'] },
  { label: '可复用选题', value: ['2026年美妆行业内容趋势', '为什么企业官网需要长期内容资产', 'AI 搜索时代的 SEO 写法变化'] },
  { label: '参考价值标签', value: ['行业趋势', '竞品参考', '案例素材'] },
]

function withKnowledgeCategory(items: ParsedResultItem[], category: string): ParsedResultItem[] {
  return [{ label: '系统归类', value: category }, ...items]
}

export function getWebsiteParsedResult(sourceType: string): ParsedResultItem[] {
  return withKnowledgeCategory(
    websiteParsedResultBase,
    websiteKnowledgeCategoryMap[sourceType] ?? '品牌与企业资料',
  )
}

export function getFileParsedResult(fileType: string): ParsedResultItem[] {
  return withKnowledgeCategory(fileParsedResultBase, fileKnowledgeCategoryMap[fileType] ?? '产品与服务资料')
}

export function getArticleParsedResult(materialType: string): ParsedResultItem[] {
  return withKnowledgeCategory(
    articleParsedResultBase,
    articleKnowledgeCategoryMap[materialType] ?? '行业与趋势资料',
  )
}

export const configuredDataSources: DataSourceRecord[] = [
  {
    id: 'source-001',
    name: '企业官网首页',
    type: '官网',
    keywords: '品牌、产品、SEO',
    status: '已解析',
    statusTone: 'green',
    updatedAt: '2026-05-28',
  },
  {
    id: 'source-002',
    name: '玻尿酸保湿精华液产品介绍.pdf',
    type: '文件',
    keywords: '保湿、敏感肌、精华液',
    status: '已解析',
    statusTone: 'green',
    updatedAt: '2026-05-28',
  },
  {
    id: 'source-003',
    name: '敏感肌补水行业文章.md',
    type: '文章',
    keywords: '敏感肌、补水、行业趋势',
    status: '已解析',
    statusTone: 'green',
    updatedAt: '2026-05-27',
  },
  {
    id: 'source-004',
    name: '公司年度报告2026.docx',
    type: '文件',
    keywords: '公司介绍、产品线',
    status: '解析中',
    statusTone: 'yellow',
    updatedAt: '2026-05-27',
  },
]
