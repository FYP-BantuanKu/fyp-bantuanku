import type { ProgramContentMap } from "../../../types/programs";

const content: ProgramContentMap = {
  BA: {
    description: "Bantuan kewangan untuk individu dan keluarga yang memerlukan serta menetap di Wilayah Persekutuan.",

    benefitSummary: "RM150 hingga RM500 sebulan bagi setiap keluarga",

    eligibilityRequirements: [
      "Warganegara Malaysia yang menetap di Wilayah Persekutuan.",
      "Pendapatan isi rumah tidak melebihi purata Pendapatan Garis Kemiskinan (PGK) Miskin Tegar Isi Rumah atau purata PGK Miskin Tegar Per Kapita semasa.",
      "Individu dan keluarga yang memerlukan serta tidak diliputi oleh skim bantuan bulanan JKM yang lain.",
      "Keadaan tambahan seperti kesukaran ekonomi, keadaan kesihatan dan tanggungan boleh dipertimbangkan oleh JKM."
    ],

    benefits: [
      "Bantuan minimum sebanyak RM150 sebulan bagi setiap keluarga.",
      "Bantuan maksimum sebanyak RM500 sebulan bagi setiap keluarga."
    ],

    requiredDocuments: [
      "Salinan MyKad pemohon.",
      "Salinan dokumen pengenalan ahli keluarga yang tinggal bersama pemohon, jika berkenaan.",
      "Salinan sijil kelahiran anak atau ahli keluarga, jika berkenaan.",
      "Salinan penyata gaji, jika berkenaan.",
      "Dokumen sokongan lain yang berkaitan, jika diperlukan."
    ],

    applicationProcedures: [
      "Daftar permohonan melalui eBantuanJKM atau lengkapkan borang permohonan bantuan kewangan JKM.",
      "Berikan maklumat permohonan yang diperlukan.",
      "Sediakan dan serahkan dokumen sokongan yang berkaitan kepada pejabat JKM.",
      "Jalani siasatan dan penilaian kelayakan berdasarkan kemampuan kewangan oleh JKM."
    ],

    applicationPeriod: "Tiada tarikh tutup permohonan tahunan yang tetap dikenal pasti dalam sumber rasmi yang telah disemak.",

    notes: [
      "Jumlah bantuan akhir tertakluk kepada penilaian JKM.",
      "Rujuk JKM atau eBantuanJKM untuk mendapatkan syarat permohonan terkini."
    ]
  },

  BAT: {
    description: "Bantuan kepada individu yang layak dan memerlukan alat tiruan atau alat sokongan.",

    benefitSummary: "Bantuan sekali bayar sehingga RM20,000, tertakluk kepada kelulusan",

    eligibilityRequirements: [
      "Warganegara Malaysia yang menetap di Malaysia.",
      "Tergolong dalam kumpulan sasar JKM.",
      "Pendapatan isi rumah tidak melebihi purata Pendapatan Garis Kemiskinan (PGK) Miskin Isi Rumah atau purata PGK Miskin Per Kapita semasa.",
      "Disyorkan oleh pegawai perubatan kerajaan atau swasta, pakar perubatan atau pegawai JKM mengikut jenis ketidakupayaan.",
      "Kes lain yang memerlukan bantuan boleh dipertimbangkan tertakluk kepada pihak berkuasa kelulusan yang berkenaan."
    ],

    benefits: [
      "Bantuan sekali bayar berdasarkan kos sebenar alat tiruan atau alat sokongan yang diperlukan.",
      "Bantuan sehingga RM10,000 boleh diluluskan melalui proses kelulusan BAT yang berkenaan.",
      "Bantuan melebihi RM10,000 hingga RM20,000 memerlukan kelulusan di peringkat yang lebih tinggi.",
      "Jumlah bantuan maksimum yang dinyatakan dalam sumber yang telah disemak ialah RM20,000."
    ],

    requiredDocuments: [
      "Salinan MyKad pemohon.",
      "Salinan dokumen pengenalan ahli keluarga yang tinggal bersama pemohon, jika berkenaan.",
      "Kad OKU berdaftar atau slip pendaftaran sementara OKU.",
      "Penyata pendapatan isi rumah, pengesahan pendapatan daripada majikan atau akuan pendapatan, jika berkenaan.",
      "Salinan bil utiliti untuk pengesahan alamat.",
      "Pengesahan perubatan, surat sokongan atau surat perakuan daripada doktor atau pakar perubatan.",
      "Sebut harga alat tiruan atau alat sokongan yang dipohon.",
      "Dokumen sokongan lain yang berkaitan, jika diperlukan."
    ],

    applicationProcedures: [
      "Daftar permohonan melalui eBantuanJKM atau sediakan permohonan secara fizikal.",
      "Berikan maklumat permohonan yang diperlukan.",
      "Bagi permohonan dalam talian, hadir ke pejabat JKM yang berkaitan dalam tempoh 14 hari.",
      "Serahkan dokumen sokongan yang berkaitan.",
      "Jalani penilaian oleh JKM.",
      "Tunggu keputusan daripada pihak berkuasa kelulusan BAT yang berkenaan."
    ],

    applicationPeriod: "Tiada tarikh tutup permohonan tahunan yang tetap dikenal pasti dalam sumber rasmi yang telah disemak.",

    notes: [
      "Jumlah bantuan yang diluluskan bergantung pada kos peralatan dan pihak berkuasa kelulusan yang berkenaan.",
      "Piagam pelanggan JKM menyatakan bahawa status permohonan dimaklumkan dalam tempoh 30 hari selepas permohonan lengkap diterima.",
      "Selepas menerima bantuan, penerima mungkin perlu menyediakan akuan penerimaan, resit atau invois pembelian serta gambar peralatan yang dibeli.",
      "Rujuk JKM untuk mendapatkan syarat permohonan terkini."
    ]
  },

  BPT: {
    description: "Bantuan kewangan kepada pesakit dan penjaga yang layak serta memerlukan penjagaan berterusan atau rawatan perubatan berterusan.",

    benefitSummary: "RM500 sebulan bagi setiap penerima",

    eligibilityRequirements: [
      "Warganegara Malaysia yang menetap di Malaysia.",
      "Pendapatan bulanan isi rumah tidak melebihi RM5,000.",
      "Memenuhi sekurang-kurangnya satu daripada kategori pesakit atau penjaga berikut.",
      "Penjaga yang memberikan penjagaan rapi kepada Orang Kurang Upaya (OKU) terlantar atau pesakit kronik terlantar.",
      "Pesakit kronik tidak terlantar yang memerlukan rawatan berterusan sekurang-kurangnya tiga bulan.",
      "OKU terlantar atau pesakit kronik terlantar yang tidak mempunyai penjaga atau mempunyai penjaga bukan warganegara Malaysia. Bantuan boleh diberikan atas nama pesakit sendiri."
    ],

    benefits: [
      "Bantuan bulanan sebanyak RM500 bagi setiap penerima.",
      "Seorang penjaga boleh menjaga lebih daripada seorang individu yang layak.",
      "Jumlah bantuan boleh bergantung pada bilangan individu yang layak menerima penjagaan."
    ],

    requiredDocuments: [
      "Salinan MyKad pemohon.",
      "Salinan MyKad atau MyKid pesakit.",
      "Salinan MyKad atau MyKid ahli keluarga yang tinggal bersama pemohon.",
      "Kad OKU atau slip pendaftaran sementara OKU, jika berkenaan.",
      "Penyata pendapatan atau pengesahan pendapatan daripada majikan, jika berkenaan.",
      "Akuan pendapatan yang disahkan bagi pemohon yang bekerja sendiri, jika berkenaan.",
      "Pengesahan rawatan perubatan daripada pakar perubatan atau pegawai perubatan kerajaan atau swasta yang berdaftar.",
      "Bagi pesakit kronik tidak terlantar, pengesahan perubatan bahawa rawatan berterusan diperlukan sekurang-kurangnya tiga bulan.",
      "Salinan bil utiliti untuk pengesahan alamat.",
      "Salinan penyata bank terkini atau slip pengesahan akaun bank.",
      "Dokumen sokongan lain yang berkaitan, jika diperlukan."
    ],

    applicationProcedures: [
      "Daftar permohonan melalui eBantuanJKM atau lengkapkan borang permohonan bantuan kewangan JKM yang berkenaan.",
      "Berikan maklumat pemohon, pesakit dan penjaga yang diperlukan, jika berkenaan.",
      "Bagi permohonan dalam talian, hadir ke pejabat JKM yang berkaitan dalam tempoh 14 hari.",
      "Serahkan dokumen sokongan yang berkaitan.",
      "Jalani siasatan dan penilaian kelayakan berdasarkan kemampuan kewangan oleh JKM."
    ],

    applicationPeriod:
        "Tiada tarikh tutup permohonan tahunan yang tetap dikenal pasti. Pemohon dalam talian perlu hadir ke pejabat JKM yang berkaitan dalam tempoh 14 hari.",

    notes: [
      "Surat pengesahan perubatan mestilah tidak melebihi dua tahun berdasarkan maklumat program yang telah disemak.",
      "JKM mungkin memerlukan laporan siasatan yang mengesahkan keadaan pesakit terlantar.",
      "Kegagalan hadir ke pejabat JKM yang berkaitan dalam tempoh 14 hari boleh menyebabkan permohonan dalam talian dibatalkan.",
      "Pelaksanaan rintis permohonan dalam talian yang telah disemak meliputi Perlis, Kuala Lumpur, Labuan, Selangor dan Kedah.",
      "Rujuk JKM untuk mendapatkan maklumat terkini tentang ketersediaan permohonan dalam talian dan syarat permohonan."
    ]
  },

  BWE: {
    description: "Bantuan kewangan bulanan kepada warga emas yang layak dan berumur 60 tahun ke atas.",

    benefitSummary: "RM600 sebulan bagi setiap penerima",

    eligibilityRequirements: [
      "Warganegara Malaysia yang menetap di Malaysia.",
      "Berumur 60 tahun ke atas, dikira berdasarkan tahun kelahiran.",
      "Pendapatan isi rumah tidak melebihi purata Pendapatan Garis Kemiskinan (PGK) Miskin Tegar Isi Rumah atau purata PGK Miskin Tegar Per Kapita semasa.",
      "Tidak menetap di institusi kendalian JKM atau pusat jagaan harian atau berkediaman yang menerima geran rangsum serta menyediakan kemudahan atau perkhidmatan secara percuma."
    ],

    benefits: [
      "Bantuan kewangan bulanan sebanyak RM600 bagi setiap penerima."
    ],

    requiredDocuments: [
      "Salinan MyKad pemohon.",
      "Salinan MyKad atau MyKid ahli keluarga yang tinggal bersama pemohon.",
      "Penyata pendapatan daripada majikan atau akuan pendapatan.",
      "Akuan pendapatan yang disahkan bagi pemohon yang bekerja sendiri, jika berkenaan.",
      "Salinan bil utiliti untuk pengesahan alamat.",
      "Salinan penyata bank terkini atau pengesahan akaun bank.",
      "Dokumen sokongan lain yang berkaitan, jika diperlukan."
    ],

    applicationProcedures: [
      "Daftar permohonan melalui eBantuanJKM atau lengkapkan borang permohonan bantuan kewangan JKM.",
      "Berikan maklumat permohonan yang diperlukan.",
      "Sediakan dan serahkan dokumen sokongan yang berkaitan kepada pejabat JKM.",
      "Jalani siasatan dan penilaian kelayakan berdasarkan kemampuan kewangan oleh JKM."
    ],

    applicationPeriod: "Tiada tarikh tutup permohonan tahunan yang tetap dikenal pasti dalam sumber rasmi yang telah disemak.",

    notes: [
      "Warga emas yang tidak mempunyai anak masih boleh dipertimbangkan sekiranya tinggal bersama atau bergantung pada ahli keluarga lain atau penjaga yang pendapatannya melebihi had PGK yang berkenaan.",
      "Keadaan khas tertakluk kepada penilaian lanjut oleh JKM.",
      "Rujuk JKM untuk mendapatkan syarat permohonan terkini."
    ]
  },

  STR: {
    description: "Bantuan kewangan kerajaan kepada isi rumah, warga emas tiada pasangan dan individu bujang yang layak.",

    benefitSummary: "Bantuan kewangan STR 2026 mengikut kategori penerima",

    eligibilityRequirements: [
      "Kategori isi rumah:",
      "Warganegara Malaysia yang menetap di Malaysia.",
      "Pendapatan kasar bulanan isi rumah RM5,000 dan ke bawah.",
      "Pasangan berkahwin atau ibu bapa tunggal, balu atau duda yang mempunyai anak yang memenuhi syarat kelayakan.",

      "Kategori warga emas tiada pasangan:",
      "Warganegara Malaysia yang menetap di Malaysia.",
      "Berumur 60 tahun ke atas.",
      "Pendapatan kasar bulanan RM5,000 dan ke bawah.",
      "Bujang, balu atau duda yang tidak mempunyai anak.",

      "Kategori bujang:",
      "Warganegara Malaysia yang menetap di Malaysia.",
      "Bujang atau ibu bapa tunggal, balu atau duda yang tidak mempunyai anak.",
      "Berumur 21 hingga 59 tahun, atau 19 tahun ke atas bagi Orang Kurang Upaya (OKU).",
      "Bukan pelajar sepenuh masa di institusi pengajian tinggi awam atau swasta.",
      "Pendapatan kasar bulanan RM2,500 dan ke bawah."
    ],

    benefits: [
      "Isi rumah dengan pendapatan bulanan RM2,500 dan ke bawah:",
      "Tiada anak: Sehingga RM700 setahun.",
      "1 hingga 2 orang anak: Sehingga RM1,200 setahun.",
      "3 hingga 4 orang anak: Sehingga RM1,700 setahun.",
      "5 orang anak atau lebih: Sehingga RM2,200 setahun.",

      "Isi rumah dengan pendapatan bulanan RM2,501 hingga RM5,000:",
      "Tiada anak: Sehingga RM200 setahun.",
      "1 hingga 2 orang anak: Sehingga RM450 setahun.",
      "3 hingga 4 orang anak: Sehingga RM700 setahun.",
      "5 orang anak atau lebih: Sehingga RM950 setahun.",

      "Warga emas tiada pasangan:",
      "Pendapatan bulanan RM5,000 dan ke bawah: Sehingga RM600 setahun.",

      "Penerima kategori bujang:",
      "RM600 setahun melalui Sumbangan Asas Rahmah (SARA), bersamaan RM50 sebulan."
    ],

    requiredDocuments: [
      "Dokumen sokongan pemohon, jika berkenaan:",
      "Sijil perkahwinan.",
      "Sijil kematian pasangan.",
      "Sijil perceraian atau dokumen perceraian yang dikeluarkan oleh mahkamah.",

      "Dokumen sokongan pasangan, jika berkenaan:",
      "MyKad, MyPR, MyKAS atau dokumen pengenalan lain yang diterima.",

      "Dokumen sokongan anak kandung, jika berkenaan:",
      "MyKad atau MyKid.",
      "Sijil kelahiran yang dikeluarkan oleh JPN.",

      "Dokumen sokongan anak angkat, jika berkenaan:",
      "MyKad atau MyKid.",
      "Sijil pendaftaran pengangkatan yang dikeluarkan oleh JPN."
    ],

    applicationProcedures: [
      "Layari portal rasmi permohonan STR atau dapatkan borang permohonan fizikal yang berkenaan.",
      "Berikan maklumat pemohon.",
      "Berikan maklumat pasangan, jika berkenaan.",
      "Berikan maklumat anak, jika berkenaan.",
      "Sediakan dokumen sokongan yang berkaitan.",
      "Berikan maklumat waris.",
      "Semak dan hantar permohonan."
    ],

    applicationPeriod: "Permohonan STR 2026 dibuka sepanjang tahun bermula 13 Oktober 2025. Permohonan dinilai secara berfasa.",

    notes: [
      "Jumlah bantuan bergantung pada kategori penerima yang diluluskan, pendapatan dan bilangan anak yang layak.",
      "Bayaran STR disalurkan secara berfasa. Bayaran bagi fasa sebelum permohonan diluluskan tidak termasuk.",
      "Bayaran tunai STR yang berkenaan boleh dikreditkan ke akaun bank berdaftar atau dituntut melalui Bank Simpanan Nasional (BSN).",
      "Penerima kategori bujang yang layak menerima bantuan melalui SARA dan bukannya kaedah bayaran tunai STR biasa.",
      "Panduan rasmi permohonan STR dalam talian menetapkan format dokumen PDF, JPG, JPEG dan PNG dengan saiz kurang daripada 3 MB bagi setiap fail.",
      "Rujuk portal rasmi STR untuk mendapatkan tarikh pemprosesan fasa dan syarat permohonan terkini."
    ]
  }
};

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
  },

  content
};

export default programs;
