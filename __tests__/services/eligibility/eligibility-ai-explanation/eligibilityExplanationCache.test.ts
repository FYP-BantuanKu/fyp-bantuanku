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
  EligibilityExplanationRateLimitReason,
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

const RATE_LIMIT_REASONS: EligibilityExplanationRateLimitReason[] = [
  "global_minute_limit",
  "global_daily_limit",
  "user_minute_limit",
  "user_hourly_limit",
  "user_daily_limit",
  "rate_limiter_unavailable",
];

const RATE_LIMIT_RETRY_SECONDS = 60;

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

// Test rate-limited explanation
const createRateLimitedExplanation = (
    reason: EligibilityExplanationRateLimitReason =
    "user_minute_limit",
    retryAfterSeconds = RATE_LIMIT_RETRY_SECONDS
): EligibilityExplanation => ({
  ...createFallbackExplanation(),

  rateLimit: {
    reason,
    retryAfterSeconds,
    retryAvailableAt: new Date(
        Date.now() + retryAfterSeconds * 1000
    ).toISOString(),
  },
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
    it("should enforce the maximum number of counted generation attempts", async () => {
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

    describe("Rate limiting", () => {
      // Rate limit responses
      it.each(RATE_LIMIT_REASONS)(
          "should cache the %s response without consuming an attempt",
          async reason => {
            const explanation =
                createRateLimitedExplanation(reason);

            mockGenerate.mockResolvedValue(explanation);

            const result = await resolveExplanation();

            expect(result).toEqual({
              explanation,
              attempts: 0,
              remainingAttempts:
              ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS,
              retryAvailableAt:
                  INITIAL_TIME +
                  RATE_LIMIT_RETRY_SECONDS * 1000,
            });

            expect(mockGenerate).toHaveBeenCalledTimes(1);
          }
      );

      // Dynamic cooldown
      it.each([
        1,
        30,
        60,
        3600,
        86400,
      ])(
          "should apply a server cooldown of %i seconds",
          async retryAfterSeconds => {
            mockGenerate.mockResolvedValue(
                createRateLimitedExplanation(
                    "user_minute_limit",
                    retryAfterSeconds
                )
            );

            const result = await resolveExplanation();

            expect(result.retryAvailableAt).toBe(
                INITIAL_TIME + retryAfterSeconds * 1000
            );

            expect(result.attempts).toBe(0);

            expect(result.remainingAttempts).toBe(
                ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS
            );
          }
      );

      it("should calculate the cooldown from the response receipt time", async () => {
        const deferred = createDeferredExplanation();

        const explanation =
            createRateLimitedExplanation();

        mockGenerate.mockReturnValue(deferred.promise);

        const pendingRequest = resolveExplanation();

        await Promise.resolve();

        expect(mockGenerate).toHaveBeenCalledTimes(1);

        jest.advanceTimersByTime(5000);

        deferred.resolve(explanation);

        const result = await pendingRequest;

        expect(result.retryAvailableAt).toBe(
            INITIAL_TIME +
            5000 +
            RATE_LIMIT_RETRY_SECONDS * 1000
        );

        expect(result.attempts).toBe(0);
      });

      // Cached rate limit responses
      it("should reuse a rate-limited explanation with zero consumed attempts", async () => {
        mockGenerate.mockResolvedValue(
            createRateLimitedExplanation()
        );

        const firstResult = await resolveExplanation();
        const secondResult = await resolveExplanation();

        expect(secondResult).toEqual(firstResult);
        expect(secondResult.attempts).toBe(0);

        expect(mockGenerate).toHaveBeenCalledTimes(1);
      });

      it("should not automatically regenerate after the rate limit cooldown expires", async () => {
        mockGenerate.mockResolvedValue(
            createRateLimitedExplanation()
        );

        const firstResult = await resolveExplanation();

        jest.advanceTimersByTime(
            RATE_LIMIT_RETRY_SECONDS * 1000
        );

        const secondResult = await resolveExplanation();

        expect(secondResult).toEqual(firstResult);

        expect(mockGenerate).toHaveBeenCalledTimes(1);
      });

      // Retry restrictions
      it("should prevent an immediate retry after a rate limit response", async () => {
        mockGenerate.mockResolvedValue(
            createRateLimitedExplanation()
        );

        const firstResult = await resolveExplanation();
        const retryResult = await resolveExplanation(true);

        expect(retryResult).toEqual(firstResult);

        expect(mockGenerate).toHaveBeenCalledTimes(1);
      });

      it("should prevent retry one millisecond before the server cooldown expires", async () => {
        mockGenerate.mockResolvedValue(
            createRateLimitedExplanation()
        );

        const firstResult = await resolveExplanation();

        jest.advanceTimersByTime(
            RATE_LIMIT_RETRY_SECONDS * 1000 - 1
        );

        const retryResult = await resolveExplanation(true);

        expect(retryResult).toEqual(firstResult);

        expect(mockGenerate).toHaveBeenCalledTimes(1);
      });

      it("should allow retry exactly when the server cooldown expires", async () => {
        mockGenerate
            .mockResolvedValueOnce(
                createRateLimitedExplanation()
            )
            .mockResolvedValueOnce(
                createAIExplanation()
            );

        await resolveExplanation();

        jest.advanceTimersByTime(
            RATE_LIMIT_RETRY_SECONDS * 1000
        );

        const result = await resolveExplanation(true);

        expect(result).toEqual({
          explanation: createAIExplanation(),
          attempts: 1,
          remainingAttempts: 0,
          retryAvailableAt: null,
        });

        expect(mockGenerate).toHaveBeenCalledTimes(2);
      });

      it("should respect a server cooldown longer than the default cooldown", async () => {
        mockGenerate.mockResolvedValue(
            createRateLimitedExplanation(
                "user_hourly_limit",
                3600
            )
        );

        const firstResult = await resolveExplanation();

        advanceCooldown();

        const retryResult = await resolveExplanation(true);

        expect(retryResult).toEqual(firstResult);

        expect(mockGenerate).toHaveBeenCalledTimes(1);
      });

      it("should respect a server cooldown shorter than the default cooldown", async () => {
        mockGenerate
            .mockResolvedValueOnce(
                createRateLimitedExplanation(
                    "user_minute_limit",
                    1
                )
            )
            .mockResolvedValueOnce(
                createAIExplanation()
            );

        await resolveExplanation();

        jest.advanceTimersByTime(1000);

        const result = await resolveExplanation(true);

        expect(result.explanation.source).toBe("ai");
        expect(result.attempts).toBe(1);
        expect(result.retryAvailableAt).toBeNull();

        expect(mockGenerate).toHaveBeenCalledTimes(2);
      });

      // Attempt accounting
      it("should not consume attempts during repeated rate limit responses", async () => {
        mockGenerate.mockResolvedValue(
            createRateLimitedExplanation()
        );

        let result = await resolveExplanation();

        for (
            let index = 0;
            index < 5;
            index += 1
        ) {
          jest.advanceTimersByTime(
              RATE_LIMIT_RETRY_SECONDS * 1000
          );

          result = await resolveExplanation(true);

          expect(result.attempts).toBe(0);

          expect(result.remainingAttempts).toBe(
              ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS
          );
        }

        expect(mockGenerate).toHaveBeenCalledTimes(6);
      });

      it.each([1, 2])(
          "should preserve %i previously consumed attempts",
          async consumedAttempts => {
            mockGenerate.mockResolvedValue(
                createFallbackExplanation()
            );

            await resolveExplanation();

            for (
                let attempt = 1;
                attempt < consumedAttempts;
                attempt += 1
            ) {
              advanceCooldown();

              await resolveExplanation(true);
            }

            advanceCooldown();

            const explanation =
                createRateLimitedExplanation();

            mockGenerate.mockResolvedValue(explanation);

            const result = await resolveExplanation(true);

            expect(result).toEqual({
              explanation,
              attempts: consumedAttempts,
              remainingAttempts:
                  ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS -
                  consumedAttempts,
              retryAvailableAt:
                  Date.now() +
                  RATE_LIMIT_RETRY_SECONDS * 1000,
            });

            expect(mockGenerate).toHaveBeenCalledTimes(
                consumedAttempts + 1
            );
          }
      );

      it("should count an ordinary fallback after quota recovery", async () => {
        mockGenerate
            .mockResolvedValueOnce(
                createRateLimitedExplanation()
            )
            .mockResolvedValueOnce(
                createFallbackExplanation()
            );

        await resolveExplanation();

        jest.advanceTimersByTime(
            RATE_LIMIT_RETRY_SECONDS * 1000
        );

        const result = await resolveExplanation(true);

        expect(result).toEqual({
          explanation: createFallbackExplanation(),
          attempts: 1,
          remainingAttempts:
              ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS - 1,
          retryAvailableAt:
              Date.now() +
              ELIGIBILITY_EXPLANATION_RETRY_COOLDOWN_MS,
        });

        expect(result.explanation.rateLimit)
            .toBeUndefined();

        expect(mockGenerate).toHaveBeenCalledTimes(2);
      });

      it("should count a generation rejection after quota recovery", async () => {
        mockGenerate
            .mockResolvedValueOnce(
                createRateLimitedExplanation()
            )
            .mockRejectedValueOnce(
                new Error("Generation failed")
            );

        await resolveExplanation();

        jest.advanceTimersByTime(
            RATE_LIMIT_RETRY_SECONDS * 1000
        );

        const result = await resolveExplanation(true);

        expect(result).toEqual({
          explanation: createFallbackExplanation(),
          attempts: 1,
          remainingAttempts:
              ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS - 1,
          retryAvailableAt:
              Date.now() +
              ELIGIBILITY_EXPLANATION_RETRY_COOLDOWN_MS,
        });

        expect(mockGenerate).toHaveBeenCalledTimes(2);
      });

      it("should enforce the attempt limit after quota recovery", async () => {
        mockGenerate
            .mockResolvedValue(
                createFallbackExplanation()
            )
            .mockResolvedValueOnce(
                createRateLimitedExplanation()
            );

        await resolveExplanation();

        jest.advanceTimersByTime(
            RATE_LIMIT_RETRY_SECONDS * 1000
        );

        let result = await resolveExplanation(true);

        for (
            let attempt = 1;
            attempt < ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS;
            attempt += 1
        ) {
          advanceCooldown();

          result = await resolveExplanation(true);
        }

        expect(result.attempts).toBe(
            ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS
        );

        expect(result.remainingAttempts).toBe(0);
        expect(result.retryAvailableAt).toBeNull();

        advanceCooldown();

        const blockedResult = await resolveExplanation(true);

        expect(blockedResult).toEqual(result);

        expect(mockGenerate).toHaveBeenCalledTimes(
            ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS + 1
        );
      });

      // Updated cooldown
      it("should replace the previous cooldown after another rate limit response", async () => {
        const firstExplanation =
            createRateLimitedExplanation(
                "user_minute_limit",
                60
            );

        mockGenerate.mockResolvedValue(firstExplanation);

        await resolveExplanation();

        jest.advanceTimersByTime(60_000);

        const secondExplanation =
            createRateLimitedExplanation(
                "user_hourly_limit",
                3600
            );

        mockGenerate.mockResolvedValue(secondExplanation);

        const result = await resolveExplanation(true);

        expect(result.explanation).toEqual(secondExplanation);
        expect(result.attempts).toBe(0);

        expect(result.retryAvailableAt).toBe(
            INITIAL_TIME + 60_000 + 3_600_000
        );

        expect(mockGenerate).toHaveBeenCalledTimes(2);
      });

      // Recovery
      it("should allow recovery when the rate limiter becomes available", async () => {
        mockGenerate
            .mockResolvedValueOnce(
                createRateLimitedExplanation(
                    "rate_limiter_unavailable",
                    30
                )
            )
            .mockResolvedValueOnce(
                createAIExplanation()
            );

        const firstResult = await resolveExplanation();

        expect(firstResult.attempts).toBe(0);

        advanceCooldown();

        const result = await resolveExplanation(true);

        expect(result).toEqual({
          explanation: createAIExplanation(),
          attempts: 1,
          remainingAttempts: 0,
          retryAvailableAt: null,
        });

        expect(mockGenerate).toHaveBeenCalledTimes(2);
      });

      it("should reuse a successful AI explanation after quota recovery", async () => {
        mockGenerate
            .mockResolvedValueOnce(
                createRateLimitedExplanation()
            )
            .mockResolvedValueOnce(
                createAIExplanation()
            );

        await resolveExplanation();

        jest.advanceTimersByTime(
            RATE_LIMIT_RETRY_SECONDS * 1000
        );

        const recoveredResult =
            await resolveExplanation(true);

        const cachedResult = await resolveExplanation();
        const retryResult = await resolveExplanation(true);

        expect(cachedResult).toEqual(recoveredResult);
        expect(retryResult).toEqual(recoveredResult);

        expect(mockGenerate).toHaveBeenCalledTimes(2);
      });

      // Concurrent requests
      it("should deduplicate concurrent rate-limited generation requests", async () => {
        const deferred = createDeferredExplanation();

        mockGenerate.mockReturnValue(deferred.promise);

        const firstRequest = resolveExplanation();
        const secondRequest = resolveExplanation();
        const thirdRequest = resolveExplanation();

        await Promise.resolve();

        expect(mockGenerate).toHaveBeenCalledTimes(1);

        deferred.resolve(
            createRateLimitedExplanation()
        );

        const results = await Promise.all([
          firstRequest,
          secondRequest,
          thirdRequest,
        ]);

        expect(results[0]).toEqual(results[1]);
        expect(results[1]).toEqual(results[2]);

        expect(results[0].attempts).toBe(0);

        expect(results[0].remainingAttempts).toBe(
            ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS
        );

        expect(mockGenerate).toHaveBeenCalledTimes(1);
      });

      it("should deduplicate concurrent retries after quota recovery", async () => {
        mockGenerate.mockResolvedValueOnce(
            createRateLimitedExplanation()
        );

        await resolveExplanation();

        jest.advanceTimersByTime(
            RATE_LIMIT_RETRY_SECONDS * 1000
        );

        const deferred = createDeferredExplanation();

        mockGenerate.mockReturnValue(deferred.promise);

        const firstRetry = resolveExplanation(true);
        const secondRetry = resolveExplanation(true);

        await Promise.resolve();

        expect(mockGenerate).toHaveBeenCalledTimes(2);

        deferred.resolve(createAIExplanation());

        const results = await Promise.all([
          firstRetry,
          secondRetry,
        ]);

        expect(results[0]).toEqual(results[1]);

        expect(results[0].explanation.source).toBe("ai");
        expect(results[0].attempts).toBe(1);

        expect(mockGenerate).toHaveBeenCalledTimes(2);
      });

      // Cache isolation
      it("should maintain independent rate limit cooldowns for different cache keys", async () => {
        mockGenerate
            .mockResolvedValueOnce(
                createRateLimitedExplanation(
                    "user_minute_limit",
                    60
                )
            )
            .mockResolvedValueOnce(
                createRateLimitedExplanation(
                    "user_hourly_limit",
                    3600
                )
            );

        const firstResult = await resolveExplanation();

        const secondResult = await resolveExplanation(
            false,
            SECOND_CACHE_KEY
        );

        expect(firstResult.retryAvailableAt).toBe(
            INITIAL_TIME + 60_000
        );

        expect(secondResult.retryAvailableAt).toBe(
            INITIAL_TIME + 3_600_000
        );

        expect(firstResult.attempts).toBe(0);
        expect(secondResult.attempts).toBe(0);

        expect(mockGenerate).toHaveBeenCalledTimes(2);
      });

      it("should maintain independent attempt counts for rate-limited cache entries", async () => {
        mockGenerate
            .mockResolvedValueOnce(
                createFallbackExplanation()
            )
            .mockResolvedValueOnce(
                createRateLimitedExplanation()
            );

        const firstResult = await resolveExplanation();

        const secondResult = await resolveExplanation(
            false,
            SECOND_CACHE_KEY
        );

        expect(firstResult.attempts).toBe(1);
        expect(secondResult.attempts).toBe(0);

        expect(secondResult.remainingAttempts).toBe(
            ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS
        );

        expect(mockGenerate).toHaveBeenCalledTimes(2);
      });

      it("should preserve a rate-limited explanation during token refresh", async () => {
        mockGenerate.mockResolvedValue(
            createRateLimitedExplanation()
        );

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

      it("should clear rate limit metadata and cooldown after logout", async () => {
        mockGenerate
            .mockResolvedValueOnce(
                createRateLimitedExplanation()
            )
            .mockResolvedValueOnce(
                createAIExplanation()
            );

        await resolveExplanation();

        mockSignedOut();
        mockAuthenticatedUser();

        const result = await resolveExplanation();

        expect(result.explanation.source).toBe("ai");

        expect(result.explanation.rateLimit)
            .toBeUndefined();

        expect(result.attempts).toBe(1);
        expect(result.retryAvailableAt).toBeNull();

        expect(mockGenerate).toHaveBeenCalledTimes(2);
      });

      it("should not reuse a rate-limited explanation after switching accounts", async () => {
        mockGenerate
            .mockResolvedValueOnce(
                createRateLimitedExplanation()
            )
            .mockResolvedValueOnce(
                createAIExplanation()
            );

        await resolveExplanation();

        mockAuthenticatedUser(SECOND_USER_ID);

        const result = await resolveExplanation(
            false,
            CACHE_KEY,
            SECOND_USER_ID
        );

        expect(result.explanation.source).toBe("ai");
        expect(result.attempts).toBe(1);
        expect(result.retryAvailableAt).toBeNull();

        expect(mockGenerate).toHaveBeenCalledTimes(2);
      });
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

      await Promise.resolve();

      expect(mockGenerate).toHaveBeenCalledTimes(1);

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

      await Promise.resolve();

      expect(mockGenerate).toHaveBeenCalledTimes(1);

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

      await Promise.resolve();

      expect(mockGenerate).toHaveBeenCalledTimes(1);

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

  describe("Generation cancellation and stale responses", () => {
    // Cancellation before generation
    it("should prevent generation when logout occurs before generation starts", async () => {
      const pendingRequest = resolveExplanation();

      mockSignedOut();

      const result = await pendingRequest;

      expect(result).toEqual(
          buildUnavailableExplanationResult(
              createFallbackExplanation()
          )
      );

      expect(mockGenerate).not.toHaveBeenCalled();
    });

    it("should prevent generation when the account changes before generation starts", async () => {
      const pendingRequest = resolveExplanation();

      mockAuthenticatedUser(SECOND_USER_ID);

      const result = await pendingRequest;

      expect(result).toEqual(
          buildUnavailableExplanationResult(
              createFallbackExplanation()
          )
      );

      expect(mockGenerate).not.toHaveBeenCalled();
    });

    it("should prevent generation when the cache is cleared before generation starts", async () => {
      const pendingRequest = resolveExplanation();

      clearEligibilityExplanationCache();

      const result = await pendingRequest;

      expect(result).toEqual(
          buildUnavailableExplanationResult(
              createFallbackExplanation()
          )
      );

      expect(mockGenerate).not.toHaveBeenCalled();
    });

    it("should prevent stale generation when switching back before generation starts", async () => {
      const pendingRequest = resolveExplanation();

      mockAuthenticatedUser(SECOND_USER_ID);
      mockAuthenticatedUser(USER_ID);

      const result = await pendingRequest;

      expect(result).toEqual(
          buildUnavailableExplanationResult(
              createFallbackExplanation()
          )
      );

      expect(mockGenerate).not.toHaveBeenCalled();

      const newResult = await resolveExplanation();

      expect(newResult.explanation.source).toBe("ai");
      expect(newResult.attempts).toBe(1);

      expect(mockGenerate).toHaveBeenCalledTimes(1);
    });

    it("should allow a new cache entry after cancellation before generation starts", async () => {
      const oldRequest = resolveExplanation();

      mockSignedOut();
      mockAuthenticatedUser();

      const newRequest = resolveExplanation();

      const [oldResult, newResult] = await Promise.all([
        oldRequest,
        newRequest,
      ]);

      expect(oldResult).toEqual(
          buildUnavailableExplanationResult(
              createFallbackExplanation()
          )
      );

      expect(newResult.explanation.source).toBe("ai");
      expect(newResult.attempts).toBe(1);

      const cachedResult = await resolveExplanation();

      expect(cachedResult).toEqual(newResult);

      expect(mockGenerate).toHaveBeenCalledTimes(1);
    });

    // Stale rate limit responses
    it("should discard an in-flight rate limit response after logout", async () => {
      const deferred = createDeferredExplanation();

      mockGenerate.mockReturnValueOnce(
          deferred.promise
      );

      const pendingRequest = resolveExplanation();

      await Promise.resolve();

      expect(mockGenerate).toHaveBeenCalledTimes(1);

      mockSignedOut();

      deferred.resolve(
          createRateLimitedExplanation()
      );

      const result = await pendingRequest;

      expect(result).toEqual(
          buildUnavailableExplanationResult(
              createFallbackExplanation()
          )
      );

      expect(result.explanation.rateLimit)
          .toBeUndefined();
    });

    it("should discard an in-flight rate limit response after switching accounts", async () => {
      const deferred = createDeferredExplanation();

      mockGenerate.mockReturnValueOnce(
          deferred.promise
      );

      const pendingRequest = resolveExplanation();

      await Promise.resolve();

      expect(mockGenerate).toHaveBeenCalledTimes(1);

      mockAuthenticatedUser(SECOND_USER_ID);

      deferred.resolve(
          createRateLimitedExplanation()
      );

      const result = await pendingRequest;

      expect(result).toEqual(
          buildUnavailableExplanationResult(
              createFallbackExplanation()
          )
      );

      expect(result.explanation.rateLimit)
          .toBeUndefined();
    });

    it("should not overwrite a new cache entry with a stale rate limit response", async () => {
      const deferred = createDeferredExplanation();

      mockGenerate
          .mockReturnValueOnce(deferred.promise)
          .mockResolvedValueOnce(
              createAIExplanation()
          );

      const oldRequest = resolveExplanation();

      await Promise.resolve();

      expect(mockGenerate).toHaveBeenCalledTimes(1);

      mockSignedOut();
      mockAuthenticatedUser();

      const newResult = await resolveExplanation();

      deferred.resolve(
          createRateLimitedExplanation(
              "user_daily_limit",
              86400
          )
      );

      const oldResult = await oldRequest;

      expect(oldResult).toEqual(
          buildUnavailableExplanationResult(
              createFallbackExplanation()
          )
      );

      const cachedResult = await resolveExplanation();

      expect(cachedResult).toEqual(newResult);
      expect(cachedResult.explanation.source).toBe("ai");
      expect(cachedResult.retryAvailableAt).toBeNull();

      expect(cachedResult.explanation.rateLimit)
          .toBeUndefined();

      expect(mockGenerate).toHaveBeenCalledTimes(2);
    });

    it("should discard a pending retry after logout", async () => {
      mockGenerate.mockResolvedValueOnce(
          createFallbackExplanation()
      );

      await resolveExplanation();

      advanceCooldown();

      const deferred = createDeferredExplanation();

      mockGenerate.mockReturnValueOnce(
          deferred.promise
      );

      const pendingRetry = resolveExplanation(true);

      await Promise.resolve();

      expect(mockGenerate).toHaveBeenCalledTimes(2);

      mockSignedOut();

      deferred.resolve(createAIExplanation());

      const result = await pendingRetry;

      expect(result).toEqual(
          buildUnavailableExplanationResult(
              createFallbackExplanation()
          )
      );
    });

    it("should prevent a pending retry from starting after logout", async () => {
      mockGenerate.mockResolvedValueOnce(
          createFallbackExplanation()
      );

      await resolveExplanation();

      advanceCooldown();

      const pendingRetry = resolveExplanation(true);

      mockSignedOut();

      const result = await pendingRetry;

      expect(result).toEqual(
          buildUnavailableExplanationResult(
              createFallbackExplanation()
          )
      );

      expect(mockGenerate).toHaveBeenCalledTimes(1);
    });
  });
});
