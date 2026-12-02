import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  jest,
} from "@jest/globals";

import {
  getEligibilityExplanation,
} from "../../../../src/services/eligibility/eligibility-ai-explanation/eligibilityExplanationService";

import {
  clearEligibilityExplanationCache,
} from "../../../../src/services/eligibility/eligibility-ai-explanation/eligibilityExplanationCache";

import {
  generateFallbackExplanation,
} from "../../../../supabase/functions/_shared/eligibilityFallback";

import {
  ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS,
  ELIGIBILITY_EXPLANATION_RETRY_COOLDOWN_MS,
} from "../../../../src/constants/eligibility/eligibilityExplanation";

import type {
  ApplicantEligibilityAssessment,
} from "../../../../src/services/eligibility/eligibility";

import type {
  EligibilityExplanation,
  EligibilityExplanationRateLimitReason,
} from "../../../../src/types/eligibilityExplanation";

import { supabase } from "../../../../src/lib/supabase";

// Mock Supabase
jest.mock("../../../../src/lib/supabase", () => ({
  supabase: {
    auth: {
      getSession: jest.fn(),
      onAuthStateChange: jest.fn(),
    },
    functions: {
      invoke: jest.fn(),
    },
  },
}));

const mockGetSession = jest.mocked(
    supabase.auth.getSession
);

const mockInvoke = jest.mocked(
    supabase.functions.invoke
);

const mockOnAuthStateChange = jest.mocked(
    supabase.auth.onAuthStateChange
);

const authStateCallback =
    mockOnAuthStateChange.mock.calls[0][0];

// Test constants
const USER_ID = "user-001";
const SECOND_USER_ID = "user-002";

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

// Test assessment
const createAssessment =
    (): ApplicantEligibilityAssessment => ({
      programCode: "BWE",
      criteriaVersion: 1,
      assessedAt: "2026-12-02T00:00:00.000Z",

      facts: {} as ApplicantEligibilityAssessment["facts"],

      rules: [],

      result: {
        programCode: "BWE",
        status: "potentially_eligible",
        matchedRuleIds: [],
        ruleResults: [],
        matchedConditions: [],
        unmetConditions: [],
        missingInformation: [],
        manualVerification: [],
      },
    });

// Test explanations
const createAIExplanation =
    (): EligibilityExplanation => ({
      explanation:
          "You may meet the preliminary eligibility requirements.",
      nextSteps: [
        "Review the official application requirements.",
        "Ensure your information is accurate.",
      ],
      source: "ai",
    });

const createServerFallback =
    (): EligibilityExplanation => ({
      explanation:
          "Your preliminary assessment is available.",
      nextSteps: [
        "Review your eligibility assessment.",
      ],
      source: "fallback",
    });

// Test rate-limited explanation
const createRateLimitedExplanation = (
    reason: EligibilityExplanationRateLimitReason =
    "user_minute_limit",
    retryAfterSeconds = RATE_LIMIT_RETRY_SECONDS
): EligibilityExplanation => ({
  ...createServerFallback(),

  rateLimit: {
    reason,
    retryAfterSeconds,
    retryAvailableAt: new Date(
        Date.now() + retryAfterSeconds * 1000
    ).toISOString(),
  },
});

const createLocalFallback = () =>
    generateFallbackExplanation(
        "potentially_eligible",
        "en"
    );

// Mock authenticated session
const mockAuthenticatedUser = (
    userId = USER_ID
) => {
  const session = {
    user: {
      id: userId,
    },
  };

  mockGetSession.mockResolvedValue({
    data: {
      session,
    },
    error: null,
  } as never);

  authStateCallback(
      "SIGNED_IN",
      session as never
  );
};

// Mock successful Edge Function response
const mockSuccessfulResponse = (
    explanation = createAIExplanation()
) => {
  mockInvoke.mockResolvedValue({
    data: {
      success: true,
      message: "Explanation generated successfully.",
      data: explanation,
    },
    error: null,
  });
};

// Advance retry cooldown
const advanceCooldown = () => {
  jest.advanceTimersByTime(
      ELIGIBILITY_EXPLANATION_RETRY_COOLDOWN_MS
  );
};

// Verify unavailable result
const expectUnavailableResult = (
    result: Awaited<
        ReturnType<typeof getEligibilityExplanation>
    >
) => {
  expect(result).toEqual({
    explanation: createLocalFallback(),
    attempts: 0,
    remainingAttempts: 0,
    retryAvailableAt: null,
  });
};

// Verify retryable fallback
const expectRetryableFallback = (
    result: Awaited<
        ReturnType<typeof getEligibilityExplanation>
    >
) => {
  expect(result).toEqual({
    explanation: createLocalFallback(),
    attempts: 1,
    remainingAttempts:
        ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS - 1,
    retryAvailableAt:
        INITIAL_TIME +
        ELIGIBILITY_EXPLANATION_RETRY_COOLDOWN_MS,
  });
};

describe("Eligibility Explanation Service", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(INITIAL_TIME);

    mockGetSession.mockReset();
    mockInvoke.mockReset();

    clearEligibilityExplanationCache();

    mockAuthenticatedUser();
    mockSuccessfulResponse();

    jest.spyOn(console, "warn")
        .mockImplementation(() => {});
  });

  afterEach(() => {
    clearEligibilityExplanationCache();

    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  describe("getEligibilityExplanation", () => {
    // Successful responses
    it("should return a successful AI-generated explanation", async () => {
      const result = await getEligibilityExplanation(
          createAssessment(),
          "en"
      );

      expect(result).toEqual({
        explanation: createAIExplanation(),
        attempts: 1,
        remainingAttempts: 0,
        retryAvailableAt: null,
      });

      expect(mockGetSession).toHaveBeenCalledTimes(1);
      expect(mockInvoke).toHaveBeenCalledTimes(1);
    });

    it("should preserve the AI response content", async () => {
      const explanation: EligibilityExplanation = {
        explanation: "A custom AI explanation.",
        nextSteps: [
          "Review the assessment.",
          "Contact the relevant agency.",
        ],
        source: "ai",
      };

      mockSuccessfulResponse(explanation);

      const result = await getEligibilityExplanation(
          createAssessment(),
          "en"
      );

      expect(result.explanation).toEqual(explanation);
    });

    it("should accept a valid server-generated fallback", async () => {
      mockSuccessfulResponse(
          createServerFallback()
      );

      const result = await getEligibilityExplanation(
          createAssessment(),
          "en"
      );

      expect(result).toEqual({
        explanation: createServerFallback(),
        attempts: 1,
        remainingAttempts:
            ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS - 1,
        retryAvailableAt:
            INITIAL_TIME +
            ELIGIBILITY_EXPLANATION_RETRY_COOLDOWN_MS,
      });
    });

    // Request construction
    it("should invoke the correct Edge Function", async () => {
      await getEligibilityExplanation(
          createAssessment(),
          "en"
      );

      expect(mockInvoke).toHaveBeenCalledWith(
          "explain-eligibility",
          {
            body: {
              programCode: "BWE",
              status: "potentially_eligible",
              language: "en",
              matchedRules: [],
              matchedConditions: [],
              unmetConditions: [],
              missingInformation: [],
              manualVerification: [],
            },
          }
      );
    });

    it.each([
      "BA",
      "BAT",
      "BPT",
      "BWE",
      "STR",
    ] as const)(
        "should send the correct programme code for %s",
        async programCode => {
          const assessment = createAssessment();

          assessment.programCode = programCode;
          assessment.result.programCode = programCode;

          await getEligibilityExplanation(
              assessment,
              "en"
          );

          expect(mockInvoke).toHaveBeenCalledWith(
              "explain-eligibility",
              {
                body: expect.objectContaining({
                  programCode,
                }),
              }
          );
        }
    );

    it.each([
      "potentially_eligible",
      "potentially_ineligible",
      "insufficient_information",
      "manual_verification",
    ] as const)(
        "should preserve the eligibility status %s",
        async status => {
          const assessment = createAssessment();

          assessment.result.status = status;

          await getEligibilityExplanation(
              assessment,
              "en"
          );

          expect(mockInvoke).toHaveBeenCalledWith(
              "explain-eligibility",
              {
                body: expect.objectContaining({
                  status,
                }),
              }
          );
        }
    );

    it.each([
      "en",
      "ms",
      "zh",
    ] as const)(
        "should send the requested language %s",
        async language => {
          await getEligibilityExplanation(
              createAssessment(),
              language
          );

          expect(mockInvoke).toHaveBeenCalledWith(
              "explain-eligibility",
              {
                body: expect.objectContaining({
                  language,
                }),
              }
          );
        }
    );

    it("should exclude applicant facts and internal metadata from the request", async () => {
      const assessment = createAssessment();

      await getEligibilityExplanation(
          assessment,
          "en"
      );

      const options = mockInvoke.mock.calls[0][1];

      expect(options?.body).not.toHaveProperty(
          "facts"
      );

      expect(options?.body).not.toHaveProperty(
          "userId"
      );

      expect(options?.body).not.toHaveProperty(
          "assessedAt"
      );

      expect(options?.body).not.toHaveProperty(
          "criteriaVersion"
      );

      expect(options?.body).not.toHaveProperty(
          "rules"
      );

      expect(options?.body).not.toHaveProperty(
          "ruleResults"
      );
    });

    it("should not mutate the original assessment", async () => {
      const assessment = createAssessment();

      const originalAssessment = JSON.parse(
          JSON.stringify(assessment)
      );

      await getEligibilityExplanation(
          assessment,
          "en"
      );

      expect(assessment).toEqual(
          originalAssessment
      );
    });

    // Edge Function errors
    it("should return a local fallback when the Edge Function returns an error", async () => {
      mockInvoke.mockResolvedValue({
        data: null,
        error: new Error("Edge Function failed"),
      });

      const result = await getEligibilityExplanation(
          createAssessment(),
          "en"
      );

      expectRetryableFallback(result);

      expect(mockInvoke).toHaveBeenCalledTimes(1);
    });

    it("should return a local fallback when the request rejects", async () => {
      mockInvoke.mockRejectedValue(
          new Error("Network request failed")
      );

      const result = await getEligibilityExplanation(
          createAssessment(),
          "en"
      );

      expectRetryableFallback(result);
    });

    it("should return a local fallback when invocation throws synchronously", async () => {
      mockInvoke.mockImplementation(() => {
        throw new Error("Unexpected invocation error");
      });

      const result = await getEligibilityExplanation(
          createAssessment(),
          "en"
      );

      expectRetryableFallback(result);
    });

    it("should handle non-Error invocation exceptions", async () => {
      mockInvoke.mockRejectedValue(
          "Unexpected error"
      );

      const result = await getEligibilityExplanation(
          createAssessment(),
          "en"
      );

      expectRetryableFallback(result);
    });

    // Invalid responses
    it.each([
      {
        name: "null response",
        response: null,
      },
      {
        name: "undefined response",
        response: undefined,
      },
      {
        name: "empty response",
        response: {},
      },
      {
        name: "unsuccessful response",
        response: {
          success: false,
          data: createAIExplanation(),
        },
      },
      {
        name: "missing success flag",
        response: {
          data: createAIExplanation(),
        },
      },
      {
        name: "missing explanation data",
        response: {
          success: true,
        },
      },
      {
        name: "null explanation data",
        response: {
          success: true,
          data: null,
        },
      },
      {
        name: "empty explanation",
        response: {
          success: true,
          data: {
            ...createAIExplanation(),
            explanation: "",
          },
        },
      },
      {
        name: "missing next steps",
        response: {
          success: true,
          data: {
            explanation: "Test explanation.",
            source: "ai",
          },
        },
      },
      {
        name: "empty next steps",
        response: {
          success: true,
          data: {
            ...createAIExplanation(),
            nextSteps: [],
          },
        },
      },
      {
        name: "invalid response source",
        response: {
          success: true,
          data: {
            ...createAIExplanation(),
            source: "unknown",
          },
        },
      },
    ])(
        "should return a local fallback for $name",
        async ({ response }) => {
          mockInvoke.mockResolvedValue({
            data: response,
            error: null,
          });

          const result = await getEligibilityExplanation(
              createAssessment(),
              "en"
          );

          expectRetryableFallback(result);
        }
    );

    // Localized fallback
    it.each([
      "en",
      "ms",
      "zh",
    ] as const)(
        "should return a localized fallback in %s when invocation fails",
        async language => {
          mockInvoke.mockRejectedValue(
              new Error("Network error")
          );

          const result = await getEligibilityExplanation(
              createAssessment(),
              language
          );

          expect(result.explanation).toEqual(
              generateFallbackExplanation(
                  "potentially_eligible",
                  language
              )
          );
        }
    );

    it.each([
      "potentially_eligible",
      "potentially_ineligible",
      "insufficient_information",
      "manual_verification",
    ] as const)(
        "should return the correct fallback for %s",
        async status => {
          const assessment = createAssessment();

          assessment.result.status = status;

          mockInvoke.mockRejectedValue(
              new Error("Network error")
          );

          const result = await getEligibilityExplanation(
              assessment,
              "en"
          );

          expect(result.explanation).toEqual(
              generateFallbackExplanation(
                  status,
                  "en"
              )
          );
        }
    );

    // Authentication failures
    it("should return an unavailable result when no session exists", async () => {
      mockGetSession.mockResolvedValue({
        data: {
          session: null,
        },
        error: null,
      });

      const result = await getEligibilityExplanation(
          createAssessment(),
          "en"
      );

      expectUnavailableResult(result);

      expect(mockInvoke).not.toHaveBeenCalled();
    });

    it("should return an unavailable result when session retrieval returns an error", async () => {
      mockGetSession.mockResolvedValue({
        data: {
          session: null,
        },
        error: new Error("Session retrieval failed"),
      } as never);

      const result = await getEligibilityExplanation(
          createAssessment(),
          "en"
      );

      expectUnavailableResult(result);

      expect(mockInvoke).not.toHaveBeenCalled();
    });

    it("should return an unavailable result when the session has no user ID", async () => {
      mockGetSession.mockResolvedValue({
        data: {
          session: {
            user: {
              id: "",
            },
          },
        },
        error: null,
      } as never);

      const result = await getEligibilityExplanation(
          createAssessment(),
          "en"
      );

      expectUnavailableResult(result);

      expect(mockInvoke).not.toHaveBeenCalled();
    });

    it("should handle rejected session retrieval", async () => {
      mockGetSession.mockRejectedValue(
          new Error("Authentication failed")
      );

      const result = await getEligibilityExplanation(
          createAssessment(),
          "en"
      );

      expectUnavailableResult(result);

      expect(mockInvoke).not.toHaveBeenCalled();
    });

    it("should handle non-Error authentication exceptions", async () => {
      mockGetSession.mockRejectedValue(
          "Unexpected authentication error"
      );

      const result = await getEligibilityExplanation(
          createAssessment(),
          "en"
      );

      expectUnavailableResult(result);

      expect(mockInvoke).not.toHaveBeenCalled();
    });

    it("should prevent invocation when the session does not match the active cache user", async () => {
      mockGetSession.mockResolvedValue({
        data: {
          session: {
            user: {
              id: SECOND_USER_ID,
            },
          },
        },
        error: null,
      } as never);

      const result = await getEligibilityExplanation(
          createAssessment(),
          "en"
      );

      expectUnavailableResult(result);

      expect(mockInvoke).not.toHaveBeenCalled();
    });

    // Cache integration
    it("should reuse a successful cached explanation", async () => {
      const firstResult = await getEligibilityExplanation(
          createAssessment(),
          "en"
      );

      const secondResult = await getEligibilityExplanation(
          createAssessment(),
          "en"
      );

      expect(secondResult).toEqual(firstResult);

      expect(mockInvoke).toHaveBeenCalledTimes(1);
    });

    it("should reuse cached explanations after an identical reassessment", async () => {
      const assessment = createAssessment();

      const firstResult = await getEligibilityExplanation(
          assessment,
          "en"
      );

      const reassessment = {
        ...assessment,
        assessedAt: "2026-12-02T01:00:00.000Z",
      };

      const secondResult = await getEligibilityExplanation(
          reassessment,
          "en"
      );

      expect(secondResult).toEqual(firstResult);

      expect(mockInvoke).toHaveBeenCalledTimes(1);
    });

    it("should generate a new explanation when the criteria version changes", async () => {
      const assessment = createAssessment();

      await getEligibilityExplanation(
          assessment,
          "en"
      );

      await getEligibilityExplanation(
          {
            ...assessment,
            criteriaVersion: 2,
          },
          "en"
      );

      expect(mockInvoke).toHaveBeenCalledTimes(2);
    });

    it("should generate a new explanation when the eligibility status changes", async () => {
      const assessment = createAssessment();

      await getEligibilityExplanation(
          assessment,
          "en"
      );

      await getEligibilityExplanation(
          {
            ...assessment,
            result: {
              ...assessment.result,
              status: "potentially_ineligible",
            },
          },
          "en"
      );

      expect(mockInvoke).toHaveBeenCalledTimes(2);
    });

    it("should generate a new explanation when assessment findings change", async () => {
      const assessment = createAssessment();

      await getEligibilityExplanation(
          assessment,
          "en"
      );

      await getEligibilityExplanation(
          {
            ...assessment,
            result: {
              ...assessment.result,
              manualVerification: [
                "Additional verification required.",
              ],
            },
          },
          "en"
      );

      expect(mockInvoke).toHaveBeenCalledTimes(2);
    });

    it("should maintain separate explanations for different programmes", async () => {
      const assessment = createAssessment();

      await getEligibilityExplanation(
          assessment,
          "en"
      );

      await getEligibilityExplanation(
          {
            ...assessment,
            programCode: "BA",
            result: {
              ...assessment.result,
              programCode: "BA",
            },
          },
          "en"
      );

      expect(mockInvoke).toHaveBeenCalledTimes(2);
    });

    it("should maintain separate explanations for different languages", async () => {
      const assessment = createAssessment();

      await getEligibilityExplanation(
          assessment,
          "en"
      );

      await getEligibilityExplanation(
          assessment,
          "ms"
      );

      await getEligibilityExplanation(
          assessment,
          "zh"
      );

      expect(mockInvoke).toHaveBeenCalledTimes(3);
    });

    it("should reuse an existing explanation when switching back to a previous language", async () => {
      const assessment = createAssessment();

      const englishResult = await getEligibilityExplanation(
          assessment,
          "en"
      );

      await getEligibilityExplanation(
          assessment,
          "ms"
      );

      const cachedResult = await getEligibilityExplanation(
          assessment,
          "en"
      );

      expect(cachedResult).toEqual(englishResult);

      expect(mockInvoke).toHaveBeenCalledTimes(2);
    });

    it("should deduplicate concurrent explanation requests", async () => {
      const assessment = createAssessment();

      const results = await Promise.all([
        getEligibilityExplanation(assessment, "en"),
        getEligibilityExplanation(assessment, "en"),
        getEligibilityExplanation(assessment, "en"),
      ]);

      expect(results[0]).toEqual(results[1]);
      expect(results[1]).toEqual(results[2]);

      expect(mockInvoke).toHaveBeenCalledTimes(1);
    });

    // Retry integration
    it("should reuse a cached fallback without retrying automatically", async () => {
      mockSuccessfulResponse(
          createServerFallback()
      );

      const firstResult = await getEligibilityExplanation(
          createAssessment(),
          "en"
      );

      advanceCooldown();

      const secondResult = await getEligibilityExplanation(
          createAssessment(),
          "en"
      );

      expect(secondResult).toEqual(firstResult);

      expect(mockInvoke).toHaveBeenCalledTimes(1);
    });

    it("should prevent retry before the cooldown expires", async () => {
      mockSuccessfulResponse(
          createServerFallback()
      );

      const firstResult = await getEligibilityExplanation(
          createAssessment(),
          "en"
      );

      const retryResult = await getEligibilityExplanation(
          createAssessment(),
          "en",
          true
      );

      expect(retryResult).toEqual(firstResult);

      expect(mockInvoke).toHaveBeenCalledTimes(1);
    });

    it("should allow retry after the cooldown expires", async () => {
      mockSuccessfulResponse(
          createServerFallback()
      );

      await getEligibilityExplanation(
          createAssessment(),
          "en"
      );

      advanceCooldown();

      mockSuccessfulResponse();

      const result = await getEligibilityExplanation(
          createAssessment(),
          "en",
          true
      );

      expect(result).toEqual({
        explanation: createAIExplanation(),
        attempts: 2,
        remainingAttempts: 0,
        retryAvailableAt: null,
      });

      expect(mockInvoke).toHaveBeenCalledTimes(2);
    });

    it("should stop retrying after a successful AI response", async () => {
      await getEligibilityExplanation(
          createAssessment(),
          "en"
      );

      advanceCooldown();

      await getEligibilityExplanation(
          createAssessment(),
          "en",
          true
      );

      expect(mockInvoke).toHaveBeenCalledTimes(1);
    });

    it("should enforce the maximum number of counted explanation attempts per cache entry", async () => {
      mockSuccessfulResponse(
          createServerFallback()
      );

      let result = await getEligibilityExplanation(
          createAssessment(),
          "en"
      );

      for (
          let attempt = 1;
          attempt < ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS;
          attempt += 1
      ) {
        advanceCooldown();

        result = await getEligibilityExplanation(
            createAssessment(),
            "en",
            true
        );
      }

      expect(result.attempts).toBe(
          ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS
      );

      expect(result.remainingAttempts).toBe(0);
      expect(result.retryAvailableAt).toBeNull();

      advanceCooldown();

      await getEligibilityExplanation(
          createAssessment(),
          "en",
          true
      );

      expect(mockInvoke).toHaveBeenCalledTimes(
          ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS
      );
    });

    it("should allow recovery from a network failure through retry", async () => {
      mockInvoke.mockRejectedValueOnce(
          new Error("Network failure")
      );

      const firstResult = await getEligibilityExplanation(
          createAssessment(),
          "en"
      );

      expect(firstResult.explanation.source).toBe(
          "fallback"
      );

      advanceCooldown();

      const retryResult = await getEligibilityExplanation(
          createAssessment(),
          "en",
          true
      );

      expect(retryResult.explanation.source).toBe("ai");
      expect(retryResult.attempts).toBe(2);
      expect(retryResult.remainingAttempts).toBe(0);

      expect(mockInvoke).toHaveBeenCalledTimes(2);
    });

    describe("Rate limiting integration", () => {
      // Valid rate limit responses
      it.each(RATE_LIMIT_REASONS)(
          "should preserve the %s rate limit response",
          async reason => {
            const explanation =
                createRateLimitedExplanation(reason);

            mockSuccessfulResponse(explanation);

            const result = await getEligibilityExplanation(
                createAssessment(),
                "en"
            );

            expect(result).toEqual({
              explanation,
              attempts: 0,
              remainingAttempts:
              ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS,
              retryAvailableAt:
                  INITIAL_TIME +
                  RATE_LIMIT_RETRY_SECONDS * 1000,
            });

            expect(mockInvoke).toHaveBeenCalledTimes(1);
          }
      );

      // Dynamic retry cooldown
      it.each([
        1,
        30,
        60,
        3600,
        86400,
      ])(
          "should respect a server retry duration of %i seconds",
          async retryAfterSeconds => {
            const explanation =
                createRateLimitedExplanation(
                    "user_minute_limit",
                    retryAfterSeconds
                );

            mockSuccessfulResponse(explanation);

            const result = await getEligibilityExplanation(
                createAssessment(),
                "en"
            );

            expect(result.retryAvailableAt).toBe(
                INITIAL_TIME + retryAfterSeconds * 1000
            );

            expect(result.attempts).toBe(0);

            expect(result.remainingAttempts).toBe(
                ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS
            );
          }
      );

      it("should calculate the cooldown using the client receipt time", async () => {
        const explanation =
            createRateLimitedExplanation();

        const response: EligibilityExplanation = {
          ...explanation,

          rateLimit: {
            reason: "user_minute_limit",
            retryAfterSeconds: 60,
            retryAvailableAt:
                "2026-12-02T08:01:00.000Z",
          },
        };

        mockSuccessfulResponse(response);

        const result = await getEligibilityExplanation(
            createAssessment(),
            "en"
        );

        expect(result.explanation).toEqual(response);

        expect(result.retryAvailableAt).toBe(
            INITIAL_TIME + 60_000
        );
      });

      // Cached rate limit responses
      it("should reuse a cached rate-limited explanation", async () => {
        mockSuccessfulResponse(
            createRateLimitedExplanation()
        );

        const firstResult = await getEligibilityExplanation(
            createAssessment(),
            "en"
        );

        const secondResult = await getEligibilityExplanation(
            createAssessment(),
            "en"
        );

        expect(secondResult).toEqual(firstResult);

        expect(mockInvoke).toHaveBeenCalledTimes(1);
      });

      it("should not automatically retry after a rate limit cooldown expires", async () => {
        mockSuccessfulResponse(
            createRateLimitedExplanation()
        );

        const firstResult = await getEligibilityExplanation(
            createAssessment(),
            "en"
        );

        jest.advanceTimersByTime(
            RATE_LIMIT_RETRY_SECONDS * 1000
        );

        mockSuccessfulResponse();

        const secondResult = await getEligibilityExplanation(
            createAssessment(),
            "en"
        );

        expect(secondResult).toEqual(firstResult);

        expect(mockInvoke).toHaveBeenCalledTimes(1);
      });

      it("should reuse a rate-limited explanation after an identical reassessment", async () => {
        mockSuccessfulResponse(
            createRateLimitedExplanation()
        );

        const assessment = createAssessment();

        const firstResult = await getEligibilityExplanation(
            assessment,
            "en"
        );

        const secondResult = await getEligibilityExplanation(
            {
              ...assessment,
              assessedAt: "2026-12-02T01:00:00.000Z",
            },
            "en"
        );

        expect(secondResult).toEqual(firstResult);

        expect(mockInvoke).toHaveBeenCalledTimes(1);
      });

      // Retry restrictions
      it("should prevent retry before the server cooldown expires", async () => {
        mockSuccessfulResponse(
            createRateLimitedExplanation()
        );

        const firstResult = await getEligibilityExplanation(
            createAssessment(),
            "en"
        );

        jest.advanceTimersByTime(
            RATE_LIMIT_RETRY_SECONDS * 1000 - 1
        );

        const retryResult = await getEligibilityExplanation(
            createAssessment(),
            "en",
            true
        );

        expect(retryResult).toEqual(firstResult);

        expect(mockInvoke).toHaveBeenCalledTimes(1);
      });

      it("should prevent retry after the default cooldown when the server cooldown is longer", async () => {
        mockSuccessfulResponse(
            createRateLimitedExplanation(
                "user_hourly_limit",
                3600
            )
        );

        const firstResult = await getEligibilityExplanation(
            createAssessment(),
            "en"
        );

        advanceCooldown();

        const retryResult = await getEligibilityExplanation(
            createAssessment(),
            "en",
            true
        );

        expect(retryResult).toEqual(firstResult);

        expect(mockInvoke).toHaveBeenCalledTimes(1);
      });

      it("should allow retry at the exact server cooldown boundary", async () => {
        mockSuccessfulResponse(
            createRateLimitedExplanation()
        );

        await getEligibilityExplanation(
            createAssessment(),
            "en"
        );

        jest.advanceTimersByTime(
            RATE_LIMIT_RETRY_SECONDS * 1000
        );

        mockSuccessfulResponse();

        const result = await getEligibilityExplanation(
            createAssessment(),
            "en",
            true
        );

        expect(result).toEqual({
          explanation: createAIExplanation(),
          attempts: 1,
          remainingAttempts: 0,
          retryAvailableAt: null,
        });

        expect(mockInvoke).toHaveBeenCalledTimes(2);
      });

      it("should allow retry before the default cooldown when the server cooldown is shorter", async () => {
        mockSuccessfulResponse(
            createRateLimitedExplanation(
                "user_minute_limit",
                1
            )
        );

        await getEligibilityExplanation(
            createAssessment(),
            "en"
        );

        jest.advanceTimersByTime(1000);

        mockSuccessfulResponse();

        const result = await getEligibilityExplanation(
            createAssessment(),
            "en",
            true
        );

        expect(result.explanation.source).toBe("ai");
        expect(result.attempts).toBe(1);
        expect(result.retryAvailableAt).toBeNull();

        expect(mockInvoke).toHaveBeenCalledTimes(2);
      });

      // Attempt accounting
      it("should not consume attempts during repeated rate limit responses", async () => {
        const assessment = createAssessment();

        mockSuccessfulResponse(
            createRateLimitedExplanation()
        );

        let result = await getEligibilityExplanation(
            assessment,
            "en"
        );

        for (
            let index = 0;
            index < 5;
            index += 1
        ) {
          jest.advanceTimersByTime(
              RATE_LIMIT_RETRY_SECONDS * 1000
          );

          mockSuccessfulResponse(
              createRateLimitedExplanation()
          );

          result = await getEligibilityExplanation(
              assessment,
              "en",
              true
          );

          expect(result.attempts).toBe(0);

          expect(result.remainingAttempts).toBe(
              ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS
          );
        }

        expect(mockInvoke).toHaveBeenCalledTimes(6);
      });

      it("should preserve previously consumed attempts when a retry is rate limited", async () => {
        mockSuccessfulResponse(
            createServerFallback()
        );

        const firstResult = await getEligibilityExplanation(
            createAssessment(),
            "en"
        );

        expect(firstResult.attempts).toBe(1);

        advanceCooldown();

        const explanation =
            createRateLimitedExplanation();

        mockSuccessfulResponse(explanation);

        const result = await getEligibilityExplanation(
            createAssessment(),
            "en",
            true
        );

        expect(result).toEqual({
          explanation,
          attempts: 1,
          remainingAttempts:
              ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS - 1,
          retryAvailableAt:
              INITIAL_TIME +
              ELIGIBILITY_EXPLANATION_RETRY_COOLDOWN_MS +
              RATE_LIMIT_RETRY_SECONDS * 1000,
        });

        expect(mockInvoke).toHaveBeenCalledTimes(2);
      });

      it("should count an ordinary fallback after quota recovery", async () => {
        mockSuccessfulResponse(
            createRateLimitedExplanation()
        );

        await getEligibilityExplanation(
            createAssessment(),
            "en"
        );

        jest.advanceTimersByTime(
            RATE_LIMIT_RETRY_SECONDS * 1000
        );

        mockSuccessfulResponse(
            createServerFallback()
        );

        const result = await getEligibilityExplanation(
            createAssessment(),
            "en",
            true
        );

        expect(result).toEqual({
          explanation: createServerFallback(),
          attempts: 1,
          remainingAttempts:
              ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS - 1,
          retryAvailableAt:
              INITIAL_TIME +
              RATE_LIMIT_RETRY_SECONDS * 1000 +
              ELIGIBILITY_EXPLANATION_RETRY_COOLDOWN_MS,
        });

        expect(result.explanation.rateLimit)
            .toBeUndefined();

        expect(mockInvoke).toHaveBeenCalledTimes(2);
      });

      it("should enforce the attempt limit after quota recovery", async () => {
        mockSuccessfulResponse(
            createRateLimitedExplanation()
        );

        const assessment = createAssessment();

        await getEligibilityExplanation(
            assessment,
            "en"
        );

        jest.advanceTimersByTime(
            RATE_LIMIT_RETRY_SECONDS * 1000
        );

        mockSuccessfulResponse(
            createServerFallback()
        );

        let result = await getEligibilityExplanation(
            assessment,
            "en",
            true
        );

        for (
            let attempt = 1;
            attempt < ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS;
            attempt += 1
        ) {
          advanceCooldown();

          result = await getEligibilityExplanation(
              assessment,
              "en",
              true
          );
        }

        expect(result.attempts).toBe(
            ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS
        );

        expect(result.remainingAttempts).toBe(0);
        expect(result.retryAvailableAt).toBeNull();

        advanceCooldown();

        const blockedResult = await getEligibilityExplanation(
            assessment,
            "en",
            true
        );

        expect(blockedResult).toEqual(result);

        expect(mockInvoke).toHaveBeenCalledTimes(
            ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS + 1
        );
      });

      // Updated server cooldown
      it("should replace the previous cooldown when another rate limit response is received", async () => {
        mockSuccessfulResponse(
            createRateLimitedExplanation(
                "user_minute_limit",
                60
            )
        );

        await getEligibilityExplanation(
            createAssessment(),
            "en"
        );

        jest.advanceTimersByTime(60_000);

        const explanation =
            createRateLimitedExplanation(
                "user_hourly_limit",
                3600
            );

        mockSuccessfulResponse(explanation);

        const result = await getEligibilityExplanation(
            createAssessment(),
            "en",
            true
        );

        expect(result.explanation).toEqual(explanation);
        expect(result.attempts).toBe(0);

        expect(result.retryAvailableAt).toBe(
            INITIAL_TIME + 60_000 + 3_600_000
        );

        expect(mockInvoke).toHaveBeenCalledTimes(2);
      });

      // Rate limiter recovery
      it("should allow recovery when the rate limiter becomes available", async () => {
        mockSuccessfulResponse(
            createRateLimitedExplanation(
                "rate_limiter_unavailable",
                30
            )
        );

        const firstResult = await getEligibilityExplanation(
            createAssessment(),
            "en"
        );

        expect(firstResult.attempts).toBe(0);

        advanceCooldown();

        mockSuccessfulResponse();

        const result = await getEligibilityExplanation(
            createAssessment(),
            "en",
            true
        );

        expect(result).toEqual({
          explanation: createAIExplanation(),
          attempts: 1,
          remainingAttempts: 0,
          retryAvailableAt: null,
        });

        expect(mockInvoke).toHaveBeenCalledTimes(2);
      });

      it("should reuse a successful AI explanation after quota recovery", async () => {
        mockSuccessfulResponse(
            createRateLimitedExplanation()
        );

        const assessment = createAssessment();

        await getEligibilityExplanation(
            assessment,
            "en"
        );

        jest.advanceTimersByTime(
            RATE_LIMIT_RETRY_SECONDS * 1000
        );

        mockSuccessfulResponse();

        const recoveredResult = await getEligibilityExplanation(
            assessment,
            "en",
            true
        );

        const cachedResult = await getEligibilityExplanation(
            assessment,
            "en"
        );

        const retryResult = await getEligibilityExplanation(
            assessment,
            "en",
            true
        );

        expect(cachedResult).toEqual(recoveredResult);
        expect(retryResult).toEqual(recoveredResult);

        expect(mockInvoke).toHaveBeenCalledTimes(2);
      });

      // Invalid rate limit metadata
      it.each([
        {
          name: "null metadata",
          rateLimit: null,
        },
        {
          name: "empty metadata",
          rateLimit: {},
        },
        {
          name: "string metadata",
          rateLimit: "user_minute_limit",
        },
        {
          name: "unknown reason",
          rateLimit: {
            reason: "unknown_limit",
            retryAfterSeconds: 60,
            retryAvailableAt:
                "2026-12-02T00:01:00.000Z",
          },
        },
        {
          name: "missing reason",
          rateLimit: {
            retryAfterSeconds: 60,
            retryAvailableAt:
                "2026-12-02T00:01:00.000Z",
          },
        },
        {
          name: "missing retry duration",
          rateLimit: {
            reason: "user_minute_limit",
            retryAvailableAt:
                "2026-12-02T00:01:00.000Z",
          },
        },
        {
          name: "zero retry duration",
          rateLimit: {
            reason: "user_minute_limit",
            retryAfterSeconds: 0,
            retryAvailableAt:
                "2026-12-02T00:01:00.000Z",
          },
        },
        {
          name: "negative retry duration",
          rateLimit: {
            reason: "user_minute_limit",
            retryAfterSeconds: -1,
            retryAvailableAt:
                "2026-12-02T00:01:00.000Z",
          },
        },
        {
          name: "fractional retry duration",
          rateLimit: {
            reason: "user_minute_limit",
            retryAfterSeconds: 1.5,
            retryAvailableAt:
                "2026-12-02T00:01:00.000Z",
          },
        },
        {
          name: "string retry duration",
          rateLimit: {
            reason: "user_minute_limit",
            retryAfterSeconds: "60",
            retryAvailableAt:
                "2026-12-02T00:01:00.000Z",
          },
        },
        {
          name: "missing retry timestamp",
          rateLimit: {
            reason: "user_minute_limit",
            retryAfterSeconds: 60,
          },
        },
        {
          name: "invalid retry timestamp",
          rateLimit: {
            reason: "user_minute_limit",
            retryAfterSeconds: 60,
            retryAvailableAt: "invalid-date",
          },
        },
      ])(
          "should return an ordinary local fallback for $name",
          async ({ rateLimit }) => {
            mockInvoke.mockResolvedValue({
              data: {
                success: true,

                data: {
                  ...createServerFallback(),
                  rateLimit,
                },
              },
              error: null,
            });

            const result = await getEligibilityExplanation(
                createAssessment(),
                "en"
            );

            expectRetryableFallback(result);

            expect(result.explanation.rateLimit)
                .toBeUndefined();

            expect(mockInvoke).toHaveBeenCalledTimes(1);
          }
      );

      it("should reject rate limit metadata attached to an AI response", async () => {
        mockSuccessfulResponse({
          ...createRateLimitedExplanation(),
          source: "ai",
        });

        const result = await getEligibilityExplanation(
            createAssessment(),
            "en"
        );

        expectRetryableFallback(result);

        expect(result.explanation.rateLimit)
            .toBeUndefined();
      });

      it("should prioritize invocation errors over valid rate limit metadata", async () => {
        mockInvoke.mockResolvedValue({
          data: {
            success: true,
            data: createRateLimitedExplanation(),
          },
          error: new Error("Edge Function failed"),
        } as never);

        const result = await getEligibilityExplanation(
            createAssessment(),
            "en"
        );

        expectRetryableFallback(result);
      });

      // Localized responses
      it.each([
        "en",
        "ms",
        "zh",
      ] as const)(
          "should preserve a localized rate-limited explanation in %s",
          async language => {
            const explanation: EligibilityExplanation = {
              ...generateFallbackExplanation(
                  "potentially_eligible",
                  language
              ),

              rateLimit: {
                reason: "user_minute_limit",
                retryAfterSeconds: 60,
                retryAvailableAt:
                    "2026-12-02T00:01:00.000Z",
              },
            };

            mockSuccessfulResponse(explanation);

            const result = await getEligibilityExplanation(
                createAssessment(),
                language
            );

            expect(result.explanation).toEqual(explanation);
            expect(result.attempts).toBe(0);

            expect(result.remainingAttempts).toBe(
                ELIGIBILITY_EXPLANATION_MAX_ATTEMPTS
            );
          }
      );

      // Concurrent requests
      it("should deduplicate concurrent rate-limited requests", async () => {
        mockSuccessfulResponse(
            createRateLimitedExplanation()
        );

        const assessment = createAssessment();

        const results = await Promise.all([
          getEligibilityExplanation(assessment, "en"),
          getEligibilityExplanation(assessment, "en"),
          getEligibilityExplanation(assessment, "en"),
        ]);

        expect(results[0]).toEqual(results[1]);
        expect(results[1]).toEqual(results[2]);

        expect(results[0].attempts).toBe(0);

        expect(mockInvoke).toHaveBeenCalledTimes(1);
      });

      it("should deduplicate concurrent retries after quota recovery", async () => {
        mockSuccessfulResponse(
            createRateLimitedExplanation()
        );

        const assessment = createAssessment();

        await getEligibilityExplanation(
            assessment,
            "en"
        );

        jest.advanceTimersByTime(
            RATE_LIMIT_RETRY_SECONDS * 1000
        );

        mockSuccessfulResponse();

        const results = await Promise.all([
          getEligibilityExplanation(assessment, "en", true),
          getEligibilityExplanation(assessment, "en", true),
          getEligibilityExplanation(assessment, "en", true),
        ]);

        expect(results[0]).toEqual(results[1]);
        expect(results[1]).toEqual(results[2]);

        expect(results[0].explanation.source).toBe("ai");
        expect(results[0].attempts).toBe(1);

        expect(mockInvoke).toHaveBeenCalledTimes(2);
      });

      // Applicant isolation
      it("should not reuse another applicant's rate-limited explanation", async () => {
        mockSuccessfulResponse(
            createRateLimitedExplanation()
        );

        await getEligibilityExplanation(
            createAssessment(),
            "en"
        );

        mockAuthenticatedUser(SECOND_USER_ID);

        mockSuccessfulResponse();

        const result = await getEligibilityExplanation(
            createAssessment(),
            "en"
        );

        expect(result.explanation.source).toBe("ai");
        expect(result.attempts).toBe(1);
        expect(result.retryAvailableAt).toBeNull();

        expect(mockInvoke).toHaveBeenCalledTimes(2);
      });

      it("should clear a rate-limited explanation after logout", async () => {
        mockSuccessfulResponse(
            createRateLimitedExplanation()
        );

        await getEligibilityExplanation(
            createAssessment(),
            "en"
        );

        authStateCallback("SIGNED_OUT", null);

        mockAuthenticatedUser();

        mockSuccessfulResponse();

        const result = await getEligibilityExplanation(
            createAssessment(),
            "en"
        );

        expect(result.explanation.source).toBe("ai");
        expect(result.attempts).toBe(1);
        expect(result.retryAvailableAt).toBeNull();

        expect(mockInvoke).toHaveBeenCalledTimes(2);
      });
    });

    // Applicant isolation
    it("should generate a separate explanation after switching accounts", async () => {
      await getEligibilityExplanation(
          createAssessment(),
          "en"
      );

      mockAuthenticatedUser(SECOND_USER_ID);

      const result = await getEligibilityExplanation(
          createAssessment(),
          "en"
      );

      expect(result.attempts).toBe(1);

      expect(mockInvoke).toHaveBeenCalledTimes(2);
    });

    it("should prevent generation after logout", async () => {
      await getEligibilityExplanation(
          createAssessment(),
          "en"
      );

      authStateCallback("SIGNED_OUT", null);

      mockGetSession.mockResolvedValue({
        data: {
          session: null,
        },
        error: null,
      });

      const result = await getEligibilityExplanation(
          createAssessment(),
          "en"
      );

      expectUnavailableResult(result);

      expect(mockInvoke).toHaveBeenCalledTimes(1);
    });

    it("should generate a new explanation after signing in again", async () => {
      await getEligibilityExplanation(
          createAssessment(),
          "en"
      );

      authStateCallback("SIGNED_OUT", null);

      mockAuthenticatedUser();

      await getEligibilityExplanation(
          createAssessment(),
          "en"
      );

      expect(mockInvoke).toHaveBeenCalledTimes(2);
    });

    it("should not restore a previous applicant's cache after switching back", async () => {
      await getEligibilityExplanation(
          createAssessment(),
          "en"
      );

      mockAuthenticatedUser(SECOND_USER_ID);

      await getEligibilityExplanation(
          createAssessment(),
          "en"
      );

      mockAuthenticatedUser(USER_ID);

      await getEligibilityExplanation(
          createAssessment(),
          "en"
      );

      expect(mockInvoke).toHaveBeenCalledTimes(3);
    });
  });
});
