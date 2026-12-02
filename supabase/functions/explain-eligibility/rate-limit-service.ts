import { createAdminClient } from "../_shared/supabase.ts";

const RATE_LIMIT_REASONS = [
    "global_minute_limit",
    "global_daily_limit",
    "user_minute_limit",
    "user_hourly_limit",
    "user_daily_limit",
] as const;

const UNAVAILABLE_RETRY_SECONDS = 30;

type RateLimitReason = typeof RATE_LIMIT_REASONS[number];

export type ExplanationQuotaResult =
  | {
    allowed: true;
    reason: null;
    retryAfterSeconds: 0;
    retryAvailableAt: null;
    }
  | {
    allowed: false;
    reason: RateLimitReason | "rate_limiter_unavailable";
    retryAfterSeconds: number;
    retryAvailableAt: string;
    };

// Validate the rate limit reason
function isRateLimitReason(
    value: unknown
): value is RateLimitReason {
  return (
      typeof value === "string" && RATE_LIMIT_REASONS.includes(value as RateLimitReason)
  );
}

// Build a fail-closed quota result
function buildUnavailableResult(): ExplanationQuotaResult {
  return {
    allowed: false,
    reason: "rate_limiter_unavailable",
    retryAfterSeconds: UNAVAILABLE_RETRY_SECONDS,
    retryAvailableAt: new Date(
        Date.now() + UNAVAILABLE_RETRY_SECONDS * 1000
    ).toISOString(),
  };
}

// Validate the db quota response
function validateQuotaResponse(
    value: unknown
): ExplanationQuotaResult {
  if (
      !value ||
      typeof value !== "object" ||
      Array.isArray(value)
  ) {
    throw new Error("Invalid quota response");
  }

  const result = value as Record<string, unknown>;

  if (result.allowed === true) {
    if (
        result.reason !== null ||
        result.retry_after_seconds !== 0 ||
        result.retry_available_at !== null
    ) {
      throw new Error("Invalid allowed quota response");
    }

    return {
      allowed: true,
      reason: null,
      retryAfterSeconds: 0,
      retryAvailableAt: null,
    };
  }

  if (
      result.allowed !== false ||
      !isRateLimitReason(result.reason) ||
      typeof result.retry_after_seconds !== "number" ||
      !Number.isInteger(result.retry_after_seconds) ||
      result.retry_after_seconds <= 0 ||
      typeof result.retry_available_at !== "string" ||
      !Number.isFinite(Date.parse(result.retry_available_at))
  ) {
    throw new Error("Invalid denied quota response");
  }

  return {
    allowed: false,
    reason: result.reason,
    retryAfterSeconds: result.retry_after_seconds,
    retryAvailableAt: new Date(
        result.retry_available_at
    ).toISOString(),
  };
}

// Reserve quota before generating an AI explanation
export async function consumeExplanationQuota(
    userId: string
): Promise<ExplanationQuotaResult> {
  try {
    const supabase = createAdminClient();

    const { data, error } = await supabase
        .rpc("consume_eligibility_explanation_quota", {
          p_user_id: userId,
        });

    if (error) {
      throw new Error(
          `Quota reservation failed: ${error.message}`
      );
    }

    if (!Array.isArray(data) || data.length !== 1) {
      throw new Error("Invalid quota reservation response");
    }

    return validateQuotaResponse(data[0]);
  } catch (error) {
    console.warn(
        "[Eligibility Explanation] Rater limiter unavailable:",
        error instanceof Error
            ? error.message
            : "Unknown error"
    );

    return buildUnavailableResult();
  }
}
