const reminders = {
  title: "Peringatan",
  subtitle: "Urus peringatan program bantuan anda yang akan datang.",
  loading: "Memuatkan peringatan...",

  actions: {
    set: "Tetapkan Peringatan",
    cancel: "Batalkan Peringatan",
    view: "Lihat Peringatan",
  },

  form: {
    title: "Tetapkan Peringatan",
    description: "Pilih tarikh dan masa untuk menerima peringatan tentang program ini.",
    date: "Tarikh",
    time: "Masa",
    selectTime: "Pilih Masa",
    disclaimer: "Tetapkan peringatan peribadi sehingga {{days}} hari akan datang. Ini bukan tarikh akhir rasmi permohonan.",
  },

  calendar: {
    previousMonth: "Bulan Sebelumnya",
    nextMonth: "Bulan Seterusnya",
    selected: "Dipilih",
    available: "Tersedia",
    unavailable: "Tidak Tersedia",
    earliestDate: "Tarikh Terawal",
    latestDate: "Tarikh Terakhir",
  },

  notification: {
    channelName: "Peringatan Program",
    title: "Peringatan Program",
    body: "Jangan lupa untuk menyemak atau menyediakan permohonan anda bagi {{programName}}.",
  },

  permission: {
    title: "Kebenaran Pemberitahuan Diperlukan",
    description: "Aktifkan pemberitahuan dalam tetapan peranti anda untuk menerima peringatan program.",
    openSettings: "Buka Tetapan",
  },

  status: {
    scheduled: "Peringatan Ditetapkan",
    scheduledDescription: "Peringatan anda telah dijadualkan.",
    cancelled: "Peringatan Dibatalkan",
    cancelledDescription: "Peringatan anda telah dibatalkan.",
    existing: "Peringatan Telah Ditetapkan",
    scheduledFor: "Dijadualkan pada {{dateTime}}",
  },

  cancelConfirmation: {
    title: "Batalkan Peringatan?",
    description: "Adakah anda pasti mahu membatalkan peringatan untuk {{programName}}?",
  },

  empty: {
    title: "Tiada Peringatan Akan Datang",
    description: "Tetapkan peringatan daripada program bantuan untuk membantu anda menyediakan permohonan.",
    browsePrograms: "Layari Program",
  },

  validation: {
    dateRequired: "Sila pilih tarikh peringatan.",
    timeRequired: "Sila pilih masa peringatan.",
    futureDateTime: "Sila pilih tarikh dan masa yang belum berlalu.",
    dateRange: "Sila pilih tarikh dalam tempoh {{days}} hari akan datang.",
  },

  errors: {
    loadTitle: "Tidak Dapat Memuatkan Peringatan",
    loadDescription: "Ralat berlaku semasa memuatkan peringatan anda. Sila cuba lagi.",
    create: "Tidak dapat menetapkan peringatan anda. Sila cuba lagi.",
    cancel: "Tidak dapat membatalkan peringatan anda. Sila cuba lagi.",
    duplicate: "Anda sudah mempunyai peringatan akan datang untuk program ini.",
    schedule: "Tidak dapat menjadualkan pemberitahuan. Sila cuba lagi.",
    sync: "Sesetengah pemberitahuan peringatan tidak dapat dijadualkan pada peranti ini.",
    unsupported: "Pemberitahuan peringatan tidak disokong pada peranti ini.",
  },
};

export default reminders;
