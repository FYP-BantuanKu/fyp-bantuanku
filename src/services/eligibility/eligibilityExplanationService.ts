import type {
  ApplicantEligibilityAssessment,
} from "./eligibility";

import type {
  EligibilityConditionResult,
} from "../../types/eligibility";

import type {
  EligibilityExplanation,
  EligibilityExplanationRequest,
  EligibilityExplanationResponse,
} from "../../types/eligibilityExplanation";

import { supabase} from "../../lib/supabase";

function uniqueDescriptions(
    conditions: EligibilityConditionResult[]
): string[] {
  return [
    ...new Set(
        conditions
            .map((condition) => condition.description.trim())
            .filter(Boolean)
    ),
  ].map((description) => description.slice(0, 500))
      .slice(0, 100);
}

function buildExplanationRequest(
    assessment: ApplicantEligibilityAssessment
): EligibilityExplanationRequest {
  const { programCode, rules, result } = assessment;

  const matchedRuleIds = new Set(result.matchedRuleIds);

  const matchedRules = rules
      .filter((rule) => matchedRuleIds.has(rule.id))
      .map((rule) => rule.name.trim())
      .filter(Boolean);

  const missingInformation = result.missingInformation.map(
      (condition) => {
        switch (condition.reason) {
          case "missing_threshold":
            return `System threshold unavailable: ${condition.description}`;

          case "cannot_evaluate":
            return `Unable to evaluate: ${condition.description}`;

          default:
            return `Missing information: ${condition.description}`;
        }
      }
  );

  return {
    programCode,
    status: result.status,

    matchedRules: [...new Set(matchedRules)]
        .map((name) => name.slice(0, 500))
        .slice(0, 100),

    matchedConditions: uniqueDescriptions(
        result.matchedConditions
    ),

    unmetConditions: uniqueDescriptions(
        result.unmetConditions
    ),

    missingInformation: [...new Set(missingInformation)]
        .map((description) => description.slice(0, 500))
        .slice(0, 100),

    manualVerification: [
      ...new Set(result.manualVerification),
    ].map((description) => description.slice(0, 500))
        .slice(0, 100),
  };
}

function generateFallbackExplanation(
    assessment: ApplicantEligibilityAssessment
): EligibilityExplanation {
  switch (assessment.result.status) {
    case "potentially_eligible":
      return {
        explanation:
            "Based on the available information, you appear " +
            "to meet the preliminary eligibility criteria. " +
            "This does not guarantee final approval.",

        nextSteps: [
          "Review the official application requirements.",
          "Ensure your application information is accurate.",
        ],

        source: "fallback",
      };

    case "potentially_ineligible":
      return {
        explanation:
            "Your current information does not match the " +
            "assessed preliminary eligibility criteria.",

        nextSteps: [
          "Review your profile and eligibility information.",
          "Contact the relevant agency for clarification.",
        ],

        source: "fallback",
      };

    case "insufficient_information":
      return {
        explanation:
            "There is insufficient information to determine " +
            "your preliminary eligibility. Some information " +
            "may require additional assessment or system updates.",

        nextSteps: [
          "Review the missing information.",
          "Update your information where applicable.",
          "Check your eligibility again.",
        ],

        source: "fallback",
      };

    case "manual_verification":
      return {
        explanation:
            "Your preliminary eligibility requires further " +
            "verification by the relevant government agency.",

        nextSteps: [
          "Review the verification requirements.",
          "Contact the relevant agency for further assessment.",
        ],

        source: "fallback",
      };
  }
}

export async function getEligibilityExplanation(
    assessment: ApplicantEligibilityAssessment
): Promise<EligibilityExplanation> {
  try {
    const request = buildExplanationRequest(assessment);

    const { data, error } =
        await supabase.functions.invoke<
            EligibilityExplanationResponse
        >("explain-eligibility", {
          body: request,
        });

    if (error) {
      if (__DEV__) {
        console.warn(
            "[Eligibility Explanation] Edge Function failed:",
            error.message
        );
      }

      return generateFallbackExplanation(assessment);
    }

    if (
        !data?.success ||
        !data.data ||
        typeof data.data.explanation !== "string" ||
        !data.data.explanation.trim() ||
        !Array.isArray(data.data.nextSteps) ||
        data.data.nextSteps.length === 0 ||
        data.data.nextSteps.length > 3 ||
        !data.data.nextSteps.every(
            (step) =>
                typeof step === "string" &&
                step.trim().length > 0
        ) ||
        (
            data.data.source !== "ai" &&
            data.data.source !== "fallback"
        )
    ) {
      if (__DEV__) {
        console.warn(
            "[Eligibility Explanation] Invalid response"
        );
      }

      return generateFallbackExplanation(assessment);
    }

    return data.data;
  } catch (error) {
    if (__DEV__) {
      console.warn(
          "[Eligibility Explanation] Using local fallback:",
          error instanceof Error
              ? error.message
              : "Unknown error"
      );
    }

    return generateFallbackExplanation(assessment);
  }
}
