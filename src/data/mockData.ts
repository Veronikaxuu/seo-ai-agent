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

export const navigationItems: NavigationItem[] = [
  { id: 'dashboard', label: 'Dashboard 首页', helper: '总览' },
  { id: 'data-sources', label: '数据源管理', helper: 'Knowledge Hub' },
  { id: 'article-generator', label: 'AI文章生成', helper: 'Generator' },
  { id: 'rewrite-center', label: '智能改写中心', helper: 'Rewrite Lab' },
  { id: 'task-center', label: '任务中心', helper: 'Queue' },
  { id: 'records', label: 'SEO文章生成记录', helper: 'History' },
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

export const knowledgeSourceOptions = [
  '企业官网资料',
  '产品介绍 PDF',
  '公司年度报告',
  '行业文章资料',
] as const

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
    description: '用于查看生成中的任务队列、协作状态与人工处理节点。',
  },
  records: {
    title: 'SEO文章生成记录',
    description: '用于统一沉淀历史文章、版本迭代记录与复用情况。',
  },
  'export-settings': {
    title: '官网对接 / 导出设置',
    description: '用于配置导出格式、CMS 对接方式和发布前校验规则。',
  },
}
