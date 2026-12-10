// Program interface translations
const programs = {
  title: "援助计划",
  subtitle: "探索可能符合您需求的政府援助计划。",

  loading: "正在加载援助计划...",
  viewDetails: "查看详情",

  search: {
    placeholder: "搜索援助计划",
    noResults: "未找到援助计划",
    noResultsDescription:
        "请尝试使用其他计划名称或关键词进行搜索。",
    clear: "清除搜索"
  },

  sort: {
    title: "排序方式",
    relevance: "相关程度",
    name_asc: "名称（A–Z）",
    name_desc: "名称（Z–A）"
  },

  status: {
    not_assessed: "尚未评估",
    assessment_failed: "暂无法评估"
  },

  category: {
    welfare_assistance: "社会福利援助",
    financial_assistance: "经济援助",
    other: "其他援助"
  },

  details: {
    title: "计划详情",

    overview: "计划概览",
    myEligibility: "我的申请资格",

    agency: "负责机构",
    category: "类别",

    assistanceAmount: "援助金额",
    eligibilityRequirements: "申请资格",
    benefits: "援助内容",
    requiredDocuments: "所需文件",
    applicationProcedures: "申请流程",
    applicationPeriod: "申请期限",
    notes: "重要事项",

    officialSources: "官方资料来源",
    officialWebsite: "官方申请网站",
    visitWebsite: "访问官方网站",

    lastReviewed: "资料最后查阅日期",
    informationUnavailable: "暂时无法提供相关资料。",

    applyNow: "立即申请",
    prepareApplication: "准备申请",

    reapply: "重新申请",
    checkingApplications: "正在检查申请...",

    informationDisclaimer: "计划资料仅供一般参考。请向相关政府机构查询最新申请要求。",

    simulationNotice: "通过 BantuanKu 提交的申请属于模拟申请流程，并非正式的政府援助申请。"
  },

  eligibility: {
    title: "初步资格评估",

    checkEligibility: "检查我的申请资格",
    recheckEligibility: "重新评估资格",
    checking: "正在评估申请资格...",

    assessmentCard: {
      label: "资格评估",

      title: "了解您的申请资格",
      description: "寻找可能适合您的政府援助。",

      checkingTitle: "正在评估申请资格",
      checkingDescription: "正在根据您的个人情况进行评估...",

      completedTitle: "您的评估结果已出炉",
      completedDescription: "{{eligible}} 项可能符合资格 · 已评估 {{assessed}} 项计划",

      partialTitle: "您的资格评估概览",
      partialDescription: "已评估 {{total}} 项计划中的 {{assessed}} 项",

      failedTitle: "评估尚未完成",
      failedDescription: "我们无法完成您的资格评估，请重试。",
    },

    notAssessedDescription: "检查您的初步申请资格，了解此援助计划是否可能符合您的情况。",

    assessmentFailedDescription: "我们无法完成您的资格评估，请重试。",

    missingInformation: "缺少的资料",
    unmetConditions: "未满足的条件",
    manualVerification: "需要人工审核",

    completeQuestionnaire: "完成问卷",
    updateQuestionnaire: "查看或更新答案",

    disclaimer: "此评估为 BantuanKu 提供的初步资格评估。最终申请资格及审批结果由相关政府机构决定。"
  },

  bookmarks: {
    title: "已收藏的援助计划",
    subtitle: "查看您已收藏的援助计划。",

    save: "收藏计划",
    remove: "取消收藏",

    saved: "已收藏计划",
    removed: "已取消收藏",

    emptyTitle: "暂无收藏计划",
    emptyDescription: "收藏感兴趣的援助计划，方便日后查看。",

    browsePrograms: "浏览援助计划"
  },

  empty: {
    title: "暂无援助计划",
    description: "目前没有可供查看的援助计划，请稍后再试。"
  },

  errors: {
    loadTitle: "无法加载援助计划",
    loadDescription: "我们无法获取援助计划资料，请检查网络连接后重试。",
    programNotFound: "此援助计划目前无法查看。",
    assessmentFailed: "我们无法完成您的资格评估，请重试。",
    loadBookmarks: "我们无法获取您收藏的援助计划，请重试。",
    saveBookmark: "我们无法收藏此援助计划，请重试。",
    removeBookmark: "我们无法取消收藏此援助计划，请重试。",
    openWebsite: "我们无法打开官方网站。",

    loadApplications: "无法获取您现有的申请记录。请重试。",
    loadProgramDetails: "无法获取援助计划信息，请重试。",
    refreshProgramDetails: "无法刷新援助计划信息，目前显示的是先前获取的信息。",
    partialProgramDetails: "部分援助计划信息无法更新。如有先前获取的信息，将继续显示。",
  },
};

export default programs;
