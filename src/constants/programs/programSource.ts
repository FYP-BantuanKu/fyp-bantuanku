import type { SupportedProgramCode } from "../../services/eligibility/eligibility";
import type { ProgramSource } from "../../types/programs";

// Reference sources for supported aid programs
export const PROGRAM_SOURCES: Record<
    SupportedProgramCode,
    ProgramSource[]
> = {
  BA: [
    {
      name: "MyGovernment - Bantuan Am Persekutuan",
      url: "https://www.malaysia.gov.my/en/personas/keluarga-berpendapatan-rendah/mendapatkan-bantuan-asas/bantuan-am-persekutuan-ba"
    },
    {
      name: "eBantuanJKM",
      url: "https://ebantuanjkm.jkm.gov.my/spbk/login.jsp"
    },
    {
      name: "DOSM - Poverty in Malaysia 2024",
      url: "https://www.dosm.gov.my/portal-main/release-content/poverty-in-malaysia-2024"
    },
    {
      name: "JKM - Financial Assistance Procedures",
      url: "https://www.jkm.gov.my/jkm/uploads/files/Bahagian%20Kawalan%20Standard/Prosedur%20Perkhidmatan%20Bantuan%20Kewangan%20.pdf"
    }
  ],

  BAT: [
    {
      name: "MyGovernment - BAT Application",
      url: "https://www.malaysia.gov.my/en/digital-services/permohonan-bantuan-alat-sokongan-alat-tiruan-bat"
    },
    {
      name: "MyGovernment - BAT Information",
      url: "https://www.malaysia.gov.my/en/topics/bantuan-alat-sokongan-alat-tiruan-bat"
    },
    {
      name: "eBantuanJKM",
      url: "https://ebantuanjkm.jkm.gov.my/spbk/login.jsp"
    },
    {
      name: "KPWKM - Client Charter",
      url: "https://kpwkm.gov.my/portal-main/article?id=piagam-pelanggan"
    }
  ],

  BPT: [
    {
      name: "PUTERA35 - BPT",
      url: "https://putera35.ekonomi.gov.my/program/bantuan-penjagaan-oku-terlantar-pesakit-kronik-terlantar-bpt/"
    },
    {
      name: "Ihsan MADANI - BPT",
      url: "https://ihsanmadani.gov.my/inisiatif/pendapatan/bantuan-penjagaan-oku-terlantar-pesakit-kronik-terlantar-pesakit-kronik-tidak"
    },
    {
      name: "Manfaat - BPT",
      url: "https://manfaat.mof.gov.my/b2026/individu/bpt"
    },
    {
      name: "MyGovernment - BPT Information",
      url: "https://www.malaysia.gov.my/en/personas/oku/panduan-penjagaan-dan-bantuan-kesihatan-oku/bantuan-penjagaan-oku-terlantar-pesakit-kronik-terlantar-bpt"
    },
    {
      name: "MyGovernment - BPT Application",
      url: "https://www.malaysia.gov.my/my/digital-services/permohonan-bantuan-penjagaan-oku-terlantar-bpt"
    },
    {
      name: "eBantuanJKM",
      url: "https://ebantuanjkm.jkm.gov.my/spbk/login.jsp"
    }
  ],

  BWE: [
    {
      name: "MyGovernment - Bantuan Warga Emas",
      url: "https://www.malaysia.gov.my/en/personas/keluarga-berpendapatan-rendah/mendapatkan-bantuan-asas/bantuan-warga-emas-bwe"
    },
    {
      name: "JKM - Monthly Assistance",
      url: "https://www.jkm.gov.my/main/article/bantuan-bulanan"
    },
    {
      name: "eBantuanJKM - Application Guide",
      url: "https://ebantuanjkm.jkm.gov.my/spbk/Awam/BorangPermohonan_Panduan.jsp"
    },
    {
      name: "eBantuanJKM",
      url: "https://ebantuanjkm.jkm.gov.my/spbk/login.jsp"
    },
    {
      name: "JKM - Financial Assistance Procedures",
      url: "https://www.jkm.gov.my/jkm/uploads/files/Bahagian%20Kawalan%20Standard/Prosedur%20Perkhidmatan%20Bantuan%20Kewangan%20.pdf"
    },
    {
      name: "DOSM - Poverty in Malaysia 2024",
      url: "https://www.dosm.gov.my/portal-main/release-content/poverty-in-malaysia-2024"
    },
    {
      name: "Parliament of Malaysia - 21 January 2026",
      url: "https://www.parlimen.gov.my/files/hindex/pdf/DR-21012026.pdf"
    }
  ],

  STR: [
    {
      name: "MyGovernment - Sumbangan Tunai Rahmah",
      url: "https://www.malaysia.gov.my/en/personas/low-income-families/mendapatkan-bantuan-asas/rahmah-cash-contribution-str"
    },
    {
      name: "LHDNM - STR 2026 Brochure",
      url: "https://bantuantunai.hasil.gov.my/FAQ/RISALAH%20STR%202026.pdf"
    },
    {
      name: "LHDNM - STR 2026 Application Guide",
      url: "https://bantuantunai.hasil.gov.my/Panduan%20Pengguna/PanduanPenggunaSTR2026_PermohonanBaharu.pdf"
    },
    {
      name: "LHDNM - STR 2026 Application FAQ",
      url: "https://bantuantunai.hasil.gov.my/FAQ/FAQ%20PERMOHONAN%20STR%202026.pdf"
    },
    {
      name: "LHDNM - STR 2026 Payment FAQ",
      url: "https://bantuantunai.hasil.gov.my/FAQ/FAQ%20PEMBAYARAN%20STR%202026.pdf"
    }
  ]
};
