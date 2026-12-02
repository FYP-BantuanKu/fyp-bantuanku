import {
  describe,
  it,
  expect,
} from "@jest/globals";

import {
  generateFallbackExplanation,
} from "../../../../supabase/functions/_shared/eligibilityFallback";

import {
  isValidExplanation,
} from "../../../../src/utils/eligibility/eligibilityExplanationUtils";

import {
  ELIGIBILITY_EXPLANATION_MAX_LENGTH,
  ELIGIBILITY_EXPLANATION_MAX_NEXT_STEPS,
  ELIGIBILITY_EXPLANATION_MAX_STEP_LENGTH,
} from "../../../../src/constants/eligibility/eligibilityExplanation";

import type {
  EligibilityStatus,
} from "../../../../src/types/eligibility";

import type {
  SupportedLanguage,
} from "../../../../src/i18n/types";

// Test constants
const STATUSES: EligibilityStatus[] = [
  "potentially_eligible",
  "potentially_ineligible",
  "insufficient_information",
  "manual_verification",
];

const LANGUAGES: SupportedLanguage[] = [
  "en",
  "ms",
  "zh",
];

// Generate all status and language combinations
const TEST_CASES = LANGUAGES.flatMap(language =>
    STATUSES.map(status => ({
      language,
      status,
    }))
);

// Expected localized content
const EXPECTED_CONTENT: Record<
    SupportedLanguage,
    Record<
        EligibilityStatus,
        {
          explanation: string;
          firstStep: string;
          stepCount: number;
        }
    >
> = {
  en: {
    potentially_eligible: {
      explanation:
          "Based on the available information, you appear to meet " +
          "the preliminary eligibility criteria for this assistance " +
          "programme. This does not guarantee final approval.",
      firstStep:
          "Review the official application requirements.",
      stepCount: 2,
    },

    potentially_ineligible: {
      explanation:
          "Your current information does not match the assessed " +
          "preliminary eligibility criteria for this assistance programme.",
      firstStep:
          "Review your profile and eligibility information.",
      stepCount: 2,
    },

    insufficient_information: {
      explanation:
          "There is insufficient information to determine your " +
          "preliminary eligibility. Some information may require " +
          "additional assessment or system updates.",
      firstStep:
          "Review the missing information in your assessment.",
      stepCount: 3,
    },

    manual_verification: {
      explanation:
          "Your preliminary eligibility requires further verification " +
          "by the relevant government agency.",
      firstStep:
          "Review the verification requirements.",
      stepCount: 2,
    },
  },

  ms: {
    potentially_eligible: {
      explanation:
          "Berdasarkan maklumat yang tersedia, anda berpotensi " +
          "memenuhi syarat kelayakan awal bagi program bantuan ini. " +
          "Walau bagaimanapun, kelulusan akhir tidak dijamin.",
      firstStep:
          "Semak syarat permohonan rasmi.",
      stepCount: 2,
    },

    potentially_ineligible: {
      explanation:
          "Maklumat semasa anda tidak memenuhi kriteria kelayakan " +
          "awal yang dinilai bagi program bantuan ini.",
      firstStep:
          "Semak profil dan maklumat kelayakan anda.",
      stepCount: 2,
    },

    insufficient_information: {
      explanation:
          "Maklumat yang tersedia tidak mencukupi untuk menentukan " +
          "kelayakan awal anda. Sesetengah maklumat mungkin memerlukan " +
          "penilaian tambahan atau kemas kini sistem.",
      firstStep:
          "Semak maklumat yang belum lengkap dalam penilaian anda.",
      stepCount: 3,
    },

    manual_verification: {
      explanation:
          "Kelayakan awal anda memerlukan pengesahan lanjut " +
          "oleh agensi kerajaan yang berkaitan.",
      firstStep:
          "Semak keperluan pengesahan.",
      stepCount: 2,
    },
  },

  zh: {
    potentially_eligible: {
      explanation:
          "根据目前提供的资料，您可能符合此援助计划的初步申请资格。" +
          "但这并不代表您的申请一定会获得批准。",
      firstStep:
          "查阅官方申请条件。",
      stepCount: 2,
    },

    potentially_ineligible: {
      explanation:
          "根据目前的评估结果，您现有的资料不符合此援助计划" +
          "所评估的初步申请资格。",
      firstStep:
          "检查您的个人资料及资格评估信息。",
      stepCount: 2,
    },

    insufficient_information: {
      explanation:
          "目前的资料不足以确定您的初步申请资格。" +
          "部分信息可能需要进一步评估或系统更新。",
      firstStep:
          "查看评估结果中缺少的信息。",
      stepCount: 3,
    },

    manual_verification: {
      explanation:
          "您的初步申请资格需要由相关政府机构进行进一步审核。",
      firstStep:
          "查看相关审核要求。",
      stepCount: 2,
    },
  },
};

describe("Shared Eligibility Fallback", () => {
  describe("generateFallbackExplanation", () => {
    // Localized content
    it.each(TEST_CASES)(
        "should generate the correct $language explanation for $status",
        ({ language, status }) => {
          const result = generateFallbackExplanation(
              status,
              language
          );

          const expected =
              EXPECTED_CONTENT[language][status];

          expect(result.explanation).toBe(
              expected.explanation
          );

          expect(result.nextSteps[0]).toBe(
              expected.firstStep
          );

          expect(result.nextSteps).toHaveLength(
              expected.stepCount
          );

          expect(result.source).toBe("fallback");
        }
    );

    // Response structure
    it.each(TEST_CASES)(
        "should return a valid $language response for $status",
        ({ language, status }) => {
          const result = generateFallbackExplanation(
              status,
              language
          );

          expect(isValidExplanation(result)).toBe(true);

          expect(Object.keys(result).sort()).toEqual([
            "explanation",
            "nextSteps",
            "source",
          ]);
        }
    );

    // Explanation validation
    it.each(TEST_CASES)(
        "should return a non-empty $language explanation for $status",
        ({ language, status }) => {
          const result = generateFallbackExplanation(
              status,
              language
          );

          expect(typeof result.explanation).toBe(
              "string"
          );

          expect(
              result.explanation.trim().length
          ).toBeGreaterThan(0);

          expect(
              result.explanation.length
          ).toBeLessThanOrEqual(
              ELIGIBILITY_EXPLANATION_MAX_LENGTH
          );
        }
    );

    // Next step validation
    it.each(TEST_CASES)(
        "should return valid $language next steps for $status",
        ({ language, status }) => {
          const result = generateFallbackExplanation(
              status,
              language
          );

          expect(
              Array.isArray(result.nextSteps)
          ).toBe(true);

          expect(
              result.nextSteps.length
          ).toBeGreaterThan(0);

          expect(
              result.nextSteps.length
          ).toBeLessThanOrEqual(
              ELIGIBILITY_EXPLANATION_MAX_NEXT_STEPS
          );

          for (const step of result.nextSteps) {
            expect(typeof step).toBe("string");

            expect(
                step.trim().length
            ).toBeGreaterThan(0);

            expect(
                step.length
            ).toBeLessThanOrEqual(
                ELIGIBILITY_EXPLANATION_MAX_STEP_LENGTH
            );
          }

          expect(
              new Set(result.nextSteps).size
          ).toBe(result.nextSteps.length);
        }
    );

    // Deterministic responses
    it.each(TEST_CASES)(
        "should return consistent $language content for $status",
        ({ language, status }) => {
          const firstResult =
              generateFallbackExplanation(
                  status,
                  language
              );

          const secondResult =
              generateFallbackExplanation(
                  status,
                  language
              );

          expect(secondResult).toEqual(firstResult);
        }
    );

    // Status isolation
    it.each(LANGUAGES)(
        "should return different explanations for each status in %s",
        language => {
          const explanations = STATUSES.map(status =>
              generateFallbackExplanation(
                  status,
                  language
              ).explanation
          );

          expect(
              new Set(explanations).size
          ).toBe(STATUSES.length);
        }
    );

    // Language isolation
    it.each(STATUSES)(
        "should return different localized explanations for %s",
        status => {
          const explanations = LANGUAGES.map(language =>
              generateFallbackExplanation(
                  status,
                  language
              ).explanation
          );

          expect(
              new Set(explanations).size
          ).toBe(LANGUAGES.length);
        }
    );

    // Template protection
    it.each(TEST_CASES)(
        "should return independent $language objects for $status",
        ({ language, status }) => {
          const firstResult =
              generateFallbackExplanation(
                  status,
                  language
              );

          const secondResult =
              generateFallbackExplanation(
                  status,
                  language
              );

          expect(firstResult).not.toBe(
              secondResult
          );

          expect(firstResult.nextSteps).not.toBe(
              secondResult.nextSteps
          );
        }
    );

    it.each(TEST_CASES)(
        "should protect the $language fallback template for $status",
        ({ language, status }) => {
          const originalResult =
              generateFallbackExplanation(
                  status,
                  language
              );

          const modifiedResult =
              generateFallbackExplanation(
                  status,
                  language
              );

          modifiedResult.explanation =
              "Modified explanation.";

          modifiedResult.nextSteps[0] =
              "Modified next step.";

          modifiedResult.nextSteps.push(
              "Additional next step."
          );

          const newResult =
              generateFallbackExplanation(
                  status,
                  language
              );

          expect(newResult).toEqual(
              originalResult
          );

          expect(newResult.explanation).not.toBe(
              modifiedResult.explanation
          );

          expect(newResult.nextSteps).not.toContain(
              "Modified next step."
          );

          expect(newResult.nextSteps).not.toContain(
              "Additional next step."
          );
        }
    );

    // Preliminary eligibility guidance
    it("should not guarantee final approval in English", () => {
      const result = generateFallbackExplanation(
          "potentially_eligible",
          "en"
      );

      expect(result.explanation).toContain(
          "This does not guarantee final approval."
      );
    });

    it("should not guarantee final approval in Malay", () => {
      const result = generateFallbackExplanation(
          "potentially_eligible",
          "ms"
      );

      expect(result.explanation).toContain(
          "kelulusan akhir tidak dijamin."
      );
    });

    it("should not guarantee final approval in Chinese", () => {
      const result = generateFallbackExplanation(
          "potentially_eligible",
          "zh"
      );

      expect(result.explanation).toContain(
          "但这并不代表您的申请一定会获得批准。"
      );
    });

    // Missing information guidance
    it("should acknowledge possible system updates in English", () => {
      const result = generateFallbackExplanation(
          "insufficient_information",
          "en"
      );

      expect(result.explanation).toContain(
          "additional assessment or system updates"
      );

      expect(result.nextSteps).toContain(
          "Contact support if the missing information cannot be provided."
      );
    });

    it("should acknowledge possible system updates in Malay", () => {
      const result = generateFallbackExplanation(
          "insufficient_information",
          "ms"
      );

      expect(result.explanation).toContain(
          "penilaian tambahan atau kemas kini sistem"
      );

      expect(result.nextSteps).toContain(
          "Hubungi pihak sokongan jika maklumat tersebut tidak dapat diberikan."
      );
    });

    it("should acknowledge possible system updates in Chinese", () => {
      const result = generateFallbackExplanation(
          "insufficient_information",
          "zh"
      );

      expect(result.explanation).toContain(
          "部分信息可能需要进一步评估或系统更新。"
      );

      expect(result.nextSteps).toContain(
          "如无法提供相关信息，请联系支持人员。"
      );
    });

    // Manual verification guidance
    it("should direct English users to the relevant agency for verification", () => {
      const result = generateFallbackExplanation(
          "manual_verification",
          "en"
      );

      expect(result.explanation).toContain(
          "relevant government agency"
      );

      expect(result.nextSteps).toContain(
          "Contact the relevant agency for further assessment."
      );
    });

    it("should direct Malay users to the relevant agency for verification", () => {
      const result = generateFallbackExplanation(
          "manual_verification",
          "ms"
      );

      expect(result.explanation).toContain(
          "agensi kerajaan yang berkaitan"
      );

      expect(result.nextSteps).toContain(
          "Hubungi agensi berkaitan untuk penilaian lanjut."
      );
    });

    it("should direct Chinese users to the relevant agency for verification", () => {
      const result = generateFallbackExplanation(
          "manual_verification",
          "zh"
      );

      expect(result.explanation).toContain(
          "相关政府机构"
      );

      expect(result.nextSteps).toContain(
          "联系相关政府机构进行进一步评估。"
      );
    });
  });
});
