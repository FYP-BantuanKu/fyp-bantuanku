import type { ProgramContentMap } from "../../../types/programs";

const content: ProgramContentMap = {
  BA: {
    description: "为居住在联邦直辖区且有需要的个人及家庭提供经济援助。",

    benefitSummary: "每户家庭每月 RM150 至 RM500",

    eligibilityRequirements: [
      "居住在联邦直辖区的马来西亚公民。",
      "家庭收入不超过现行赤贫家庭平均贫穷线收入（PGK）或赤贫人均平均贫穷线收入。",
      "有需要且未被其他 JKM 每月援助计划涵盖的个人及家庭。",
      "JKM 可考虑经济困难、健康状况及受抚养人等其他情况。"
    ],

    benefits: [
      "每户家庭每月最低援助金额为 RM150。",
      "每户家庭每月最高援助金额为 RM500。"
    ],

    requiredDocuments: [
      "申请人的 MyKad 副本。",
      "同住家庭成员的身份证明文件副本（如适用）。",
      "子女或家庭成员的出生证明副本（如适用）。",
      "薪资单副本（如适用）。",
      "其他相关证明文件（如有需要）。"
    ],

    applicationProcedures: [
      "通过 eBantuanJKM 注册申请，或填写 JKM 经济援助申请表格。",
      "提供所需的申请资料。",
      "准备相关证明文件并提交至相关 JKM 办事处。",
      "接受 JKM 的调查及经济状况评估。"
    ],

    applicationPeriod: "已查阅的官方资料中未列明固定的年度申请截止日期。",

    notes: [
      "最终援助金额取决于 JKM 的评估结果。",
      "请参考 JKM 或 eBantuanJKM 获取最新申请要求。"
    ]
  },

  BAT: {
    description: "为符合条件且需要义肢或辅助器具的个人提供援助。",

    benefitSummary: "一次性援助最高 RM20,000，须经审批",

    eligibilityRequirements: [
      "居住在马来西亚的马来西亚公民。",
      "属于 JKM 的目标援助群体。",
      "家庭收入不超过现行贫困家庭平均贫穷线收入（PGK）或贫困人均平均贫穷线收入。",
      "根据残疾类型，由政府或私人医疗机构的医生、专科医生或 JKM 官员推荐。",
      "其他有需要的个案可由相关审批单位酌情考虑。"
    ],

    benefits: [
      "根据所需义肢或辅助器具的实际核定费用提供一次性援助。",
      "RM10,000 或以下的援助可通过相关 BAT 审批程序获得批准。",
      "超过 RM10,000 至 RM20,000 的援助须经更高级别的审批。",
      "已查阅资料中列明的最高援助金额为 RM20,000。"
    ],

    requiredDocuments: [
      "申请人的 MyKad 副本。",
      "同住家庭成员的身份证明文件副本（如适用）。",
      "已注册的残疾人士（OKU）卡或临时 OKU 注册证明。",
      "家庭收入证明、雇主收入证明或收入声明（如适用）。",
      "用于验证住址的水电费等公共事业账单副本。",
      "医生或专科医生出具的医疗证明、支持信或推荐信。",
      "所申请义肢或辅助器具的报价单。",
      "其他相关证明文件（如有需要）。"
    ],

    applicationProcedures: [
      "通过 eBantuanJKM 注册申请，或准备纸质申请。",
      "提供所需的申请资料。",
      "网上申请者须在 14 天内前往相关 JKM 办事处。",
      "提交相关证明文件。",
      "接受 JKM 的评估。",
      "等待相关 BAT 审批单位作出决定。"
    ],

    applicationPeriod: "已查阅的官方资料中未列明固定的年度申请截止日期。",

    notes: [
      "获批金额取决于器具费用及相关审批单位的决定。",
      "JKM 客户服务宪章指出，在收到完整申请后的 30 天内通知申请状态。",
      "获得援助后，受惠者可能需要提供领取确认文件、购买收据或发票，以及所购器具的照片。",
      "请参考 JKM 获取最新申请要求。"
    ]
  },

  BPT: {
    description: "为符合条件且需要持续照护或医疗治疗的患者及照护者提供经济援助。",

    benefitSummary: "每名受惠者每月 RM500",

    eligibilityRequirements: [
      "居住在马来西亚的马来西亚公民。",
      "家庭每月收入不超过 RM5,000。",
      "至少符合以下其中一种患者或照护者类别。",
      "为卧床残疾人士（OKU）或卧床慢性病患者提供密切照护的照护者。",
      "需要至少三个月持续治疗的非卧床慢性病患者。",
      "没有照护者或照护者并非马来西亚公民的卧床残疾人士或卧床慢性病患者。援助可通过患者本人的名义发放。"
    ],

    benefits: [
      "每名受惠者每月可获得 RM500 的援助。",
      "一名照护者可以照顾多名符合条件的人士。",
      "援助金额可能取决于接受照护且符合条件的人数。"
    ],

    requiredDocuments: [
      "申请人的 MyKad 副本。",
      "患者的 MyKad 或 MyKid 副本。",
      "同住家庭成员的 MyKad 或 MyKid 副本。",
      "OKU 卡或临时 OKU 注册证明（如适用）。",
      "收入证明或雇主收入证明（如适用）。",
      "自雇人士经核实的收入声明（如适用）。",
      "由政府或私人医疗机构的注册专科医生或医生出具的医疗治疗证明。",
      "非卧床慢性病患者须提供需要至少三个月持续治疗的医疗证明。",
      "用于验证住址的水电费等公共事业账单副本。",
      "最新银行结单或银行账户验证凭证副本。",
      "其他相关证明文件（如有需要）。"
    ],

    applicationProcedures: [
      "通过 eBantuanJKM 注册申请，或填写相关 JKM 经济援助申请表格。",
      "提供所需的申请人、患者及照护者资料（如适用）。",
      "网上申请者须在 14 天内前往相关 JKM 办事处。",
      "提交相关证明文件。",
      "接受 JKM 的调查及经济状况评估。"
    ],

    applicationPeriod: "未发现固定的年度申请截止日期。网上申请者须在 14 天内前往相关 JKM 办事处。",

    notes: [
      "根据已查阅的计划资料，医疗证明信的签发时间不得超过两年。",
      "JKM 可能要求提供确认患者卧床状况的调查报告。",
      "未能在 14 天内前往相关 JKM 办事处可能导致网上申请被取消。",
      "已查阅的网上申请试点范围包括玻璃市、吉隆坡、纳闽、雪兰莪及吉打。",
      "请参考 JKM 获取最新网上申请开放情况及申请要求。"
    ]
  },

  BWE: {
    description: "为符合条件且年满 60 岁的长者提供每月经济援助。",

    benefitSummary: "每名受惠者每月 RM600",

    eligibilityRequirements: [
      "居住在马来西亚的马来西亚公民。",
      "年满 60 岁，年龄根据出生年份计算。",
      "家庭收入不超过现行赤贫家庭平均贫穷线收入（PGK）或赤贫人均平均贫穷线收入。",
      "未居住于 JKM 管理的机构，或获得膳食津贴并免费提供设施或服务的日间或住宿照护中心。"
    ],

    benefits: [
      "每名受惠者每月可获得 RM600 的经济援助。"
    ],

    requiredDocuments: [
      "申请人的 MyKad 副本。",
      "同住家庭成员的 MyKad 或 MyKid 副本。",
      "雇主出具的收入证明或收入声明。",
      "自雇人士经核实的收入声明（如适用）。",
      "用于验证住址的水电费等公共事业账单副本。",
      "最新银行结单或银行账户验证证明副本。",
      "其他相关证明文件（如有需要）。"
    ],

    applicationProcedures: [
      "通过 eBantuanJKM 注册申请，或填写 JKM 经济援助申请表格。",
      "提供所需的申请资料。",
      "准备相关证明文件并提交至相关 JKM 办事处。",
      "接受 JKM 的调查及经济状况评估。"
    ],

    applicationPeriod: "已查阅的官方资料中未列明固定的年度申请截止日期。",

    notes: [
      "没有子女的长者，即使与收入超过相关 PGK 门槛的其他家庭成员或照护者同住，或依靠他们生活，仍可能获得考虑。",
      "特殊情况须接受 JKM 的进一步评估。",
      "请参考 JKM 获取最新申请要求。"
    ]
  },

  STR: {
    description: "为符合条件的家庭、无配偶长者及单身人士提供政府经济援助。",

    benefitSummary: "根据受惠者类别提供 STR 2026 经济援助",

    eligibilityRequirements: [
      "家庭类别：",
      "居住在马来西亚的马来西亚公民。",
      "家庭每月总收入为 RM5,000 或以下。",
      "已婚夫妇，或拥有符合条件子女的单亲家长、丧偶女性或丧偶男性。",

      "无配偶长者类别：",
      "居住在马来西亚的马来西亚公民。",
      "年满 60 岁。",
      "每月总收入为 RM5,000 或以下。",
      "未婚或丧偶且没有子女。",

      "单身类别：",
      "居住在马来西亚的马来西亚公民。",
      "单身人士，或没有子女的单亲家长、丧偶女性或丧偶男性。",
      "年龄介于 21 至 59 岁，残疾人士（OKU）则须年满 19 岁。",
      "并非公立或私立高等教育机构的全日制学生。",
      "每月总收入为 RM2,500 或以下。"
    ],

    benefits: [
      "每月收入为 RM2,500 或以下的家庭：",
      "没有子女：每年最高 RM700。",
      "1 至 2 名子女：每年最高 RM1,200。",
      "3 至 4 名子女：每年最高 RM1,700。",
      "5 名或以上子女：每年最高 RM2,200。",

      "每月收入介于 RM2,501 至 RM5,000 的家庭：",
      "没有子女：每年最高 RM200。",
      "1 至 2 名子女：每年最高 RM450。",
      "3 至 4 名子女：每年最高 RM700。",
      "5 名或以上子女：每年最高 RM950。",

      "无配偶长者：",
      "每月收入为 RM5,000 或以下：每年最高 RM600。",

      "单身受惠者：",
      "通过慈悯基本援助金（SARA）每年获得 RM600，相当于每月 RM50。"
    ],

    requiredDocuments: [
      "申请人的证明文件（如适用）：",
      "结婚证书。",
      "配偶死亡证明。",
      "离婚证书或法院签发的相关离婚文件。",

      "配偶的证明文件（如适用）：",
      "MyKad、MyPR、MyKAS 或其他获认可的身份证明文件。",

      "亲生子女的证明文件（如适用）：",
      "MyKad 或 MyKid。",
      "由国民登记局（JPN）签发的出生证明。",

      "领养子女的证明文件（如适用）：",
      "MyKad 或 MyKid。",
      "由国民登记局（JPN）签发的领养注册证明。"
    ],

    applicationProcedures: [
      "访问 STR 官方申请网站，或获取相关纸质申请表格。",
      "提供申请人资料。",
      "提供配偶资料（如适用）。",
      "提供子女资料（如适用）。",
      "准备相关证明文件。",
      "提供近亲联系人资料。",
      "检查并提交申请。"
    ],

    applicationPeriod: "STR 2026 申请自 2025 年 10 月 13 日起全年开放，申请将分阶段进行审核。",

    notes: [
      "援助金额取决于获批的受惠者类别、收入及符合条件的子女人数。",
      "STR 援助金分阶段发放，不包括申请获批前各阶段的款项。",
      "适用的 STR 现金援助可汇入已登记的银行账户，或通过国民储蓄银行（BSN）领取。",
      "符合条件的单身受惠者通过 SARA 获得援助，而非一般 STR 现金发放方式。",
      "STR 官方网上申请指南规定，证明文件须采用 PDF、JPG、JPEG 或 PNG 格式，每个文件须小于 3 MB。",
      "请参考 STR 官方网站获取最新阶段处理日期及申请要求。"
    ]
  }
};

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
  },

  content
};

export default programs;
