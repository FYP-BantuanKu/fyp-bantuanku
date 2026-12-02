type SupportedLanguage = "en" | "ms" | "zh";

type EligibilityStatus =
    | "potentially_eligible"
    | "potentially_ineligible"
    | "insufficient_information"
    | "manual_verification";

interface FallbackContent {
  explanation: string;
  nextSteps: string[];
}

interface FallbackExplanation extends FallbackContent {
  source: "fallback";
}

// Localized fallback content
const FALLBACK_CONTENT: Record<
    SupportedLanguage,
    Record<EligibilityStatus, FallbackContent>
> = {
  en: {
    potentially_eligible: {
      explanation:
          "Based on the available information, you appear to meet " +
          "the preliminary eligibility criteria for this assistance " +
          "programme. This does not guarantee final approval.",

      nextSteps: [
        "Review the official application requirements.",
        "Ensure your application information is accurate.",
      ],
    },

    potentially_ineligible: {
      explanation:
          "Your current information does not match the assessed " +
          "preliminary eligibility criteria for this assistance programme.",

      nextSteps: [
        "Review your profile and eligibility information.",
        "Contact the relevant agency if clarification is needed.",
      ],
    },

    insufficient_information: {
      explanation:
          "There is insufficient information to determine your " +
          "preliminary eligibility. Some information may require " +
          "additional assessment or system updates.",

      nextSteps: [
        "Review the missing information in your assessment.",
        "Update your information where applicable and check again.",
        "Contact support if the missing information cannot be provided.",
      ],
    },

    manual_verification: {
      explanation:
          "Your preliminary eligibility requires further verification " +
          "by the relevant government agency.",

      nextSteps: [
        "Review the verification requirements.",
        "Contact the relevant agency for further assessment.",
      ],
    },
  },

  ms: {
    potentially_eligible: {
      explanation:
          "Berdasarkan maklumat yang tersedia, anda berpotensi " +
          "memenuhi syarat kelayakan awal bagi program bantuan ini. " +
          "Walau bagaimanapun, kelulusan akhir tidak dijamin.",

      nextSteps: [
        "Semak syarat permohonan rasmi.",
        "Pastikan maklumat permohonan anda adalah tepat.",
      ],
    },

    potentially_ineligible: {
      explanation:
          "Maklumat semasa anda tidak memenuhi kriteria kelayakan " +
          "awal yang dinilai bagi program bantuan ini.",

      nextSteps: [
        "Semak profil dan maklumat kelayakan anda.",
        "Hubungi agensi berkaitan jika penjelasan lanjut diperlukan.",
      ],
    },

    insufficient_information: {
      explanation:
          "Maklumat yang tersedia tidak mencukupi untuk menentukan " +
          "kelayakan awal anda. Sesetengah maklumat mungkin memerlukan " +
          "penilaian tambahan atau kemas kini sistem.",

      nextSteps: [
        "Semak maklumat yang belum lengkap dalam penilaian anda.",
        "Kemas kini maklumat yang berkaitan dan semak semula kelayakan.",
        "Hubungi pihak sokongan jika maklumat tersebut tidak dapat diberikan.",
      ],
    },

    manual_verification: {
      explanation:
          "Kelayakan awal anda memerlukan pengesahan lanjut " +
          "oleh agensi kerajaan yang berkaitan.",

      nextSteps: [
        "Semak keperluan pengesahan.",
        "Hubungi agensi berkaitan untuk penilaian lanjut.",
      ],
    },
  },

  zh: {
    potentially_eligible: {
      explanation:
          "根据目前提供的资料，您可能符合此援助计划的初步申请资格。" +
          "但这并不代表您的申请一定会获得批准。",

      nextSteps: [
        "查阅官方申请条件。",
        "确保您的申请资料准确无误。",
      ],
    },

    potentially_ineligible: {
      explanation:
          "根据目前的评估结果，您现有的资料不符合此援助计划" +
          "所评估的初步申请资格。",

      nextSteps: [
        "检查您的个人资料及资格评估信息。",
        "如需进一步了解，请联系相关政府机构。",
      ],
    },

    insufficient_information: {
      explanation:
          "目前的资料不足以确定您的初步申请资格。" +
          "部分信息可能需要进一步评估或系统更新。",

      nextSteps: [
        "查看评估结果中缺少的信息。",
        "在适用的情况下更新资料，并重新检查资格。",
        "如无法提供相关信息，请联系支持人员。",
      ],
    },

    manual_verification: {
      explanation:
          "您的初步申请资格需要由相关政府机构进行进一步审核。",

      nextSteps: [
        "查看相关审核要求。",
        "联系相关政府机构进行进一步评估。",
      ],
    },
  },
};

// Generate a localized fallback explanation
export function generateFallbackExplanation(
    status: EligibilityStatus,
    language: SupportedLanguage
): FallbackExplanation {
  const content = FALLBACK_CONTENT[language][status];

  return {
    explanation: content.explanation,
    nextSteps: [...content.nextSteps],
    source: "fallback",
  };
}
