const reminders = {
  title: "提醒",
  subtitle: "管理您即将到来的援助计划提醒。",
  loading: "正在加载提醒...",

  actions: {
    set: "设置提醒",
    cancel: "取消提醒",
    view: "查看提醒",
  },

  form: {
    title: "设置提醒",
    description: "请选择您希望收到此援助计划提醒的日期和时间。",
    date: "日期",
    time: "时间",
    selectTime: "选择时间",
    disclaimer: "您可以设置未来 {{days}} 天内的个人提醒。这并非官方申请截止日期。",
  },

  calendar: {
    previousMonth: "上个月",
    nextMonth: "下个月",
    selected: "已选择",
    available: "可选择",
    unavailable: "不可选择",
    earliestDate: "最早日期",
    latestDate: "最晚日期",
  },

  notification: {
    channelName: "援助计划提醒",
    title: "援助计划提醒",
    body: "请记得查看或准备您的 {{programName}} 申请。",
  },

  permission: {
    title: "需要通知权限",
    description: "请在设备设置中启用通知，以接收援助计划提醒。",
    openSettings: "打开设置",
  },

  status: {
    scheduled: "提醒已设置",
    scheduledDescription: "您的提醒已成功安排。",
    cancelled: "提醒已取消",
    cancelledDescription: "您的提醒已成功取消。",
    existing: "已设置提醒",
    scheduledFor: "提醒时间：{{dateTime}}",
  },

  cancelConfirmation: {
    title: "取消提醒？",
    description: "您确定要取消 {{programName}} 的提醒吗？",
  },

  empty: {
    title: "暂无即将到来的提醒",
    description: "您可以为援助计划设置提醒，以便及时准备申请。",
    browsePrograms: "浏览援助计划",
  },

  validation: {
    dateRequired: "请选择提醒日期。",
    timeRequired: "请选择提醒时间。",
    futureDateTime: "请选择未来的日期和时间。",
    dateRange: "请选择未来 {{days}} 天内的日期。",
  },

  errors: {
    loadTitle: "无法加载提醒",
    loadDescription: "加载提醒时发生错误，请重试。",
    create: "无法设置提醒，请重试。",
    cancel: "无法取消提醒，请重试。",
    duplicate: "您已为此援助计划设置了一个尚未到期的提醒。",
    schedule: "无法安排通知，请重试。",
    sync: "部分提醒通知无法在此设备上安排。",
    unsupported: "此设备不支持提醒通知。",
  },
};

export default reminders;
