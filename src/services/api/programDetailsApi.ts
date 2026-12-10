import type { SupportedLanguage } from "../../i18n/types";
import type { SupportedProgramCode } from "../eligibility/eligibility";
import type { ProgramDetails } from "../../types/programs";

import { isSupportedLanguage } from "../../i18n/language";
import {
  PROGRAM_DETAILS_TIMEOUT_MS,
} from "../../constants/programs/programDetails";

// Check whether a value is a non-array object
function isRecord(
    value: unknown
): value is Record<string, unknown> {
  return (
      typeof value === "object" &&
      value !== null &&
      !Array.isArray(value)
  );
}

// Validate non-empty text
function isNonEmptyString(
    value: unknown
): value is string {
  return (
      typeof value === "string" &&
      value.trim().length > 0
  );
}

// Validate program information lists
function isStringArray(
    value: unknown
): value is string[] {
  return (
      Array.isArray(value) &&
      value.every(isNonEmptyString)
  );
}

// Validate official website and reference URLs
function isHttpsUrl(value: unknown): boolean {
  if (!isNonEmptyString(value)) {
    return false;
  }

  try {
    const url = new URL(value);

    return (
        url.protocol === "https:" &&
        Boolean(url.hostname) &&
        !url.username &&
        !url.password
    );
  } catch {
    return false;
  }
}

// Validate the program details response
function isProgramDetailsResponse(
    value: unknown,
    programCode: SupportedProgramCode,
    language: SupportedLanguage,
    schemeYear?: number
): value is {
  success: true;
  data: ProgramDetails;
} {
  if (
      !isRecord(value) ||
      value.success !== true ||
      !isRecord(value.data)
  ) {
    return false;
  }

  const data = value.data;

  if (
      data.programCode !== programCode ||
      data.language !== language ||
      !isHttpsUrl(data.officialUrl) ||
      !isNonEmptyString(data.updatedAt) ||
      (
          data.lastReviewedAt !== null &&
          !isNonEmptyString(data.lastReviewedAt)
      )
  ) {
    return false;
  }

  // STR details must match the requested scheme year
  if (
      programCode === "STR" &&
      (
          !Number.isInteger(data.schemeYear) ||
          data.schemeYear !== schemeYear
      )
  ) {
    return false;
  }

  if (
      programCode !== "STR" &&
      data.schemeYear !== undefined
  ) {
    return false;
  }

  const content = data.content;

  if (!isRecord(content)) {
    return false;
  }

  if (
      !isNonEmptyString(content.description) ||
      !isNonEmptyString(content.benefitSummary) ||
      !isNonEmptyString(content.applicationPeriod) ||
      !isStringArray(content.eligibilityRequirements) ||
      !isStringArray(content.benefits) ||
      !isStringArray(content.requiredDocuments) ||
      !isStringArray(content.applicationProcedures) ||
      !isStringArray(content.notes)
  ) {
    return false;
  }

  return (
      Array.isArray(data.sources) &&
      data.sources.every((source) =>
          isRecord(source) &&
          isNonEmptyString(source.name) &&
          isHttpsUrl(source.url)
      )
  );
}

// Retrieve localized program details from a mock portal
export async function fetchProgramDetails(
    baseUrl: string,
    programCode: SupportedProgramCode,
    language: SupportedLanguage,
    schemeYear?: number
): Promise<ProgramDetails> {
  if (!isSupportedLanguage(language)) {
    throw new Error("Unsupported program details language");
  }

  if (
      programCode === "STR" &&
      (
          schemeYear === undefined ||
          !Number.isInteger(schemeYear) ||
          schemeYear < 2020
      )
  ) {
    throw new Error("Invalid STR scheme year");
  }

  const query = new URLSearchParams({
    language,
  });

  if (schemeYear !== undefined) {
    query.set("year", String(schemeYear));
  }

  const endpoint =
      `${baseUrl}/api/v1/programs/${programCode}/details?${query.toString()}`;

  const controller = new AbortController();

  let timedOut = false;

  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, PROGRAM_DETAILS_TIMEOUT_MS);

  try {
    const response = await fetch(endpoint, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(
          `Failed to retrieve ${programCode} program details (HTTP ${response.status})`
      );
    }

    let result: unknown;

    try {
      result = await response.json();
    } catch {
      throw new Error(
          `${programCode} API returned invalid JSON`
      );
    }

    if (
        !isProgramDetailsResponse(
            result,
            programCode,
            language,
            schemeYear
        )
    ) {
      throw new Error(
          `${programCode} API returned invalid program details`
      );
    }

    return result.data;
  } catch (error) {
    if (timedOut) {
      throw new Error(
          `${programCode} program details request timed out`
      );
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
}
