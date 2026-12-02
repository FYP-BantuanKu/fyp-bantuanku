import type {
  ApplicantEligibilityAssessment,
} from "../eligibility";

import type {
  EligibilityExplanation,
  EligibilityExplanationRequest,
  EligibilityExplanationResponse,
  EligibilityExplanationResult,
} from "../../../types/eligibilityExplanation";

import type {
  SupportedLanguage,
} from "../../../i18n/types";

import { supabase } from "../../../lib/supabase";

import {
  generateFallbackExplanation,
} from "../../../../supabase/functions/_shared/eligibilityFallback";

import {
  buildExplanationRequest,
  buildExplanationCacheKey,
  isValidExplanation,
} from "../../../utils/eligibility/eligibilityExplanationUtils";

import {
  buildUnavailableExplanationResult,
  resolveCachedExplanation,
} from "./eligibilityExplanationCache";

// Request an explanation from the Edge Function
async function requestExplanation(
    request: EligibilityExplanationRequest
): Promise<EligibilityExplanation> {
  const fallback = generateFallbackExplanation(
      request.status,
      request.language
  );

  try {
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

      return fallback;
    }

    if (
        !data?.success ||
        !isValidExplanation(data.data)
    ) {
      if (__DEV__) {
        console.warn(
            "[Eligibility Explanation] Invalid response"
        );
      }

      return fallback;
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

    return fallback;
  }
}

// Generate or reuse an eligibility explanation
export async function getEligibilityExplanation(
    assessment: ApplicantEligibilityAssessment,
    language: SupportedLanguage,
    retry = false
): Promise<EligibilityExplanationResult> {
  const fallback = generateFallbackExplanation(
      assessment.result.status,
      language
  );

  try {
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();

    if (error || !session?.user.id) {
      return buildUnavailableExplanationResult(
          fallback
      );
    }

    const userId = session.user.id;

    const request = buildExplanationRequest(
        assessment,
        language
    );

    const cacheKey = buildExplanationCacheKey(
        userId,
        assessment,
        request
    );

    return await resolveCachedExplanation(
        userId,
        cacheKey,
        fallback,
        () => requestExplanation(request),
        retry
    );
  } catch (error) {
    if (__DEV__) {
      console.warn(
          "[Eligibility Explanation] Unable to generate:",
          error instanceof Error
              ? error.message
              : "Unknown error"
      );
    }

    return buildUnavailableExplanationResult(
        fallback
    );
  }
}
