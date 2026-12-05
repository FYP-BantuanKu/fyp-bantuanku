import { createAdminClient } from "../_shared/supabase.ts";

const UNAVAILABLE_RETRY_SECONDS = 30;
const MAX_QUOTA_RETRY_SECONDS = 60;

type DocumentAccessProvider = "str" | "jkm";

type DocumentAccessRateLimitReason =
    | "provider_minute_limit"
    | "rate_limiter_unavailable";

export type DocumentAccessRateLimitResult =
    | {
  allowed: true;
  reason: null;
  retryAfterSeconds: 0;
  retryAvailableAt: null;
}
    | {
  allowed: false;
  reason: DocumentAccessRateLimitReason;
  retryAfterSeconds: number;
  retryAvailableAt: string;
};

// Reject requests when quota verification is unavailable
function unavailableResult(): DocumentAccessRateLimitResult {
  return {
    allowed: false,
    reason: "rate_limiter_unavailable",
    retryAfterSeconds: UNAVAILABLE_RETRY_SECONDS,
    retryAvailableAt: new Date(
        Date.now() + UNAVAILABLE_RETRY_SECONDS * 1000
    ).toISOString(),
  };
}

// Validate the quota reservation response
function validateQuotaResponse(
    value: unknown
): DocumentAccessRateLimitResult | null {
  if (
      typeof value !== "object" ||
      value === null ||
      Array.isArray(value)
  ) {
    return null;
  }

  const row = value as Record<string, unknown>;

  if (row.allowed === true) {
    if (
        row.reason !== null ||
        row.retry_after_seconds !== 0 ||
        row.retry_available_at !== null
    ) {
      return null;
    }

    return {
      allowed: true,
      reason: null,
      retryAfterSeconds: 0,
      retryAvailableAt: null,
    };
  }

  if (
      row.allowed !== false ||
      row.reason !== "provider_minute_limit" ||
      typeof row.retry_after_seconds !== "number" ||
      !Number.isSafeInteger(row.retry_after_seconds) ||
      row.retry_after_seconds <= 0 ||
      row.retry_after_seconds > MAX_QUOTA_RETRY_SECONDS ||
      typeof row.retry_available_at !== "string" ||
      !Number.isFinite(Date.parse(row.retry_available_at))
  ) {
    return null;
  }

  return {
    allowed: false,
    reason: "provider_minute_limit",
    retryAfterSeconds: row.retry_after_seconds,
    retryAvailableAt: row.retry_available_at,
  };
}

// Reserve provider quota before granting document access
export async function consumeDocumentAccessQuota(
    provider: DocumentAccessProvider
): Promise<DocumentAccessRateLimitResult> {
  try {
    const supabase = createAdminClient();

    const { data, error } = await supabase.rpc(
        "consume_document_access_quota",
        {
          p_provider: provider,
        }
    );

    if (error) {
      console.warn(
          "[Document Access] Quota reservation failed"
      );

      return unavailableResult();
    }

    if (!Array.isArray(data) || data.length !== 1) {
      console.warn(
          "[Document Access] Invalid quota response"
      );

      return unavailableResult();
    }

    const result = validateQuotaResponse(data[0]);

    if (!result) {
      console.warn(
          "[Document Access] Invalid quota result"
      );

      return unavailableResult();
    }

    return result;

  } catch {
    console.warn(
        "[Document Access] Rate limiter unavailable"
    );

    return unavailableResult();
  }
}
