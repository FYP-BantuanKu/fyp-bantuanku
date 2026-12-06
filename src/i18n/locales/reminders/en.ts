const reminders = {
  title: "Reminders",
  subtitle: "Manage your upcoming program reminders.",
  loading: "Loading reminders...",

  actions: {
    set: "Set Reminder",
    cancel: "Cancel Reminder",
    view: "View Reminder",
  },

  form: {
    title: "Set Reminder",
    description: "Choose when you would like to be reminded about this program.",
    date: "Date",
    time: "Time",
    selectTime: "Select Time",
    disclaimer: "Set a personal reminder up to {{days}} days ahead. This is not an official application deadline.",
  },

  calendar: {
    previousMonth: "Previous Month",
    nextMonth: "Next Month",
    selected: "Selected",
    available: "Available",
    unavailable: "Unavailable",
    earliestDate: "Earliest Date",
    latestDate: "Latest Date",
  },
  notification: {
    channelName: "Program Reminders",
    title: "Program Reminder",
    body: "Remember to review or prepare your application for {{programName}}.",
  },

  permission: {
    title: "Notification Permission Required",
    description: "Enable notifications in your device settings to receive program reminders.",
    openSettings: "Open Settings",
  },

  status: {
    scheduled: "Reminder Set",
    scheduledDescription: "Your reminder has been scheduled.",
    cancelled: "Reminder Cancelled",
    cancelledDescription: "Your reminder has been cancelled.",
    existing: "Reminder Already Set",
    scheduledFor: "Scheduled for {{dateTime}}",
  },

  cancelConfirmation: {
    title: "Cancel Reminder?",
    description: "Are you sure you want to cancel this reminder for {{programName}}?",
  },

  empty: {
    title: "No Upcoming Reminders",
    description: "Set a reminder from an aid program to help you prepare your application.",
    browsePrograms: "Browse Programs",
  },

  validation: {
    dateRequired: "Please select a reminder date.",
    timeRequired: "Please select a reminder time.",
    futureDateTime: "Please select a date and time in the future.",
    dateRange: "Please select a date within the next {{days}} days.",
  },

  errors: {
    loadTitle: "Unable to Load Reminders",
    loadDescription: "Something went wrong while loading your reminders. Please try again.",
    create: "Unable to set your reminder. Please try again.",
    cancel: "Unable to cancel your reminder. Please try again.",
    duplicate: "You already have an upcoming reminder for this program.",
    schedule: "Unable to schedule the notification. Please try again.",
    sync: "Some reminder notifications could not be scheduled on this device.",
    unsupported: "Reminder notifications are not supported on this device.",
  },
};

export default reminders;
