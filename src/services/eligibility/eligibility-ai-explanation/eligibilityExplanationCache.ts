import { supabase } from "../../../lib/supabase";

import type {
  EligibilityExplanation,
  EligibilityExplanationCacheEntry,
  EligibilityExplanationResult,
} from "../../../types/eligibilityExplanation";

import {
  ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS,
  ELIGIBILITY_EXPLANATION_RETRY_COOLDOWN_MS,
} from "../../../constants/eligibility/eligibilityExplanation";

const explanationCache = new Map<string, EligibilityExplanationCacheEntry>();

let activeUserId: string | null = null;

// Clear cached explanations
export function clearEligibilityExplanationCache(): void {
  explanationCache.clear();
  activeUserId = null;
}

// Synchronize the authenticated account
function synchronizeCacheUser(
    userId: string | null
): void {
  if (activeUserId !== userId) {
    explanationCache.clear();
    activeUserId = userId;
  }
}

// Clear cache when authentication changes
supabase.auth.onAuthStateChange((event, session) => {
  if (event === "SIGNED_OUT") {
    clearEligibilityExplanationCache();
    return;
  }

  synchronizeCacheUser(session?.user.id ?? null);
});

// Create an empty cache entry
function createCacheEntry(): EligibilityExplanationCacheEntry {
  return {
    explanation: null,
    attempts: 0,
    retryAvailableAt: null,
    pending: null,
  };
}

// Build the cached result
function buildExplanationResult(
    entry: EligibilityExplanationCacheEntry,
    fallback: EligibilityExplanation
): EligibilityExplanationResult {
  const explanation = entry.explanation ?? fallback;

  const remainingAttempts =
      explanation.source === "ai"
          ? 0
          : Math.max(
              0,
              ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS -
              entry.attempts
          );

  return {
    explanation,
    attempts: entry.attempts,
    remainingAttempts,

    retryAvailableAt:
        remainingAttempts > 0
            ? entry.retryAvailableAt
            : null,
  };
}

// Build an unavailable result
export function buildUnavailableExplanationResult(
    fallback: EligibilityExplanation
): EligibilityExplanationResult {
  return {
    explanation: fallback,
    attempts: 0,
    remainingAttempts: 0,
    retryAvailableAt: null,
  };
}

// Generate or reuse a cached explanation
export async function resolveCachedExplanation(
    userId: string,
    cacheKey: string,
    fallback: EligibilityExplanation,
    generate: () => Promise<EligibilityExplanation>,
    retry = false
): Promise<EligibilityExplanationResult> {
  if (activeUserId !== userId) {
    return buildUnavailableExplanationResult(fallback);
  }

  let entry = explanationCache.get(cacheKey);

  if (!entry) {
    entry = createCacheEntry();
    explanationCache.set(cacheKey, entry);
  }

  const cacheEntry = entry;

  // Reuse an in-flight request
  if (cacheEntry.pending) {
    return cacheEntry.pending;
  }

  // Reuse a successful explanation
  if (cacheEntry.explanation?.source === "ai") {
    return buildExplanationResult(
        cacheEntry,
        fallback
    );
  }

  // Prevent automatic retries
  if (cacheEntry.attempts > 0 && !retry) {
    return buildExplanationResult(
        cacheEntry,
        fallback
    );
  }

  // Enforce the attempt limit
  if (
      cacheEntry.attempts >=
      ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS
  ) {
    return buildExplanationResult(
        cacheEntry,
        fallback
    );
  }

  // Enforce the cooldown
  if (
      cacheEntry.retryAvailableAt !== null &&
      Date.now() < cacheEntry.retryAvailableAt
  ) {
    return buildExplanationResult(
        cacheEntry,
        fallback
    );
  }

  cacheEntry.attempts += 1;

  cacheEntry.pending = Promise.resolve()
      .then(generate)
      .catch(() => fallback)
      .then(explanation => {
        if (
            activeUserId !== userId ||
            explanationCache.get(cacheKey) !== cacheEntry
        ) {
          return buildUnavailableExplanationResult(
              fallback
          );
        }

        cacheEntry.explanation = explanation;

        cacheEntry.retryAvailableAt =
            explanation.source === "fallback" &&
            cacheEntry.attempts <
            ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS
                ? Date.now() +
                ELIGIBILITY_EXPLANATION_RETRY_COOLDOWN_MS
                : null;

        return buildExplanationResult(
            cacheEntry,
            fallback
        );
      })
      .finally(() => {
        cacheEntry.pending = null;
      });

  return cacheEntry.pending;
}
