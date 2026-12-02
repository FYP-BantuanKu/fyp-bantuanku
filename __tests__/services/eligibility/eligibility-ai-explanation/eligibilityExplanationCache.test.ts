import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  jest,
} from "@jest/globals";

import {
  clearEligibilityExplanationCache,
  buildUnavailableExplanationResult,
  resolveCachedExplanation,
} from "../../../../src/services/eligibility/eligibility-ai-explanation/eligibilityExplanationCache.ts";

import {
  ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS,
  ELIGIBILITY_EXPLANATION_RETRY_COOLDOWN_MS,
} from "../../../../src/constants/eligibility/eligibilityExplanation.ts";

import type {
  EligibilityExplanation,
} from "../../../../src/types/eligibilityExplanation.ts";

import { supabase } from "../../../../src/lib/supabase.ts";

// Mock Supabase
jest.mock("../../../../src/lib/supabase", () => ({
  supabase: {
    auth: {
      onAuthStateChange: jest.fn(),
    },
  },
}));

const mockOnAuthStateChange = jest.mocked(
    supabase.auth.onAuthStateChange
);

const authStateCallback =
    mockOnAuthStateChange.mock.calls[0][0];

// Test constants
const USER_ID = "user-001";
const SECOND_USER_ID = "user-002";

const CACHE_KEY = "user-001:BWE:1:en";
const SECOND_CACHE_KEY = "user-001:BA:1:en";
const LANGUAGE_CACHE_KEY = "user-001:BWE:1:ms";

const INITIAL_TIME = new Date(
    "2026-12-02T00:00:00.000Z"
).getTime();

// Test explanations
const createAIExplanation = (): EligibilityExplanation => ({
  explanation:
      "You may meet the preliminary eligibility requirements.",
  nextSteps: [
    "Review your applicant information.",
  ],
  source: "ai",
});

const createFallbackExplanation = (): EligibilityExplanation => ({
  explanation:
      "Your preliminary eligibility assessment is available.",
  nextSteps: [
    "Review your assessment results.",
  ],
  source: "fallback",
});

const mockGenerate = jest.fn<
    () => Promise<EligibilityExplanation>
>();

// Mock authentication events
const mockAuthenticatedUser = (
    userId: string = USER_ID
) => {
  authStateCallback(
      "SIGNED_IN",
      {
        user: {
          id: userId,
        },
      } as never
  );
};

const mockSignedOut = () => {
  authStateCallback("SIGNED_OUT", null);
};

// Resolve an explanation
const resolveExplanation = (
    retry = false,
    cacheKey = CACHE_KEY,
    userId = USER_ID
) =>
    resolveCachedExplanation(
        userId,
        cacheKey,
        createFallbackExplanation(),
        mockGenerate,
        retry
    );

// Advance the retry cooldown
const advanceCooldown = () => {
  jest.advanceTimersByTime(
      ELIGIBILITY_EXPLANATION_RETRY_COOLDOWN_MS
  );
};

// Create a pending generation request
const createDeferredExplanation = () => {
  let resolve!: (
      explanation: EligibilityExplanation
  ) => void;

  const promise = new Promise<EligibilityExplanation>(
      resolvePromise => {
        resolve = resolvePromise;
      }
  );

  return {
    promise,
    resolve,
  };
};

describe("Eligibility Explanation Cache", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(INITIAL_TIME);

    mockGenerate.mockReset();

    clearEligibilityExplanationCache();
    mockAuthenticatedUser();

    mockGenerate.mockResolvedValue(
        createAIExplanation()
    );
  });

  afterEach(() => {
    clearEligibilityExplanationCache();
    jest.useRealTimers();
  });

  describe("buildUnavailableExplanationResult", () => {
    it("should return the fallback explanation without consuming an attempt", () => {
      const fallback = createFallbackExplanation();

      expect(
          buildUnavailableExplanationResult(fallback)
      ).toEqual({
        explanation: fallback,
        attempts: 0,
        remainingAttempts: 0,
        retryAvailableAt: null,
      });
    });
  });

  describe("resolveCachedExplanation", () => {
    // Successful generation
    it("should generate and cache an AI explanation", async () => {
      const result = await resolveExplanation();

      expect(result).toEqual({
        explanation: createAIExplanation(),
        attempts: 1,
        remainingAttempts: 0,
        retryAvailableAt: null,
      });

      expect(mockGenerate).toHaveBeenCalledTimes(1);
    });

    it("should reuse a successful cached explanation", async () => {
      const firstResult = await resolveExplanation();
      const secondResult = await resolveExplanation();

      expect(secondResult).toEqual(firstResult);

      expect(mockGenerate).toHaveBeenCalledTimes(1);
    });

    it("should not regenerate a successful explanation when retry is requested", async () => {
      const firstResult = await resolveExplanation();

      advanceCooldown();

      const secondResult = await resolveExplanation(true);

      expect(secondResult).toEqual(firstResult);

      expect(mockGenerate).toHaveBeenCalledTimes(1);
    });

    it("should reuse a successful explanation after the cooldown period", async () => {
      const firstResult = await resolveExplanation();

      advanceCooldown();

      const secondResult = await resolveExplanation();

      expect(secondResult).toEqual(firstResult);

      expect(mockGenerate).toHaveBeenCalledTimes(1);
    });

    // Fallback generation
    it("should cache a fallback explanation and allow two remaining attempts", async () => {
      mockGenerate.mockResolvedValue(
          createFallbackExplanation()
      );

      const result = await resolveExplanation();

      expect(result).toEqual({
        explanation: createFallbackExplanation(),
        attempts: 1,
        remainingAttempts:
            ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS - 1,
        retryAvailableAt:
            INITIAL_TIME +
            ELIGIBILITY_EXPLANATION_RETRY_COOLDOWN_MS,
      });

      expect(mockGenerate).toHaveBeenCalledTimes(1);
    });

    it("should reuse a cached fallback without automatically retrying", async () => {
      mockGenerate.mockResolvedValue(
          createFallbackExplanation()
      );

      const firstResult = await resolveExplanation();
      const secondResult = await resolveExplanation();

      expect(secondResult).toEqual(firstResult);

      expect(mockGenerate).toHaveBeenCalledTimes(1);
    });

    it("should not automatically retry after the cooldown expires", async () => {
      mockGenerate.mockResolvedValue(
          createFallbackExplanation()
      );

      const firstResult = await resolveExplanation();

      advanceCooldown();

      const secondResult = await resolveExplanation();

      expect(secondResult).toEqual(firstResult);

      expect(mockGenerate).toHaveBeenCalledTimes(1);
    });

    // Retry cooldown
    it("should prevent an immediate retry after fallback generation", async () => {
      mockGenerate.mockResolvedValue(
          createFallbackExplanation()
      );

      const firstResult = await resolveExplanation();
      const retryResult = await resolveExplanation(true);

      expect(retryResult).toEqual(firstResult);

      expect(mockGenerate).toHaveBeenCalledTimes(1);
    });

    it("should prevent retry one millisecond before the cooldown expires", async () => {
      mockGenerate.mockResolvedValue(
          createFallbackExplanation()
      );

      const firstResult = await resolveExplanation();

      jest.advanceTimersByTime(
          ELIGIBILITY_EXPLANATION_RETRY_COOLDOWN_MS - 1
      );

      const retryResult = await resolveExplanation(true);

      expect(retryResult).toEqual(firstResult);

      expect(mockGenerate).toHaveBeenCalledTimes(1);
    });

    it("should allow retry exactly when the cooldown expires", async () => {
      mockGenerate.mockResolvedValue(
          createFallbackExplanation()
      );

      await resolveExplanation();

      advanceCooldown();

      const result = await resolveExplanation(true);

      expect(result.attempts).toBe(2);

      expect(result.remainingAttempts).toBe(
          ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS - 2
      );

      expect(mockGenerate).toHaveBeenCalledTimes(2);
    });

    it("should start a new cooldown after a failed retry", async () => {
      mockGenerate.mockResolvedValue(
          createFallbackExplanation()
      );

      await resolveExplanation();

      advanceCooldown();

      const result = await resolveExplanation(true);

      expect(result.retryAvailableAt).toBe(
          INITIAL_TIME +
          ELIGIBILITY_EXPLANATION_RETRY_COOLDOWN_MS * 2
      );

      const immediateRetry = await resolveExplanation(true);

      expect(immediateRetry).toEqual(result);

      expect(mockGenerate).toHaveBeenCalledTimes(2);
    });

    // Attempt limit
    it("should enforce the maximum number of generation attempts", async () => {
      mockGenerate.mockResolvedValue(
          createFallbackExplanation()
      );

      let result = await resolveExplanation();

      for (
          let attempt = 1;
          attempt < ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS;
          attempt += 1
      ) {
        advanceCooldown();

        result = await resolveExplanation(true);
      }

      expect(result).toEqual({
        explanation: createFallbackExplanation(),
        attempts: ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS,
        remainingAttempts: 0,
        retryAvailableAt: null,
      });

      expect(mockGenerate).toHaveBeenCalledTimes(
          ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS
      );
    });

    it("should prevent further retries after reaching the attempt limit", async () => {
      mockGenerate.mockResolvedValue(
          createFallbackExplanation()
      );

      await resolveExplanation();

      for (
          let attempt = 1;
          attempt < ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS;
          attempt += 1
      ) {
        advanceCooldown();

        await resolveExplanation(true);
      }

      advanceCooldown();

      const result = await resolveExplanation(true);

      expect(result.attempts).toBe(
          ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS
      );

      expect(result.remainingAttempts).toBe(0);
      expect(result.retryAvailableAt).toBeNull();

      expect(mockGenerate).toHaveBeenCalledTimes(
          ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS
      );
    });

    // Successful retry
    it("should replace a fallback with a successful AI explanation", async () => {
      mockGenerate
          .mockResolvedValueOnce(
              createFallbackExplanation()
          )
          .mockResolvedValueOnce(
              createAIExplanation()
          );

      await resolveExplanation();

      advanceCooldown();

      const result = await resolveExplanation(true);

      expect(result).toEqual({
        explanation: createAIExplanation(),
        attempts: 2,
        remainingAttempts: 0,
        retryAvailableAt: null,
      });

      expect(mockGenerate).toHaveBeenCalledTimes(2);
    });

    it("should allow a successful final retry", async () => {
      mockGenerate
          .mockResolvedValueOnce(
              createFallbackExplanation()
          )
          .mockResolvedValueOnce(
              createFallbackExplanation()
          )
          .mockResolvedValueOnce(
              createAIExplanation()
          );

      await resolveExplanation();

      advanceCooldown();
      await resolveExplanation(true);

      advanceCooldown();

      const result = await resolveExplanation(true);

      expect(result).toEqual({
        explanation: createAIExplanation(),
        attempts: ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS,
        remainingAttempts: 0,
        retryAvailableAt: null,
      });

      expect(mockGenerate).toHaveBeenCalledTimes(3);
    });

    it("should prevent additional generation after a successful retry", async () => {
      mockGenerate
          .mockResolvedValueOnce(
              createFallbackExplanation()
          )
          .mockResolvedValueOnce(
              createAIExplanation()
          );

      await resolveExplanation();

      advanceCooldown();

      const successfulResult = await resolveExplanation(true);

      advanceCooldown();

      const cachedResult = await resolveExplanation(true);

      expect(cachedResult).toEqual(successfulResult);

      expect(mockGenerate).toHaveBeenCalledTimes(2);
    });

    // Generation errors
    it("should return a fallback when generation rejects", async () => {
      mockGenerate.mockRejectedValue(
          new Error("Generation failed")
      );

      const result = await resolveExplanation();

      expect(result).toEqual({
        explanation: createFallbackExplanation(),
        attempts: 1,
        remainingAttempts:
            ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS - 1,
        retryAvailableAt:
            INITIAL_TIME +
            ELIGIBILITY_EXPLANATION_RETRY_COOLDOWN_MS,
      });

      expect(mockGenerate).toHaveBeenCalledTimes(1);
    });

    it("should return a fallback when generation throws synchronously", async () => {
      mockGenerate.mockImplementation(() => {
        throw new Error("Unexpected generation error");
      });

      const result = await resolveExplanation();

      expect(result.explanation).toEqual(
          createFallbackExplanation()
      );

      expect(result.attempts).toBe(1);

      expect(result.remainingAttempts).toBe(
          ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS - 1
      );
    });

    it("should allow retry after a generation error", async () => {
      mockGenerate
          .mockRejectedValueOnce(
              new Error("Generation failed")
          )
          .mockResolvedValueOnce(
              createAIExplanation()
          );

      await resolveExplanation();

      advanceCooldown();

      const result = await resolveExplanation(true);

      expect(result.explanation.source).toBe("ai");
      expect(result.attempts).toBe(2);
      expect(result.remainingAttempts).toBe(0);

      expect(mockGenerate).toHaveBeenCalledTimes(2);
    });

    // Concurrent requests
    it("should reuse an in-flight generation request", async () => {
      const deferred = createDeferredExplanation();

      mockGenerate.mockReturnValue(deferred.promise);

      const firstRequest = resolveExplanation();
      const secondRequest = resolveExplanation();

      deferred.resolve(createAIExplanation());

      const results = await Promise.all([
        firstRequest,
        secondRequest,
      ]);

      expect(results[0]).toEqual(results[1]);

      expect(results[0].attempts).toBe(1);

      expect(mockGenerate).toHaveBeenCalledTimes(1);
    });

    it("should deduplicate concurrent retry requests", async () => {
      mockGenerate.mockResolvedValueOnce(
          createFallbackExplanation()
      );

      await resolveExplanation();

      advanceCooldown();

      const deferred = createDeferredExplanation();

      mockGenerate.mockReturnValue(deferred.promise);

      const firstRetry = resolveExplanation(true);
      const secondRetry = resolveExplanation(true);

      deferred.resolve(createAIExplanation());

      const results = await Promise.all([
        firstRetry,
        secondRetry,
      ]);

      expect(results[0]).toEqual(results[1]);

      expect(results[0].attempts).toBe(2);

      expect(mockGenerate).toHaveBeenCalledTimes(2);
    });

    it("should return the same fallback for concurrent failed requests", async () => {
      mockGenerate.mockRejectedValue(
          new Error("Generation failed")
      );

      const results = await Promise.all([
        resolveExplanation(),
        resolveExplanation(),
      ]);

      expect(results[0]).toEqual(results[1]);

      expect(results[0].explanation.source).toBe(
          "fallback"
      );

      expect(results[0].attempts).toBe(1);

      expect(mockGenerate).toHaveBeenCalledTimes(1);
    });

    // Independent cache entries
    it("should generate separate explanations for different cache keys", async () => {
      await resolveExplanation();

      await resolveExplanation(
          false,
          SECOND_CACHE_KEY
      );

      expect(mockGenerate).toHaveBeenCalledTimes(2);
    });

    it("should maintain separate explanations for different languages", async () => {
      await resolveExplanation();

      await resolveExplanation(
          false,
          LANGUAGE_CACHE_KEY
      );

      await resolveExplanation();

      expect(mockGenerate).toHaveBeenCalledTimes(2);
    });

    it("should maintain independent retry attempts for different cache keys", async () => {
      mockGenerate.mockResolvedValue(
          createFallbackExplanation()
      );

      await resolveExplanation();

      advanceCooldown();

      await resolveExplanation(true);

      const secondResult = await resolveExplanation(
          false,
          SECOND_CACHE_KEY
      );

      expect(secondResult.attempts).toBe(1);

      expect(secondResult.remainingAttempts).toBe(
          ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS - 1
      );

      expect(mockGenerate).toHaveBeenCalledTimes(3);
    });

    it("should not apply one cache entry's cooldown to another entry", async () => {
      mockGenerate.mockResolvedValue(
          createFallbackExplanation()
      );

      await resolveExplanation();

      const secondResult = await resolveExplanation(
          false,
          SECOND_CACHE_KEY
      );

      expect(secondResult.attempts).toBe(1);

      expect(mockGenerate).toHaveBeenCalledTimes(2);
    });

    // Authentication
    it("should prevent generation when no user is authenticated", async () => {
      mockSignedOut();

      const result = await resolveExplanation();

      expect(result).toEqual(
          buildUnavailableExplanationResult(
              createFallbackExplanation()
          )
      );

      expect(mockGenerate).not.toHaveBeenCalled();
    });

    it("should prevent generation for a different authenticated user", async () => {
      const result = await resolveExplanation(
          false,
          CACHE_KEY,
          SECOND_USER_ID
      );

      expect(result).toEqual(
          buildUnavailableExplanationResult(
              createFallbackExplanation()
          )
      );

      expect(mockGenerate).not.toHaveBeenCalled();
    });

    it("should preserve the cache when the same user signs in again", async () => {
      const firstResult = await resolveExplanation();

      mockAuthenticatedUser();

      const secondResult = await resolveExplanation();

      expect(secondResult).toEqual(firstResult);

      expect(mockGenerate).toHaveBeenCalledTimes(1);
    });

    it("should preserve the cache when the authenticated session is refreshed", async () => {
      const firstResult = await resolveExplanation();

      authStateCallback(
          "TOKEN_REFRESHED",
          {
            user: {
              id: USER_ID,
            },
          } as never
      );

      const secondResult = await resolveExplanation();

      expect(secondResult).toEqual(firstResult);

      expect(mockGenerate).toHaveBeenCalledTimes(1);
    });

    it("should prevent generation when an initial session is unavailable", async () => {
      authStateCallback("INITIAL_SESSION", null);

      const result = await resolveExplanation();

      expect(result.attempts).toBe(0);
      expect(result.remainingAttempts).toBe(0);

      expect(mockGenerate).not.toHaveBeenCalled();
    });

    // Cache clearing
    it("should clear cached explanations on logout", async () => {
      await resolveExplanation();

      mockSignedOut();
      mockAuthenticatedUser();

      const result = await resolveExplanation();

      expect(result.attempts).toBe(1);

      expect(mockGenerate).toHaveBeenCalledTimes(2);
    });

    it("should clear cached explanations when switching accounts", async () => {
      await resolveExplanation();

      mockAuthenticatedUser(SECOND_USER_ID);

      const result = await resolveExplanation(
          false,
          CACHE_KEY,
          SECOND_USER_ID
      );

      expect(result.attempts).toBe(1);

      expect(mockGenerate).toHaveBeenCalledTimes(2);
    });

    it("should not restore the previous account's cache when switching back", async () => {
      await resolveExplanation();

      mockAuthenticatedUser(SECOND_USER_ID);
      mockAuthenticatedUser(USER_ID);

      await resolveExplanation();

      expect(mockGenerate).toHaveBeenCalledTimes(2);
    });

    it("should clear retry attempts when the user logs out", async () => {
      mockGenerate.mockResolvedValue(
          createFallbackExplanation()
      );

      await resolveExplanation();

      advanceCooldown();

      await resolveExplanation(true);

      mockSignedOut();
      mockAuthenticatedUser();

      const result = await resolveExplanation();

      expect(result.attempts).toBe(1);

      expect(result.remainingAttempts).toBe(
          ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS - 1
      );

      expect(mockGenerate).toHaveBeenCalledTimes(3);
    });

    it("should clear the cache and active user when explicitly requested", async () => {
      await resolveExplanation();

      clearEligibilityExplanationCache();

      const unavailableResult = await resolveExplanation();

      expect(unavailableResult.attempts).toBe(0);
      expect(unavailableResult.remainingAttempts).toBe(0);

      expect(mockGenerate).toHaveBeenCalledTimes(1);

      mockAuthenticatedUser();

      await resolveExplanation();

      expect(mockGenerate).toHaveBeenCalledTimes(2);
    });

    // Stale requests
    it("should discard a pending explanation after logout", async () => {
      const deferred = createDeferredExplanation();

      mockGenerate.mockReturnValueOnce(
          deferred.promise
      );

      const pendingRequest = resolveExplanation();

      mockSignedOut();

      deferred.resolve(createAIExplanation());

      const result = await pendingRequest;

      expect(result).toEqual(
          buildUnavailableExplanationResult(
              createFallbackExplanation()
          )
      );
    });

    it("should discard a pending explanation after switching accounts", async () => {
      const deferred = createDeferredExplanation();

      mockGenerate.mockReturnValueOnce(
          deferred.promise
      );

      const pendingRequest = resolveExplanation();

      mockAuthenticatedUser(SECOND_USER_ID);

      deferred.resolve(createAIExplanation());

      const result = await pendingRequest;

      expect(result).toEqual(
          buildUnavailableExplanationResult(
              createFallbackExplanation()
          )
      );
    });

    it("should discard stale requests when switching back to the original account", async () => {
      const deferred = createDeferredExplanation();

      mockGenerate.mockReturnValueOnce(
          deferred.promise
      );

      const pendingRequest = resolveExplanation();

      mockAuthenticatedUser(SECOND_USER_ID);
      mockAuthenticatedUser(USER_ID);

      deferred.resolve(createAIExplanation());

      const result = await pendingRequest;

      expect(result).toEqual(
          buildUnavailableExplanationResult(
              createFallbackExplanation()
          )
      );

      const newResult = await resolveExplanation();

      expect(newResult.explanation.source).toBe("ai");
      expect(newResult.attempts).toBe(1);

      expect(mockGenerate).toHaveBeenCalledTimes(2);
    });

    it("should not overwrite a new cache entry with a stale pending response", async () => {
      const deferred = createDeferredExplanation();

      const oldExplanation: EligibilityExplanation = {
        ...createAIExplanation(),
        explanation: "Old assessment explanation.",
      };

      const newExplanation: EligibilityExplanation = {
        ...createAIExplanation(),
        explanation: "New assessment explanation.",
      };

      mockGenerate
          .mockReturnValueOnce(deferred.promise)
          .mockResolvedValueOnce(newExplanation);

      const oldRequest = resolveExplanation();

      mockSignedOut();
      mockAuthenticatedUser();

      const newResult = await resolveExplanation();

      deferred.resolve(oldExplanation);

      const oldResult = await oldRequest;

      expect(oldResult.explanation.source).toBe(
          "fallback"
      );

      expect(newResult.explanation).toEqual(
          newExplanation
      );

      const cachedResult = await resolveExplanation();

      expect(cachedResult.explanation).toEqual(
          newExplanation
      );

      expect(mockGenerate).toHaveBeenCalledTimes(2);
    });
  });
});
