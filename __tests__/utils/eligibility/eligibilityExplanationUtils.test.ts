import { describe, it, expect } from "@jest/globals";

import {
  buildExplanationRequest,
  buildExplanationCacheKey,
  isValidExplanation,
} from "../../../src/utils/eligibility/eligibilityExplanationUtils.ts";

import {
  ELIGIBILITY_EXPLANATION_CACHE_VERSION,
  ELIGIBILITY_EXPLANATION_MAX_ITEMS,
  ELIGIBILITY_EXPLANATION_MAX_DESCRIPTION_LENGTH,
  ELIGIBILITY_EXPLANATION_MAX_LENGTH,
  ELIGIBILITY_EXPLANATION_MAX_NEXT_STEPS,
  ELIGIBILITY_EXPLANATION_MAX_STEP_LENGTH,
} from "../../../src/constants/eligibility/eligibilityExplanation.ts";

import type {
  ApplicantEligibilityAssessment,
  SupportedProgramCode,
} from "../../../src/services/eligibility/eligibility.ts";

import type {
  EligibilityConditionResult,
  EligibilityStatus,
} from "../../../src/types/eligibility.ts";

import type {
  EligibilityExplanation,
  EligibilityExplanationRequest,
  EligibilityExplanationRateLimit,
  EligibilityExplanationRateLimitReason,
} from "../../../src/types/eligibilityExplanation.ts";

import type {
  SupportedLanguage,
} from "../../../src/i18n/types.ts";

// Test data
const createCondition = (
    description: string,
    reason?: EligibilityConditionResult["reason"]
): EligibilityConditionResult => ({
  conditionId: "TEST-CONDITION",
  field: "age" as EligibilityConditionResult["field"],
  passed: reason ? null : true,
  description,
  reason,
});

const createAssessment = (
    programCode: SupportedProgramCode = "BWE",
    status: EligibilityStatus = "potentially_eligible"
): ApplicantEligibilityAssessment => ({
  programCode,
  criteriaVersion: 1,
  assessedAt: "2026-12-01T00:00:00.000Z",

  facts: {} as ApplicantEligibilityAssessment["facts"],

  rules: [
    {
      id: "TEST-001",
      programCode,
      name: "Age requirement",
    },
    {
      id: "TEST-002",
      programCode,
      name: "Citizenship requirement",
    },
    {
      id: "TEST-003",
      programCode,
      name: "Alternative eligibility requirement",
    },
  ] as ApplicantEligibilityAssessment["rules"],

  result: {
    programCode,
    status,
    matchedRuleIds: [
      "TEST-001",
      "TEST-002",
    ],
    ruleResults: [],
    matchedConditions: [
      createCondition("Age requirement satisfied"),
      createCondition("Citizenship requirement satisfied"),
    ],
    unmetConditions: [],
    missingInformation: [],
    manualVerification: [],
  },
});

const createRequest = (): EligibilityExplanationRequest =>
    buildExplanationRequest(createAssessment(), "en");

const createExplanation = (): EligibilityExplanation => ({
  explanation:
      "Your assessment indicates that you may meet the preliminary requirements.",
  nextSteps: [
    "Review your applicant information.",
    "Confirm the application requirements.",
  ],
  source: "ai",
});

// Rate limit test data
const RATE_LIMIT_REASONS: EligibilityExplanationRateLimitReason[] = [
  "global_minute_limit",
  "global_daily_limit",
  "user_minute_limit",
  "user_hourly_limit",
  "user_daily_limit",
  "rate_limiter_unavailable",
];

const createRateLimit = (
    reason: EligibilityExplanationRateLimitReason =
    "user_minute_limit"
): EligibilityExplanationRateLimit => ({
  reason,
  retryAfterSeconds: 60,
  retryAvailableAt: "2026-12-02T08:01:00.000Z",
});

const createRateLimitedExplanation = (
    reason: EligibilityExplanationRateLimitReason =
    "user_minute_limit"
): EligibilityExplanation => ({
  ...createExplanation(),
  source: "fallback",
  rateLimit: createRateLimit(reason),
});

describe("Eligibility Explanation Utilities", () => {
  describe("buildExplanationRequest", () => {
    // Request construction
    it("should build the explanation request correctly", () => {
      const result = buildExplanationRequest(
          createAssessment(),
          "en"
      );

      expect(result).toEqual({
        programCode: "BWE",
        status: "potentially_eligible",
        language: "en",
        matchedRules: [
          "Age requirement",
          "Citizenship requirement",
        ],
        matchedConditions: [
          "Age requirement satisfied",
          "Citizenship requirement satisfied",
        ],
        unmetConditions: [],
        missingInformation: [],
        manualVerification: [],
      });
    });

    it("should include only matched rule names", () => {
      const result = buildExplanationRequest(
          createAssessment(),
          "en"
      );

      expect(result.matchedRules).toEqual([
        "Age requirement",
        "Citizenship requirement",
      ]);

      expect(result.matchedRules).not.toContain(
          "Alternative eligibility requirement"
      );
    });

    it("should ignore unknown matched rule IDs", () => {
      const assessment = createAssessment();

      assessment.result.matchedRuleIds.push(
          "UNKNOWN-RULE"
      );

      const result = buildExplanationRequest(
          assessment,
          "en"
      );

      expect(result.matchedRules).toEqual([
        "Age requirement",
        "Citizenship requirement",
      ]);
    });

    // Programme coverage
    const programCodes: SupportedProgramCode[] = [
      "BA",
      "BAT",
      "BPT",
      "BWE",
      "STR",
    ];

    it.each(programCodes)(
        "should support the %s programme",
        programCode => {
          const result = buildExplanationRequest(
              createAssessment(programCode),
              "en"
          );

          expect(result.programCode).toBe(programCode);
        }
    );

    // Status coverage
    const statuses: EligibilityStatus[] = [
      "potentially_eligible",
      "potentially_ineligible",
      "insufficient_information",
      "manual_verification",
    ];

    it.each(statuses)(
        "should preserve the %s status",
        status => {
          const result = buildExplanationRequest(
              createAssessment("BWE", status),
              "en"
          );

          expect(result.status).toBe(status);
        }
    );

    // Language coverage
    const languages: SupportedLanguage[] = [
      "en",
      "ms",
      "zh",
    ];

    it.each(languages)(
        "should preserve the requested %s language",
        language => {
          const result = buildExplanationRequest(
              createAssessment(),
              language
          );

          expect(result.language).toBe(language);
        }
    );

    // Description normalisation
    it("should remove duplicate matched conditions", () => {
      const assessment = createAssessment();

      assessment.result.matchedConditions = [
        createCondition("Age requirement satisfied"),
        createCondition("Age requirement satisfied"),
        createCondition("Citizenship requirement satisfied"),
      ];

      const result = buildExplanationRequest(
          assessment,
          "en"
      );

      expect(result.matchedConditions).toEqual([
        "Age requirement satisfied",
        "Citizenship requirement satisfied",
      ]);
    });

    it("should trim whitespace from descriptions", () => {
      const assessment = createAssessment();

      assessment.result.matchedConditions = [
        createCondition("  Age requirement satisfied  "),
      ];

      const result = buildExplanationRequest(
          assessment,
          "en"
      );

      expect(result.matchedConditions).toEqual([
        "Age requirement satisfied",
      ]);
    });

    it("should remove empty and whitespace-only descriptions", () => {
      const assessment = createAssessment();

      assessment.result.matchedConditions = [
        createCondition(""),
        createCondition("   "),
        createCondition("Age requirement satisfied"),
      ];

      const result = buildExplanationRequest(
          assessment,
          "en"
      );

      expect(result.matchedConditions).toEqual([
        "Age requirement satisfied",
      ]);
    });

    it("should remove duplicates after trimming descriptions", () => {
      const assessment = createAssessment();

      assessment.result.matchedConditions = [
        createCondition("Age requirement satisfied"),
        createCondition(" Age requirement satisfied "),
      ];

      const result = buildExplanationRequest(
          assessment,
          "en"
      );

      expect(result.matchedConditions).toEqual([
        "Age requirement satisfied",
      ]);
    });

    it("should normalise unmet condition descriptions", () => {
      const assessment = createAssessment();

      assessment.result.unmetConditions = [
        {
          ...createCondition(" Income condition not satisfied "),
          passed: false,
        },
        {
          ...createCondition("Income condition not satisfied"),
          passed: false,
        },
      ];

      const result = buildExplanationRequest(
          assessment,
          "en"
      );

      expect(result.unmetConditions).toEqual([
        "Income condition not satisfied",
      ]);
    });

    it("should normalise matched rule names", () => {
      const assessment = createAssessment();

      assessment.rules[0].name = " Age requirement ";
      assessment.rules[1].name = "Age requirement";

      const result = buildExplanationRequest(
          assessment,
          "en"
      );

      expect(result.matchedRules).toEqual([
        "Age requirement",
      ]);
    });

    it("should normalise manual verification descriptions", () => {
      const assessment = createAssessment();

      assessment.result.manualVerification = [
        " Further verification required ",
        "Further verification required",
        "",
        "   ",
      ];

      const result = buildExplanationRequest(
          assessment,
          "en"
      );

      expect(result.manualVerification).toEqual([
        "Further verification required",
      ]);
    });

    // Missing information
    it("should identify missing applicant information", () => {
      const assessment = createAssessment();

      assessment.result.missingInformation = [
        createCondition(
            "Household income",
            "missing_information"
        ),
      ];

      const result = buildExplanationRequest(
          assessment,
          "en"
      );

      expect(result.missingInformation).toEqual([
        "Missing information: Household income",
      ]);
    });

    it("should identify unavailable system thresholds", () => {
      const assessment = createAssessment();

      assessment.result.missingInformation = [
        createCondition(
            "Household income threshold",
            "missing_threshold"
        ),
      ];

      const result = buildExplanationRequest(
          assessment,
          "en"
      );

      expect(result.missingInformation).toEqual([
        "System threshold unavailable: Household income threshold",
      ]);
    });

    it("should identify conditions that cannot be evaluated", () => {
      const assessment = createAssessment();

      assessment.result.missingInformation = [
        createCondition(
            "Medical assessment",
            "cannot_evaluate"
        ),
      ];

      const result = buildExplanationRequest(
          assessment,
          "en"
      );

      expect(result.missingInformation).toEqual([
        "Unable to evaluate: Medical assessment",
      ]);
    });

    it("should classify missing conditions without a reason as missing information", () => {
      const assessment = createAssessment();

      assessment.result.missingInformation = [
        {
          ...createCondition("Residence information"),
          passed: null,
        },
      ];

      const result = buildExplanationRequest(
          assessment,
          "en"
      );

      expect(result.missingInformation).toEqual([
        "Missing information: Residence information",
      ]);
    });

    it("should preserve different missing information categories", () => {
      const assessment = createAssessment();

      assessment.result.missingInformation = [
        createCondition(
            "Household income",
            "missing_information"
        ),
        createCondition(
            "Income threshold",
            "missing_threshold"
        ),
        createCondition(
            "Medical assessment",
            "cannot_evaluate"
        ),
      ];

      const result = buildExplanationRequest(
          assessment,
          "en"
      );

      expect(result.missingInformation).toEqual([
        "Missing information: Household income",
        "System threshold unavailable: Income threshold",
        "Unable to evaluate: Medical assessment",
      ]);
    });

    it("should remove duplicate missing information", () => {
      const assessment = createAssessment();

      assessment.result.missingInformation = [
        createCondition(
            "Household income",
            "missing_information"
        ),
        createCondition(
            "Household income",
            "missing_information"
        ),
      ];

      const result = buildExplanationRequest(
          assessment,
          "en"
      );

      expect(result.missingInformation).toEqual([
        "Missing information: Household income",
      ]);
    });

    // Boundary testing
    it("should accept descriptions at the maximum length", () => {
      const assessment = createAssessment();

      const description = "A".repeat(
          ELIGIBILITY_EXPLANATION_MAX_DESCRIPTION_LENGTH
      );

      assessment.result.matchedConditions = [
        createCondition(description),
      ];

      const result = buildExplanationRequest(
          assessment,
          "en"
      );

      expect(result.matchedConditions).toEqual([
        description,
      ]);
    });

    it("should truncate descriptions exceeding the maximum length", () => {
      const assessment = createAssessment();

      assessment.result.matchedConditions = [
        createCondition(
            "A".repeat(
                ELIGIBILITY_EXPLANATION_MAX_DESCRIPTION_LENGTH + 1
            )
        ),
      ];

      const result = buildExplanationRequest(
          assessment,
          "en"
      );

      expect(result.matchedConditions[0]).toHaveLength(
          ELIGIBILITY_EXPLANATION_MAX_DESCRIPTION_LENGTH
      );
    });

    it("should accept the maximum number of descriptions", () => {
      const assessment = createAssessment();

      assessment.result.matchedConditions = Array.from(
          {
            length: ELIGIBILITY_EXPLANATION_MAX_ITEMS,
          },
          (_, index) =>
              createCondition(`Condition ${index}`)
      );

      const result = buildExplanationRequest(
          assessment,
          "en"
      );

      expect(result.matchedConditions).toHaveLength(
          ELIGIBILITY_EXPLANATION_MAX_ITEMS
      );
    });

    it("should limit descriptions exceeding the maximum number", () => {
      const assessment = createAssessment();

      assessment.result.matchedConditions = Array.from(
          {
            length: ELIGIBILITY_EXPLANATION_MAX_ITEMS + 1,
          },
          (_, index) =>
              createCondition(`Condition ${index}`)
      );

      const result = buildExplanationRequest(
          assessment,
          "en"
      );

      expect(result.matchedConditions).toHaveLength(
          ELIGIBILITY_EXPLANATION_MAX_ITEMS
      );
    });

    // Data minimisation
    it("should exclude raw applicant facts and internal assessment metadata", () => {
      const result = buildExplanationRequest(
          createAssessment(),
          "en"
      );

      expect(result).not.toHaveProperty("facts");
      expect(result).not.toHaveProperty("rules");
      expect(result).not.toHaveProperty("result");
      expect(result).not.toHaveProperty("assessedAt");
      expect(result).not.toHaveProperty("criteriaVersion");
      expect(result).not.toHaveProperty("matchedRuleIds");
      expect(result).not.toHaveProperty("ruleResults");
    });

    it("should not mutate the original assessment", () => {
      const assessment = createAssessment();

      const originalAssessment = JSON.stringify(
          assessment
      );

      buildExplanationRequest(assessment, "en");

      expect(JSON.stringify(assessment)).toBe(
          originalAssessment
      );
    });
  });

  describe("buildExplanationCacheKey", () => {
    // Cache consistency
    it("should produce identical keys for identical assessments", () => {
      const assessment = createAssessment();
      const request = createRequest();

      const firstKey = buildExplanationCacheKey(
          "user-001",
          assessment,
          request
      );

      const secondKey = buildExplanationCacheKey(
          "user-001",
          createAssessment(),
          createRequest()
      );

      expect(firstKey).toBe(secondKey);
    });

    it("should include the cache version", () => {
      const key = buildExplanationCacheKey(
          "user-001",
          createAssessment(),
          createRequest()
      );

      expect(JSON.parse(key)).toHaveProperty(
          "cacheVersion",
          ELIGIBILITY_EXPLANATION_CACHE_VERSION
      );
    });

    it("should ignore changes to the assessment timestamp", () => {
      const assessment = createAssessment();
      const request = createRequest();

      const firstKey = buildExplanationCacheKey(
          "user-001",
          assessment,
          request
      );

      const secondKey = buildExplanationCacheKey(
          "user-001",
          {
            ...assessment,
            assessedAt: "2026-12-02T00:00:00.000Z",
          },
          request
      );

      expect(firstKey).toBe(secondKey);
    });

    it("should ignore the ordering of assessment descriptions", () => {
      const assessment = createAssessment();

      const request: EligibilityExplanationRequest = {
        ...createRequest(),
        unmetConditions: ["Condition A", "Condition B"],
        missingInformation: ["Information A", "Information B"],
        manualVerification: ["Verification A", "Verification B"],
      };

      const reorderedRequest: EligibilityExplanationRequest = {
        ...request,
        matchedRules: [...request.matchedRules].reverse(),
        matchedConditions: [...request.matchedConditions].reverse(),
        unmetConditions: [...request.unmetConditions].reverse(),
        missingInformation: [...request.missingInformation].reverse(),
        manualVerification: [...request.manualVerification].reverse(),
      };

      const firstKey = buildExplanationCacheKey(
          "user-001",
          assessment,
          request
      );

      const secondKey = buildExplanationCacheKey(
          "user-001",
          assessment,
          reorderedRequest
      );

      expect(firstKey).toBe(secondKey);
    });

    it("should not mutate the original request", () => {
      const request = createRequest();

      request.matchedRules = [
        "Citizenship requirement",
        "Age requirement",
      ];

      const originalRequest = JSON.stringify(request);

      buildExplanationCacheKey(
          "user-001",
          createAssessment(),
          request
      );

      expect(JSON.stringify(request)).toBe(
          originalRequest
      );
    });

    // Cache isolation
    it("should generate different keys for different applicants", () => {
      const assessment = createAssessment();
      const request = createRequest();

      expect(
          buildExplanationCacheKey(
              "user-001",
              assessment,
              request
          )
      ).not.toBe(
          buildExplanationCacheKey(
              "user-002",
              assessment,
              request
          )
      );
    });

    it("should generate different keys for different programmes", () => {
      const bweAssessment = createAssessment("BWE");
      const baAssessment = createAssessment("BA");

      expect(
          buildExplanationCacheKey(
              "user-001",
              bweAssessment,
              buildExplanationRequest(bweAssessment, "en")
          )
      ).not.toBe(
          buildExplanationCacheKey(
              "user-001",
              baAssessment,
              buildExplanationRequest(baAssessment, "en")
          )
      );
    });

    it("should generate different keys for different languages", () => {
      const assessment = createAssessment();

      const languages: SupportedLanguage[] = [
        "en",
        "ms",
        "zh",
      ];

      const keys = languages.map(language =>
          buildExplanationCacheKey(
              "user-001",
              assessment,
              buildExplanationRequest(
                  assessment,
                  language
              )
          )
      );

      expect(new Set(keys).size).toBe(
          languages.length
      );
    });

    // Cache invalidation
    it("should generate a different key when the criteria version changes", () => {
      const assessment = createAssessment();
      const request = createRequest();

      expect(
          buildExplanationCacheKey(
              "user-001",
              assessment,
              request
          )
      ).not.toBe(
          buildExplanationCacheKey(
              "user-001",
              {
                ...assessment,
                criteriaVersion: 2,
              },
              request
          )
      );
    });

    it("should generate a different key when the eligibility status changes", () => {
      const firstAssessment = createAssessment(
          "BWE",
          "potentially_eligible"
      );

      const secondAssessment = createAssessment(
          "BWE",
          "potentially_ineligible"
      );

      expect(
          buildExplanationCacheKey(
              "user-001",
              firstAssessment,
              buildExplanationRequest(firstAssessment, "en")
          )
      ).not.toBe(
          buildExplanationCacheKey(
              "user-001",
              secondAssessment,
              buildExplanationRequest(secondAssessment, "en")
          )
      );
    });

    const findingFields = [
      "matchedRules",
      "matchedConditions",
      "unmetConditions",
      "missingInformation",
      "manualVerification",
    ] as const;

    it.each(findingFields)(
        "should generate a different key when %s changes",
        field => {
          const assessment = createAssessment();
          const request = createRequest();

          const updatedRequest = {
            ...request,
            [field]: [
              ...request[field],
              "Updated assessment finding",
            ],
          };

          expect(
              buildExplanationCacheKey(
                  "user-001",
                  assessment,
                  request
              )
          ).not.toBe(
              buildExplanationCacheKey(
                  "user-001",
                  assessment,
                  updatedRequest
              )
          );
        }
    );
  });

  describe("isValidExplanation", () => {
    // Valid responses
    it("should accept a valid AI-generated explanation", () => {
      expect(
          isValidExplanation(createExplanation())
      ).toBe(true);
    });

    it("should accept a valid fallback explanation", () => {
      expect(
          isValidExplanation({
            ...createExplanation(),
            source: "fallback",
          })
      ).toBe(true);
    });

    it("should accept an explanation with one next step", () => {
      expect(
          isValidExplanation({
            ...createExplanation(),
            nextSteps: ["Review your information."],
          })
      ).toBe(true);
    });

    // Invalid response structures
    it.each([
      null,
      undefined,
      "",
      123,
      true,
      [],
      {},
    ])(
        "should reject an invalid response: %p",
        value => {
          expect(isValidExplanation(value)).toBe(false);
        }
    );

    // Explanation validation
    it("should reject a missing explanation", () => {
      expect(
          isValidExplanation({
            nextSteps: ["Review your information."],
            source: "ai",
          })
      ).toBe(false);
    });

    it("should reject a non-string explanation", () => {
      expect(
          isValidExplanation({
            ...createExplanation(),
            explanation: 123,
          })
      ).toBe(false);
    });

    it("should reject an empty explanation", () => {
      expect(
          isValidExplanation({
            ...createExplanation(),
            explanation: "",
          })
      ).toBe(false);
    });

    it("should reject a whitespace-only explanation", () => {
      expect(
          isValidExplanation({
            ...createExplanation(),
            explanation: "   ",
          })
      ).toBe(false);
    });

    it("should accept an explanation at the maximum length", () => {
      expect(
          isValidExplanation({
            ...createExplanation(),
            explanation: "A".repeat(
                ELIGIBILITY_EXPLANATION_MAX_LENGTH
            ),
          })
      ).toBe(true);
    });

    it("should reject an explanation exceeding the maximum length", () => {
      expect(
          isValidExplanation({
            ...createExplanation(),
            explanation: "A".repeat(
                ELIGIBILITY_EXPLANATION_MAX_LENGTH + 1
            ),
          })
      ).toBe(false);
    });

    // Next step validation
    it("should reject missing next steps", () => {
      expect(
          isValidExplanation({
            explanation: "Valid explanation.",
            source: "ai",
          })
      ).toBe(false);
    });

    it("should reject next steps that are not an array", () => {
      expect(
          isValidExplanation({
            ...createExplanation(),
            nextSteps: "Review your information.",
          })
      ).toBe(false);
    });

    it("should reject an empty next steps array", () => {
      expect(
          isValidExplanation({
            ...createExplanation(),
            nextSteps: [],
          })
      ).toBe(false);
    });

    it("should accept the maximum number of next steps", () => {
      expect(
          isValidExplanation({
            ...createExplanation(),
            nextSteps: Array.from(
                {
                  length: ELIGIBILITY_EXPLANATION_MAX_NEXT_STEPS,
                },
                (_, index) => `Next step ${index + 1}`
            ),
          })
      ).toBe(true);
    });

    it("should reject next steps exceeding the maximum number", () => {
      expect(
          isValidExplanation({
            ...createExplanation(),
            nextSteps: Array.from(
                {
                  length: ELIGIBILITY_EXPLANATION_MAX_NEXT_STEPS + 1,
                },
                (_, index) => `Next step ${index + 1}`
            ),
          })
      ).toBe(false);
    });

    it("should reject non-string next steps", () => {
      expect(
          isValidExplanation({
            ...createExplanation(),
            nextSteps: [
              "Review your information.",
              123,
            ],
          })
      ).toBe(false);
    });

    it("should reject empty next steps", () => {
      expect(
          isValidExplanation({
            ...createExplanation(),
            nextSteps: [""],
          })
      ).toBe(false);
    });

    it("should reject whitespace-only next steps", () => {
      expect(
          isValidExplanation({
            ...createExplanation(),
            nextSteps: ["   "],
          })
      ).toBe(false);
    });

    it("should accept a next step at the maximum length", () => {
      expect(
          isValidExplanation({
            ...createExplanation(),
            nextSteps: [
              "A".repeat(
                  ELIGIBILITY_EXPLANATION_MAX_STEP_LENGTH
              ),
            ],
          })
      ).toBe(true);
    });

    it("should reject a next step exceeding the maximum length", () => {
      expect(
          isValidExplanation({
            ...createExplanation(),
            nextSteps: [
              "A".repeat(
                  ELIGIBILITY_EXPLANATION_MAX_STEP_LENGTH + 1
              ),
            ],
          })
      ).toBe(false);
    });

    // Source validation
    it("should reject a missing response source", () => {
      expect(
          isValidExplanation({
            explanation: "Valid explanation.",
            nextSteps: ["Review your information."],
          })
      ).toBe(false);
    });

    it.each([
      "unknown",
      "gemini",
      "cache",
      "",
      null,
      123,
    ])(
        "should reject an invalid response source: %p",
        source => {
          expect(
              isValidExplanation({
                ...createExplanation(),
                source,
              })
          ).toBe(false);
        }
    );
  });

  describe("Rate limit metadata validation", () => {
    // Valid rate limit responses
    it.each(RATE_LIMIT_REASONS)(
        "should accept the %s rate limit reason",
        reason => {
          expect(
              isValidExplanation(
                  createRateLimitedExplanation(reason)
              )
          ).toBe(true);
        }
    );

    it.each([
      1,
      30,
      60,
      3600,
      86400,
    ])(
        "should accept a retry duration of %i seconds",
        retryAfterSeconds => {
          expect(
              isValidExplanation({
                ...createRateLimitedExplanation(),

                rateLimit: {
                  ...createRateLimit(),
                  retryAfterSeconds,
                },
              })
          ).toBe(true);
        }
    );

    it.each([
      "2026-12-02T08:01:00.000Z",
      "2026-12-02T16:01:00+08:00",
      "2026-12-02T03:01:00-05:00",
    ])(
        "should accept a valid retry timestamp: %s",
        retryAvailableAt => {
          expect(
              isValidExplanation({
                ...createRateLimitedExplanation(),

                rateLimit: {
                  ...createRateLimit(),
                  retryAvailableAt,
                },
              })
          ).toBe(true);
        }
    );

    it("should accept additional rate limit metadata fields", () => {
      expect(
          isValidExplanation({
            ...createRateLimitedExplanation(),

            rateLimit: {
              ...createRateLimit(),
              additionalField: "ignored",
            },
          })
      ).toBe(true);
    });

    // Backward compatibility
    it.each([
      "ai",
      "fallback",
    ] as const)(
        "should accept a %s explanation without rate limit metadata",
        source => {
          expect(
              isValidExplanation({
                ...createExplanation(),
                source,
              })
          ).toBe(true);
        }
    );

    it.each([
      "ai",
      "fallback",
    ] as const)(
        "should accept a %s explanation with undefined rate limit metadata",
        source => {
          expect(
              isValidExplanation({
                ...createExplanation(),
                source,
                rateLimit: undefined,
              })
          ).toBe(true);
        }
    );

    // Source restrictions
    it.each(RATE_LIMIT_REASONS)(
        "should reject AI explanations containing the %s reason",
        reason => {
          expect(
              isValidExplanation({
                ...createExplanation(),
                source: "ai",
                rateLimit: createRateLimit(reason),
              })
          ).toBe(false);
        }
    );

    // Invalid metadata structures
    it.each([
      null,
      "",
      "user_minute_limit",
      123,
      true,
      false,
      [],
      {},
    ].map(rateLimit => ({ rateLimit })))(
        "should reject invalid rate limit metadata: $rateLimit",
        ({ rateLimit }) => {
          expect(
              isValidExplanation({
                ...createRateLimitedExplanation(),
                rateLimit,
              })
          ).toBe(false);
        }
    );

    // Missing metadata fields
    it.each([
      "reason",
      "retryAfterSeconds",
      "retryAvailableAt",
    ] as const)(
        "should reject rate limit metadata missing %s",
        field => {
          const rateLimit: Partial<EligibilityExplanationRateLimit> =
              createRateLimit();

          delete rateLimit[field];

          expect(
              isValidExplanation({
                ...createRateLimitedExplanation(),
                rateLimit,
              })
          ).toBe(false);
        }
    );

    // Invalid rate limit reasons
    it.each([
      undefined,
      null,
      "",
      "unknown_limit",
      "USER_MINUTE_LIMIT",
      "user_weekly_limit",
      "global_hourly_limit",
      123,
      true,
      {},
      [],
    ].map(reason => ({ reason })))(
        "should reject an invalid rate limit reason: $reason",
        ({ reason }) => {
          expect(
              isValidExplanation({
                ...createRateLimitedExplanation(),

                rateLimit: {
                  ...createRateLimit(),
                  reason,
                },
              })
          ).toBe(false);
        }
    );

    // Invalid retry durations
    it.each([
      undefined,
      null,
      "",
      "60",
      true,
      false,
      0,
      -1,
      0.5,
      1.5,
      NaN,
      Infinity,
      -Infinity,
      {},
      [],
    ].map(retryAfterSeconds => ({
      retryAfterSeconds,
    })))(
        "should reject an invalid retry duration: $retryAfterSeconds",
        ({ retryAfterSeconds }) => {
          expect(
              isValidExplanation({
                ...createRateLimitedExplanation(),

                rateLimit: {
                  ...createRateLimit(),
                  retryAfterSeconds,
                },
              })
          ).toBe(false);
        }
    );

    // Invalid retry timestamps
    it.each([
      undefined,
      null,
      "",
      "   ",
      "invalid-date",
      "2026-13-02T08:01:00.000Z",
      "2026-12-32T08:01:00.000Z",
      123,
      true,
      false,
      {},
      [],
    ].map(retryAvailableAt => ({
      retryAvailableAt,
    })))(
        "should reject an invalid retry timestamp: $retryAvailableAt",
        ({ retryAvailableAt }) => {
          expect(
              isValidExplanation({
                ...createRateLimitedExplanation(),

                rateLimit: {
                  ...createRateLimit(),
                  retryAvailableAt,
                },
              })
          ).toBe(false);
        }
    );

    // Explanation validation remains enforced
    it("should reject a rate-limited response with an empty explanation", () => {
      expect(
          isValidExplanation({
            ...createRateLimitedExplanation(),
            explanation: "",
          })
      ).toBe(false);
    });

    it("should reject a rate-limited response with a whitespace-only explanation", () => {
      expect(
          isValidExplanation({
            ...createRateLimitedExplanation(),
            explanation: "   ",
          })
      ).toBe(false);
    });

    it("should reject a rate-limited response without next steps", () => {
      expect(
          isValidExplanation({
            ...createRateLimitedExplanation(),
            nextSteps: undefined,
          })
      ).toBe(false);
    });

    it("should reject a rate-limited response with empty next steps", () => {
      expect(
          isValidExplanation({
            ...createRateLimitedExplanation(),
            nextSteps: [],
          })
      ).toBe(false);
    });

    it("should reject a rate-limited response with invalid next steps", () => {
      expect(
          isValidExplanation({
            ...createRateLimitedExplanation(),
            nextSteps: [123],
          })
      ).toBe(false);
    });

    it("should reject a rate-limited response with an invalid source", () => {
      expect(
          isValidExplanation({
            ...createRateLimitedExplanation(),
            source: "unknown",
          })
      ).toBe(false);
    });

    // Response immutability
    it("should not mutate a valid rate-limited explanation", () => {
      const explanation =
          createRateLimitedExplanation();

      const original = JSON.stringify(
          explanation
      );

      expect(
          isValidExplanation(explanation)
      ).toBe(true);

      expect(
          JSON.stringify(explanation)
      ).toBe(original);
    });

    it("should not mutate an invalid rate-limited explanation", () => {
      const explanation = {
        ...createRateLimitedExplanation(),

        rateLimit: {
          ...createRateLimit(),
          retryAfterSeconds: -1,
        },
      };

      const original = JSON.stringify(
          explanation
      );

      expect(
          isValidExplanation(explanation)
      ).toBe(false);

      expect(
          JSON.stringify(explanation)
      ).toBe(original);
    });
  });
});
