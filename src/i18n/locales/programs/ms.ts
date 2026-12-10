const programs = {
  title: "Program Bantuan",
  subtitle: "Terokai bantuan kerajaan yang mungkin bersesuaian dengan keperluan anda.",

  loading: "Memuatkan program bantuan...",
  viewDetails: "Lihat Butiran",

  search: {
    placeholder: "Cari program bantuan",
    noResults: "Tiada Program Ditemui",
    noResultsDescription:
        "Cuba cari menggunakan nama program atau kata kunci yang lain.",
    clear: "Kosongkan Carian"
  },

  sort: {
    title: "Susun Mengikut",
    relevance: "Kesesuaian",
    name_asc: "Nama (A–Z)",
    name_desc: "Nama (Z–A)"
  },

  status: {
    not_assessed: "Belum Dinilai",
    assessment_failed: "Penilaian Tidak Tersedia"
  },

  category: {
    welfare_assistance: "Bantuan Kebajikan",
    financial_assistance: "Bantuan Kewangan",
    other: "Bantuan Lain"
  },

  details: {
    title: "Butiran Program",

    overview: "Gambaran Keseluruhan",
    myEligibility: "Kelayakan Saya",

    agency: "Dikendalikan Oleh",
    category: "Kategori",

    assistanceAmount: "Jumlah Bantuan",
    eligibilityRequirements: "Syarat Kelayakan",
    benefits: "Manfaat",
    requiredDocuments: "Dokumen Diperlukan",
    applicationProcedures: "Prosedur Permohonan",
    applicationPeriod: "Tempoh Permohonan",
    notes: "Nota Penting",

    officialSources: "Sumber Rasmi",
    officialWebsite: "Laman Web Permohonan Rasmi",
    visitWebsite: "Layari Laman Web Rasmi",

    lastReviewed: "Maklumat Terakhir Disemak",
    informationUnavailable: "Maklumat tidak tersedia buat masa ini.",

    applyNow: "Mohon Sekarang",
    prepareApplication: "Sediakan Permohonan",

    reapply: "Mohon Semula",
    checkingApplications: "Menyemak Permohonan...",

    informationDisclaimer:
        "Maklumat program disediakan sebagai panduan umum. Rujuk agensi kerajaan yang berkaitan untuk mendapatkan syarat terkini.",

    simulationNotice:
        "Permohonan yang dihantar melalui BantuanKu merupakan sebahagian daripada proses simulasi permohonan dan bukan permohonan rasmi kerajaan."
  },

  eligibility: {
    title: "Kelayakan Awal",

    checkEligibility: "Semak Kelayakan Saya",
    recheckEligibility: "Semak Semula Kelayakan",
    checking: "Menyemak kelayakan...",

    assessmentCard: {
      label: "Semakan Kelayakan",

      title: "Ketahui kelayakan anda",
      description: "Cari bantuan yang mungkin sesuai untuk anda.",

      checkingTitle: "Menyemak kelayakan",
      checkingDescription: "Sedang menilai keadaan peribadi anda...",

      completedTitle: "Keputusan anda tersedia",
      completedDescription: "{{eligible}} berpotensi layak · {{assessed}} program dinilai",

      partialTitle: "Ringkasan penilaian anda",
      partialDescription: "{{assessed}} daripada {{total}} program dinilai",

      failedTitle: "Penilaian belum lengkap",
      failedDescription: "Penilaian anda tidak dapat dilengkapkan. Sila cuba lagi.",
    },

    notAssessedDescription: "Semak kelayakan awal anda untuk mengetahui sama ada program ini mungkin bersesuaian dengan keadaan anda.",

    assessmentFailedDescription: "Kami tidak dapat melengkapkan penilaian kelayakan anda. Sila cuba lagi.",

    missingInformation: "Maklumat Belum Lengkap",
    unmetConditions: "Syarat Tidak Dipenuhi",
    manualVerification: "Pengesahan Manual Diperlukan",

    completeQuestionnaire: "Lengkapkan Soal Selidik",
    updateQuestionnaire: "Lihat atau Kemas Kini Jawapan",

    disclaimer:
        "Ini ialah penilaian awal yang disediakan oleh BantuanKu. Kelayakan dan kelulusan akhir ditentukan oleh agensi kerajaan yang berkaitan."
  },

  bookmarks: {
    title: "Program Disimpan",
    subtitle: "Akses program bantuan yang telah anda simpan.",

    save: "Simpan Program",
    remove: "Buang Program Disimpan",

    saved: "Program Disimpan",
    removed: "Program Dibuang",

    emptyTitle: "Tiada Program Disimpan",
    emptyDescription: "Simpan program bantuan supaya anda boleh mengaksesnya dengan mudah kemudian.",

    browsePrograms: "Terokai Program Bantuan"
  },

  empty: {
    title: "Tiada Program Bantuan Tersedia",
    description: "Tiada program bantuan tersedia buat masa ini. Sila semak semula kemudian."
  },

  errors: {
    loadTitle: "Tidak Dapat Memuatkan Program Bantuan",
    loadDescription: "Kami tidak dapat mendapatkan maklumat program bantuan. Sila semak sambungan internet anda dan cuba lagi.",
    programNotFound: "Program bantuan ini tidak tersedia buat masa ini.",
    assessmentFailed: "Kami tidak dapat melengkapkan penilaian kelayakan anda. Sila cuba lagi.",
    loadBookmarks: "Kami tidak dapat mendapatkan program yang anda simpan. Sila cuba lagi.",
    saveBookmark: "Kami tidak dapat menyimpan program ini. Sila cuba lagi.",
    removeBookmark: "Kami tidak dapat membuang program yang disimpan ini. Sila cuba lagi.",
    openWebsite: "Kami tidak dapat membuka laman web rasmi.",

    loadApplications: "Permohonan sedia ada anda tidak dapat diperoleh. Sila cuba lagi.",
    loadProgramDetails: "Maklumat program tidak dapat diperoleh. Sila cuba lagi.",
    refreshProgramDetails: "Maklumat program tidak dapat dikemas kini. Maklumat yang diperoleh sebelum ini sedang dipaparkan.",
    partialProgramDetails: "Sesetengah maklumat program tidak dapat dikemas kini. Maklumat yang diperoleh sebelum ini dipaparkan jika tersedia.",
  },
};

export default programs;
