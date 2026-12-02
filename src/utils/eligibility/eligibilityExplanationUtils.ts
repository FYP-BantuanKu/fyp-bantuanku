import type {
  ApplicantEligibilityAssessment,
} from "../../services/eligibility/eligibility";

import type {
  EligibilityConditionResult,
} from "../../types/eligibility";

import type {
  EligibilityExplanation,
  EligibilityExplanationRequest,
  EligibilityExplanationRateLimit,
  EligibilityExplanationRateLimitReason,
} from "../../types/eligibilityExplanation";

import type {
  SupportedLanguage,
} from "../../i18n/types";

import {
  ELIGIBILITY_EXPLANATION_CACHE_VERSION,
  ELIGIBILITY_EXPLANATION_MAX_ITEMS,
  ELIGIBILITY_EXPLANATION_MAX_DESCRIPTION_LENGTH,
  ELIGIBILITY_EXPLANATION_MAX_LENGTH,
  ELIGIBILITY_EXPLANATION_MAX_NEXT_STEPS,
  ELIGIBILITY_EXPLANATION_MAX_STEP_LENGTH,
} from "../../constants/eligibility/eligibilityExplanation";

const RATE_LIMIT_REASONS: readonly EligibilityExplanationRateLimitReason[] = [
  "global_minute_limit",
  "global_daily_limit",
  "user_minute_limit",
  "user_hourly_limit",
  "user_daily_limit",
  "rate_limiter_unavailable",
];

// Normalize assessment descriptions
function normalizeDescriptions(
    descriptions: string[]
): string[] {
  return [
    ...new Set(
        descriptions
            .map(description => description.trim())
            .filter(Boolean)
            .map(description =>
                description.slice(
                    0,
                    ELIGIBILITY_EXPLANATION_MAX_DESCRIPTION_LENGTH
                )
            )
    ),
  ].slice(0, ELIGIBILITY_EXPLANATION_MAX_ITEMS);
}

function uniqueDescriptions(
    conditions: EligibilityConditionResult[]
): string[] {
  return normalizeDescriptions(
      conditions.map(condition => condition.description)
  );
}

// Build the explanation request
export function buildExplanationRequest(
    assessment: ApplicantEligibilityAssessment,
    language: SupportedLanguage
): EligibilityExplanationRequest {
  const { programCode, rules, result } = assessment;

  const matchedRuleIds = new Set(result.matchedRuleIds);

  const matchedRules = rules
      .filter(rule => matchedRuleIds.has(rule.id))
      .map(rule => rule.name);

  const missingInformation = result.missingInformation.map(
      condition => {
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
    language,

    matchedRules: normalizeDescriptions(matchedRules),

    matchedConditions: uniqueDescriptions(
        result.matchedConditions
    ),

    unmetConditions: uniqueDescriptions(
        result.unmetConditions
    ),

    missingInformation: normalizeDescriptions(
        missingInformation
    ),

    manualVerification: normalizeDescriptions(
        result.manualVerification
    ),
  };
}

// Build a stable cache key
export function buildExplanationCacheKey(
    userId: string,
    assessment: ApplicantEligibilityAssessment,
    request: EligibilityExplanationRequest
): string {
  return JSON.stringify({
    cacheVersion: ELIGIBILITY_EXPLANATION_CACHE_VERSION,
    userId,
    programCode: request.programCode,
    criteriaVersion: assessment.criteriaVersion,
    status: request.status,
    language: request.language,

    matchedRules: [...request.matchedRules].sort(),

    matchedConditions: [
      ...request.matchedConditions,
    ].sort(),

    unmetConditions: [
      ...request.unmetConditions,
    ].sort(),

    missingInformation: [
      ...request.missingInformation,
    ].sort(),

    manualVerification: [
      ...request.manualVerification,
    ].sort(),
  });
}

// Validate rate limiting metadata
function isValidRateLimit(
    value: unknown
): value is EligibilityExplanationRateLimit {
  if (
      !value ||
      typeof value !== "object" ||
      Array.isArray(value)
  ) {
    return false;
  }

  const rateLimit = value as Record<string, unknown>;

  return (
      typeof rateLimit.reason === "string" &&
      RATE_LIMIT_REASONS.includes(
          rateLimit.reason as EligibilityExplanationRateLimitReason
      ) &&

      typeof rateLimit.retryAfterSeconds === "number" &&
      Number.isInteger(rateLimit.retryAfterSeconds) &&
      rateLimit.retryAfterSeconds > 0 &&

      typeof rateLimit.retryAvailableAt === "string" &&
      Number.isFinite(
          Date.parse(rateLimit.retryAvailableAt)
      )
  );
}

// Validate the explanation response
export function isValidExplanation(
    value: unknown
): value is EligibilityExplanation {
  if (
      !value ||
      typeof value !== "object" ||
      Array.isArray(value)
  ) {
    return false;
  }

  const explanation = value as Record<string, unknown>;

  return (
      typeof explanation.explanation === "string" &&
      explanation.explanation.trim().length > 0 &&
      explanation.explanation.length <=
      ELIGIBILITY_EXPLANATION_MAX_LENGTH &&

      Array.isArray(explanation.nextSteps) &&
      explanation.nextSteps.length > 0 &&
      explanation.nextSteps.length <=
      ELIGIBILITY_EXPLANATION_MAX_NEXT_STEPS &&

      explanation.nextSteps.every(
          step =>
              typeof step === "string" &&
              step.trim().length > 0 &&
              step.length <=
              ELIGIBILITY_EXPLANATION_MAX_STEP_LENGTH
      ) &&

      (
          explanation.source === "ai" ||
          explanation.source === "fallback"
      ) &&

      (
          explanation.rateLimit === undefined ||
          (
              explanation.source === "fallback" &&
              isValidRateLimit(explanation.rateLimit)
          )
      )
  );
}
