import {
  describe,
  it,
  expect,
  beforeAll,
  afterAll,
  beforeEach,
  afterEach,
  jest,
} from "@jest/globals";

import {
  createAuthClient,
  createAdminClient,
} from "../../../../supabase/functions/_shared/supabase";

import {
  generateFallbackExplanation,
} from "../../../../supabase/functions/_shared/eligibilityFallback";

import {
  HttpError,
} from "../../../../supabase/functions/_shared/response";

// Mock Supabase clients
jest.mock(
    "../../../../supabase/functions/_shared/supabase",
    () => ({
      createAuthClient: jest.fn(),
      createAdminClient: jest.fn(),
    })
);

const mockCreateAuthClient = jest.mocked(
    createAuthClient
);

const mockCreateAdminClient = jest.mocked(
    createAdminClient
);

const mockRpc = jest.fn<
    (
        name: string,
        parameters: Record<string, unknown>
    ) => Promise<unknown>
>();

const mockGetUser = jest.fn<
    (token: string) => Promise<unknown>
>();

const mockFetch = jest.fn<typeof fetch>();

const mockEnvGet = jest.fn<
    (name: string) => string | undefined
>();

const mockTimeout = jest.fn<
    (milliseconds: number) => AbortSignal
>();

type RequestHandler = (
    request: Request
) => Promise<Response>;

const mockServe = jest.fn<
    (handler: RequestHandler) => void
>();

let handler: RequestHandler;

// Test constants
const ENDPOINT =
    "https://example.test/functions/v1/explain-eligibility";

const USER_ID = "mock-user-001";
const ACCESS_TOKEN = "mock-access-token";
const API_KEY = "mock-gemini-api-key";
const MODEL = "gemini-3.5-flash-lite";

const QUOTA_RPC = "consume_eligibility_explanation_quota";

const RETRY_AVAILABLE_AT = "2026-12-02T08:01:00.000Z";

const RATE_LIMIT_CASES = [
  {
    reason: "global_minute_limit",
    retryAfterSeconds: 60,
  },
  {
    reason: "global_daily_limit",
    retryAfterSeconds: 86400,
  },
  {
    reason: "user_minute_limit",
    retryAfterSeconds: 60,
  },
  {
    reason: "user_hourly_limit",
    retryAfterSeconds: 3600,
  },
  {
    reason: "user_daily_limit",
    retryAfterSeconds: 86400,
  },
] as const;

type RateLimitMetadata = {
  reason:
      | typeof RATE_LIMIT_CASES[number]["reason"]
      | "rate_limiter_unavailable";
  retryAfterSeconds: number;
  retryAvailableAt: string;
};

const PROGRAM_CODES = [
  "BA",
  "BAT",
  "BPT",
  "BWE",
  "STR",
] as const;

const STATUSES = [
  "potentially_eligible",
  "potentially_ineligible",
  "insufficient_information",
  "manual_verification",
] as const;

const LANGUAGES = [
  "en",
  "ms",
  "zh",
] as const;

const ARRAY_FIELDS = [
  "matchedRules",
  "matchedConditions",
  "unmetConditions",
  "missingInformation",
  "manualVerification",
] as const;

// Original global properties
const originalDenoDescriptor =
    Object.getOwnPropertyDescriptor(
        globalThis,
        "Deno"
    );

const originalFetchDescriptor =
    Object.getOwnPropertyDescriptor(
        globalThis,
        "fetch"
    );

const originalTimeoutDescriptor =
    Object.getOwnPropertyDescriptor(
        AbortSignal,
        "timeout"
    );

// Test request body
const createRequestBody = () => ({
  programCode: "BWE" as const,
  status: "potentially_eligible" as const,
  language: "en" as const,

  matchedRules: [
    "Preliminary eligibility rule",
  ],

  matchedConditions: [
    "Citizenship requirement satisfied",
    "Age requirement satisfied",
  ],

  unmetConditions: [],
  missingInformation: [],
  manualVerification: [],
});

// Test AI content
const createAIContent = () => ({
  explanation:
      "You appear to meet the preliminary eligibility criteria.",

  nextSteps: [
    "Review the official application requirements.",
    "Ensure your information is accurate.",
  ],
});

// Create authenticated request
function createRequest(
    body: unknown = createRequestBody(),
    options: {
      method?: string;
      authorization?: string | null;
      rawBody?: string;
    } = {}
): Request {
  const method = options.method ?? "POST";

  const authorization =
      options.authorization === undefined
          ? `Bearer ${ACCESS_TOKEN}`
          : options.authorization;

  const headers = new Headers({
    "Content-Type": "application/json",
  });

  if (authorization !== null) {
    headers.set(
        "Authorization",
        authorization
    );
  }

  return new Request(ENDPOINT, {
    method,
    headers,

    ...(method === "GET" || method === "HEAD"
        ? {}
        : {
          body:
              options.rawBody ??
              JSON.stringify(body),
        }),
  });
}

// Mock authenticated user
function mockAuthenticatedUser() {
  mockGetUser.mockResolvedValue({
    data: {
      user: {
        id: USER_ID,
      },
    },
    error: null,
  });

  mockCreateAuthClient.mockReturnValue({
    auth: {
      getUser: mockGetUser,
    },
  } as never);
}

// Mock an allowed quota reservation
function mockQuotaAllowed() {
  mockRpc.mockResolvedValue({
    data: [
      {
        allowed: true,
        reason: null,
        retry_after_seconds: 0,
        retry_available_at: null,
      },
    ],
    error: null,
  });

  mockCreateAdminClient.mockReturnValue({
    rpc: mockRpc,
  } as never);
}

// Mock a denied quota reservation
function mockQuotaDenied(
    reason: typeof RATE_LIMIT_CASES[number]["reason"],
    retryAfterSeconds = 60,
    retryAvailableAt = RETRY_AVAILABLE_AT
) {
  mockRpc.mockResolvedValue({
    data: [
      {
        allowed: false,
        reason,
        retry_after_seconds: retryAfterSeconds,
        retry_available_at: retryAvailableAt,
      },
    ],
    error: null,
  });
}

// Mock an unavailable rate limiter
function mockQuotaUnavailable() {
  mockRpc.mockResolvedValue({
    data: null,
    error: {
      message: "Quota database unavailable",
    },
  });
}

// Mock Gemini success
function mockGeminiSuccess(
    content: unknown = createAIContent()
) {
  mockFetch.mockResolvedValue({
    ok: true,
    status: 200,

    json: async () => ({
      candidates: [
        {
          finishReason: "STOP",

          content: {
            parts: [
              {
                text: JSON.stringify(content),
              },
            ],
          },
        },
      ],
    }),
  } as Response);
}

// Mock Gemini HTTP error
function mockGeminiError(status: number) {
  mockFetch.mockResolvedValue({
    ok: false,
    status,
  } as Response);
}

// Restore global property
function restoreProperty(
    target: object,
    property: string,
    descriptor: PropertyDescriptor | undefined
) {
  if (descriptor) {
    Object.defineProperty(
        target,
        property,
        descriptor
    );
  } else {
    Reflect.deleteProperty(
        target,
        property
    );
  }
}

// Verify CORS headers
function expectCorsHeaders(
    response: Response
) {
  expect(
      response.headers.get(
          "Access-Control-Allow-Origin"
      )
  ).toBe("*");

  expect(
      response.headers.get(
          "Access-Control-Allow-Headers"
      )
  ).toBe(
      "authorization, apiKey, content-type, x-client-info"
  );

  expect(
      response.headers.get(
          "Access-Control-Allow-Methods"
      )
  ).toBe(
      "POST, GET, OPTIONS"
  );
}

// Verify JSON error response
async function expectErrorResponse(
    response: Response,
    status: number,
    message: string
) {
  expect(response.status).toBe(status);

  expect(
      response.headers.get("Content-Type")
  ).toContain("application/json");

  expectCorsHeaders(response);

  expect(await response.json()).toEqual({
    success: false,
    message,
  });

  expect(mockCreateAdminClient).not.toHaveBeenCalled();
  expect(mockRpc).not.toHaveBeenCalled();
  expect(mockFetch).not.toHaveBeenCalled();
}

// Verify AI response
async function expectAIResponse(
    response: Response
) {
  expect(response.status).toBe(200);

  expectCorsHeaders(response);

  expect(
      response.headers.get("Content-Type")
  ).toContain("application/json");

  expect(await response.json()).toEqual({
    success: true,

    message:
        "Eligibility explanation generated successfully.",

    data: {
      ...createAIContent(),
      source: "ai",
    },
  });

  expect(mockCreateAdminClient).toHaveBeenCalledTimes(1);

  expect(mockRpc).toHaveBeenCalledTimes(1);

  expect(mockRpc).toHaveBeenCalledWith(
      QUOTA_RPC,
      {
        p_user_id: USER_ID,
      }
  );

  expect(
      mockRpc.mock.invocationCallOrder[0]
  ).toBeLessThan(
      mockFetch.mock.invocationCallOrder[0]
  );
}

// Verify fallback response
async function expectFallbackResponse(
    response: Response,
    request = createRequestBody() as {
      status: typeof STATUSES[number];
      language: typeof LANGUAGES[number];
    },
    rateLimit?: RateLimitMetadata
) {
  expect(response.status).toBe(200);

  expectCorsHeaders(response);

  expect(
      response.headers.get("Content-Type")
  ).toContain("application/json");

  expect(await response.json()).toEqual({
    success: true,

    message:
        "Basic eligibility explanation generated successfully.",

    data: {
      ...generateFallbackExplanation(
          request.status,
          request.language
      ),

      ...(rateLimit === undefined
          ? {}
          : { rateLimit }),
    },
  });

  expect(mockCreateAdminClient).toHaveBeenCalledTimes(1);

  expect(mockRpc).toHaveBeenCalledTimes(1);

  expect(mockRpc).toHaveBeenCalledWith(
      QUOTA_RPC,
      {
        p_user_id: USER_ID,
      }
  );

  if (rateLimit !== undefined) {
    expect(mockFetch).not.toHaveBeenCalled();
    expect(mockEnvGet).not.toHaveBeenCalled();
    expect(mockTimeout).not.toHaveBeenCalled();
  }
}

describe("Eligibility Explanation Edge Function Handler", () => {
  beforeAll(() => {
    // Capture the registered request handler
    mockServe.mockImplementation(
        registeredHandler => {
          handler = registeredHandler;
        }
    );

    Object.defineProperty(
        globalThis,
        "Deno",
        {
          configurable: true,
          writable: true,

          value: {
            serve: mockServe,

            env: {
              get: mockEnvGet,
            },
          },
        }
    );

    Object.defineProperty(
        globalThis,
        "fetch",
        {
          configurable: true,
          writable: true,
          value: mockFetch,
        }
    );

    Object.defineProperty(
        AbortSignal,
        "timeout",
        {
          configurable: true,
          writable: true,
          value: mockTimeout,
        }
    );

    // Load the handler after mocking Deno
    jest.requireActual(
        "../../../../supabase/functions/explain-eligibility/index"
    );

    expect(mockServe).toHaveBeenCalledTimes(1);
    expect(typeof handler).toBe("function");
  });

  afterAll(() => {
    restoreProperty(
        globalThis,
        "Deno",
        originalDenoDescriptor
    );

    restoreProperty(
        globalThis,
        "fetch",
        originalFetchDescriptor
    );

    restoreProperty(
        AbortSignal,
        "timeout",
        originalTimeoutDescriptor
    );
  });

  beforeEach(() => {
    mockCreateAuthClient.mockReset();
    mockCreateAdminClient.mockReset();
    mockRpc.mockReset();
    mockGetUser.mockReset();
    mockFetch.mockReset();
    mockEnvGet.mockReset();
    mockTimeout.mockReset();

    mockAuthenticatedUser();
    mockQuotaAllowed();

    mockEnvGet.mockImplementation(name => {
      switch (name) {
        case "GEMINI_API_KEY":
          return API_KEY;

        case "GEMINI_MODEL":
          return MODEL;

        default:
          return undefined;
      }
    });

    mockTimeout.mockImplementation(
        () => new AbortController().signal
    );

    mockGeminiSuccess();

    jest.spyOn(console, "warn")
        .mockImplementation(() => {});

    jest.spyOn(console, "error")
        .mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe("CORS handling", () => {
    it("should register the Edge Function handler", () => {
      expect(mockServe).toHaveBeenCalledTimes(1);

      expect(typeof handler).toBe("function");
    });

    it("should return HTTP 204 for a preflight request", async () => {
      const request = createRequest(
          undefined,
          {
            method: "OPTIONS",
            authorization: null,
          }
      );

      const response = await handler(request);

      expect(response.status).toBe(204);

      expect(await response.text()).toBe("");

      expectCorsHeaders(response);
    });

    it("should handle preflight without authentication", async () => {
      const response = await handler(
          createRequest(undefined, {
            method: "OPTIONS",
            authorization: null,
          })
      );

      expect(response.status).toBe(204);

      expect(
          mockCreateAuthClient
      ).not.toHaveBeenCalled();

      expect(mockGetUser).not.toHaveBeenCalled();

      expect(mockFetch).not.toHaveBeenCalled();
    });

    it("should handle preflight without parsing the request body", async () => {
      const response = await handler(
          createRequest(undefined, {
            method: "OPTIONS",
            authorization: null,
            rawBody: "Invalid JSON",
          })
      );

      expect(response.status).toBe(204);

      expect(mockFetch).not.toHaveBeenCalled();
    });

    it("should not reserve quota for preflight requests", async () => {
      const response = await handler(
          createRequest(undefined, {
            method: "OPTIONS",
            authorization: null,
          })
      );

      expect(response.status).toBe(204);

      expect(mockCreateAdminClient).not.toHaveBeenCalled();
      expect(mockRpc).not.toHaveBeenCalled();
      expect(mockFetch).not.toHaveBeenCalled();
    });
  });

  describe("HTTP method validation", () => {
    it.each([
      "GET",
      "PUT",
      "PATCH",
      "DELETE",
      "HEAD",
    ])(
        "should reject the unsupported %s method",
        async method => {
          const response = await handler(
              createRequest(undefined, {
                method,
              })
          );

          await expectErrorResponse(
              response,
              405,
              "Method not allowed. Use POST"
          );

          expect(
              mockCreateAuthClient
          ).not.toHaveBeenCalled();

          expect(mockGetUser).not.toHaveBeenCalled();

          expect(mockFetch).not.toHaveBeenCalled();
        }
    );

    it("should validate the method before authentication", async () => {
      const response = await handler(
          createRequest(undefined, {
            method: "GET",
            authorization: null,
          })
      );

      await expectErrorResponse(
          response,
          405,
          "Method not allowed. Use POST"
      );

      expect(mockGetUser).not.toHaveBeenCalled();
      expect(mockFetch).not.toHaveBeenCalled();
    });
  });

  describe("Authentication", () => {
    it.each([
      null,
      "",
      "Basic mock-credentials",
      "Invalid token",
      "bearer mock-access-token",
      "Bearer",
    ])(
        "should reject invalid authorization: %j",
        async authorization => {
          const response = await handler(
              createRequest(
                  createRequestBody(),
                  { authorization }
              )
          );

          await expectErrorResponse(
              response,
              401,
              "Authentication required"
          );

          expect(
              mockCreateAuthClient
          ).not.toHaveBeenCalled();

          expect(mockGetUser).not.toHaveBeenCalled();

          expect(mockFetch).not.toHaveBeenCalled();
        }
    );

    it("should reject a missing bearer token", async () => {
      const request = createRequest();

      // Preserve whitespace for the empty token branch
      jest.spyOn(request.headers, "get")
          .mockReturnValue("Bearer   ");

      const response = await handler(request);

      await expectErrorResponse(
          response,
          401,
          "Authentication token is missing"
      );

      expect(
          mockCreateAuthClient
      ).not.toHaveBeenCalled();

      expect(mockFetch).not.toHaveBeenCalled();
    });

    it("should validate the supplied access token", async () => {
      const response = await handler(
          createRequest()
      );

      await expectAIResponse(response);

      expect(
          mockCreateAuthClient
      ).toHaveBeenCalledTimes(1);

      expect(mockGetUser).toHaveBeenCalledWith(
          ACCESS_TOKEN
      );
    });

    it("should trim whitespace from the access token", async () => {
      const response = await handler(
          createRequest(createRequestBody(), {
            authorization:
                `Bearer   ${ACCESS_TOKEN}   `,
          })
      );

      await expectAIResponse(response);

      expect(mockGetUser).toHaveBeenCalledWith(
          ACCESS_TOKEN
      );
    });

    it("should reject an invalid or expired session", async () => {
      mockGetUser.mockResolvedValue({
        data: {
          user: null,
        },

        error: new Error("Invalid JWT"),
      });

      const response = await handler(
          createRequest()
      );

      await expectErrorResponse(
          response,
          401,
          "Invalid or expired session"
      );

      expect(mockFetch).not.toHaveBeenCalled();
    });

    it("should reject a session without a user", async () => {
      mockGetUser.mockResolvedValue({
        data: {
          user: null,
        },

        error: null,
      });

      const response = await handler(
          createRequest()
      );

      await expectErrorResponse(
          response,
          401,
          "Invalid or expired session"
      );

      expect(mockFetch).not.toHaveBeenCalled();
    });

    it("should reject authentication errors even when a user is returned", async () => {
      mockGetUser.mockResolvedValue({
        data: {
          user: {
            id: USER_ID,
          },
        },

        error: new Error(
            "Session validation failed"
        ),
      });

      const response = await handler(
          createRequest()
      );

      await expectErrorResponse(
          response,
          401,
          "Invalid or expired session"
      );

      expect(mockFetch).not.toHaveBeenCalled();
    });

    it("should authenticate before parsing JSON", async () => {
      const response = await handler(
          createRequest(undefined, {
            authorization: null,
            rawBody: "Invalid JSON",
          })
      );

      await expectErrorResponse(
          response,
          401,
          "Authentication required"
      );

      expect(mockFetch).not.toHaveBeenCalled();
    });

    it("should not read Gemini configuration for unauthorized requests", async () => {
      await handler(
          createRequest(undefined, {
            authorization: null,
          })
      );

      expect(mockEnvGet).not.toHaveBeenCalled();
      expect(mockFetch).not.toHaveBeenCalled();
    });
  });

  describe("JSON request validation", () => {
    it.each([
      "",
      "{",
      "Invalid JSON",
      '{"programCode":}',
    ])(
        "should reject malformed JSON: %j",
        async rawBody => {
          const response = await handler(
              createRequest(undefined, {
                rawBody,
              })
          );

          await expectErrorResponse(
              response,
              400,
              "Invalid JSON request body"
          );

          expect(mockGetUser).toHaveBeenCalledTimes(1);

          expect(mockFetch).not.toHaveBeenCalled();
        }
    );

    it.each([
      { body: null },
      { body: [] },
      { body: ["test"] },
      { body: "test" },
      { body: 123 },
      { body: true },
      { body: false },
    ])(
        "should reject a non-object JSON body: $body",
        async ({ body }) => {
          const response = await handler(
              createRequest(body)
          );

          await expectErrorResponse(
              response,
              400,
              "Request body must be an object"
          );

          expect(mockFetch).not.toHaveBeenCalled();
        }
    );

    it("should reject an empty JSON object", async () => {
      const response = await handler(
          createRequest({})
      );

      await expectErrorResponse(
          response,
          400,
          "Invalid program code"
      );

      expect(mockFetch).not.toHaveBeenCalled();
    });

    it("should reject an unsupported programme", async () => {
      const response = await handler(
          createRequest({
            ...createRequestBody(),
            programCode: "TBP",
          })
      );

      await expectErrorResponse(
          response,
          400,
          "Invalid program code"
      );

      expect(mockFetch).not.toHaveBeenCalled();
    });

    it("should reject an invalid eligibility status", async () => {
      const response = await handler(
          createRequest({
            ...createRequestBody(),
            status: "approved",
          })
      );

      await expectErrorResponse(
          response,
          400,
          "Invalid eligibility status"
      );

      expect(mockFetch).not.toHaveBeenCalled();
    });

    it("should reject an unsupported language", async () => {
      const response = await handler(
          createRequest({
            ...createRequestBody(),
            language: "fr",
          })
      );

      await expectErrorResponse(
          response,
          400,
          "Invalid or unsupported language"
      );

      expect(mockFetch).not.toHaveBeenCalled();
    });

    it.each(ARRAY_FIELDS)(
        "should reject a missing %s field",
        async field => {
          const body: Record<string, unknown> =
              createRequestBody();

          delete body[field];

          const response = await handler(
              createRequest(body)
          );

          await expectErrorResponse(
              response,
              400,
              `Invalid ${field}`
          );

          expect(mockFetch).not.toHaveBeenCalled();
        }
    );

    it.each(ARRAY_FIELDS)(
        "should reject an invalid %s array",
        async field => {
          const response = await handler(
              createRequest({
                ...createRequestBody(),
                [field]: "Invalid array",
              })
          );

          await expectErrorResponse(
              response,
              400,
              `Invalid ${field}`
          );

          expect(mockFetch).not.toHaveBeenCalled();
        }
    );

    it("should reject more than 100 descriptions", async () => {
      const response = await handler(
          createRequest({
            ...createRequestBody(),

            matchedConditions: Array.from(
                { length: 101 },
                (_, index) =>
                    `Condition ${index}`
            ),
          })
      );

      await expectErrorResponse(
          response,
          400,
          "Invalid matchedConditions"
      );

      expect(mockFetch).not.toHaveBeenCalled();
    });

    it("should reject descriptions exceeding 500 characters", async () => {
      const response = await handler(
          createRequest({
            ...createRequestBody(),

            matchedConditions: [
              "a".repeat(501),
            ],
          })
      );

      await expectErrorResponse(
          response,
          400,
          "Invalid matchedConditions"
      );

      expect(mockFetch).not.toHaveBeenCalled();
    });

    it("should not read Gemini configuration for invalid requests", async () => {
      await handler(
          createRequest({
            ...createRequestBody(),
            language: "unsupported",
          })
      );

      expect(mockEnvGet).not.toHaveBeenCalled();
      expect(mockFetch).not.toHaveBeenCalled();
    });

    it("should reject an oversized aggregate request before reserving quota", async () => {
      const response = await handler(
          createRequest({
            ...createRequestBody(),

            matchedConditions: Array.from(
                { length: 30 },
                (_, index) =>
                    `${index}-${"a".repeat(480)}`
            ),
          })
      );

      await expectErrorResponse(
          response,
          413,
          "Eligibility explanation request is too large"
      );

      expect(mockGetUser).toHaveBeenCalledTimes(1);

      expect(mockEnvGet).not.toHaveBeenCalled();
    });
  });

  describe("Successful explanation requests", () => {
    it("should return HTTP 200 with an AI explanation", async () => {
      const response = await handler(
          createRequest()
      );

      await expectAIResponse(response);

      expect(mockGetUser).toHaveBeenCalledTimes(1);
      expect(mockFetch).toHaveBeenCalledTimes(1);
    });

    it.each(PROGRAM_CODES)(
        "should accept authenticated requests for %s",
        async programCode => {
          const response = await handler(
              createRequest({
                ...createRequestBody(),
                programCode,
              })
          );

          await expectAIResponse(response);

          expect(mockFetch).toHaveBeenCalledTimes(1);
        }
    );

    it.each(STATUSES)(
        "should accept the %s eligibility status",
        async status => {
          const response = await handler(
              createRequest({
                ...createRequestBody(),
                status,
              })
          );

          await expectAIResponse(response);

          const body = JSON.parse(
              mockFetch.mock.calls[0][1]?.body as string
          );

          expect(
              body.contents[0].parts[0].text
          ).toContain(
              `"status": "${status}"`
          );
        }
    );

    it.each(LANGUAGES)(
        "should accept the %s output language",
        async language => {
          const response = await handler(
              createRequest({
                ...createRequestBody(),
                language,
              })
          );

          await expectAIResponse(response);

          const body = JSON.parse(
              mockFetch.mock.calls[0][1]?.body as string
          );

          expect(
              body.contents[0].parts[0].text
          ).toContain(
              `"language": "${language}"`
          );
        }
    );

    it("should normalize assessment descriptions before invoking Gemini", async () => {
      const response = await handler(
          createRequest({
            ...createRequestBody(),

            matchedConditions: [
              "  Valid condition  ",
              "Valid condition",
              "",
              "   ",
            ],
          })
      );

      await expectAIResponse(response);

      const body = JSON.parse(
          mockFetch.mock.calls[0][1]?.body as string
      );

      const prompt =
          body.contents[0].parts[0].text;

      const assessment = JSON.parse(
          prompt.slice(
              prompt.indexOf("{"),
              prompt.lastIndexOf("}") + 1
          )
      );

      expect(
          assessment.matchedConditions
      ).toEqual([
        "Valid condition",
      ]);
    });

    it("should exclude unexpected personal information from the Gemini request", async () => {
      const response = await handler(
          createRequest({
            ...createRequestBody(),

            fullName: "Synthetic Applicant",
            identificationNumber: "mock-personal-id",
            householdIncome: 1000,
            userId: "unexpected-user-id",
          })
      );

      await expectAIResponse(response);

      const body =
          mockFetch.mock.calls[0][1]?.body as string;

      expect(body).not.toContain(
          "Synthetic Applicant"
      );

      expect(body).not.toContain(
          "mock-personal-id"
      );

      expect(body).not.toContain(
          "householdIncome"
      );

      expect(body).not.toContain(
          "unexpected-user-id"
      );

      expect(body).not.toContain(USER_ID);
      expect(body).not.toContain(ACCESS_TOKEN);
      expect(body).not.toContain(API_KEY);
    });

    it("should authenticate before invoking Gemini", async () => {
      const response = await handler(
          createRequest()
      );

      await expectAIResponse(response);

      const authenticationOrder =
          mockGetUser.mock.invocationCallOrder[0];

      const generationOrder =
          mockFetch.mock.invocationCallOrder[0];

      expect(authenticationOrder)
          .toBeLessThan(generationOrder);
    });

    it("should not expose credentials in the HTTP response", async () => {
      const response = await handler(
          createRequest()
      );

      const body = await response.text();

      expect(body).not.toContain(API_KEY);
      expect(body).not.toContain(ACCESS_TOKEN);
      expect(body).not.toContain(USER_ID);
    });
  });

  describe("Server-side rate limiting", () => {
    it("should reserve quota using the authenticated user ID", async () => {
      const response = await handler(
          createRequest()
      );

      await expectAIResponse(response);

      expect(mockRpc).toHaveBeenCalledWith(
          QUOTA_RPC,
          {
            p_user_id: USER_ID,
          }
      );
    });

    it("should ignore a user ID supplied in the request body", async () => {
      const response = await handler(
          createRequest({
            ...createRequestBody(),
            userId: "unexpected-user-id",
            user_id: "another-user-id",
            p_user_id: "invalid-user-id",
          })
      );

      await expectAIResponse(response);

      expect(mockRpc).toHaveBeenCalledWith(
          QUOTA_RPC,
          {
            p_user_id: USER_ID,
          }
      );
    });

    it("should authenticate before reserving quota", async () => {
      const response = await handler(
          createRequest()
      );

      await expectAIResponse(response);

      expect(
          mockGetUser.mock.invocationCallOrder[0]
      ).toBeLessThan(
          mockCreateAdminClient.mock.invocationCallOrder[0]
      );
    });

    it("should validate the request before reserving quota", async () => {
      const request = createRequest();

      const mockJson = jest.spyOn(
          request,
          "json"
      );

      const response = await handler(request);

      await expectAIResponse(response);

      expect(mockJson).toHaveBeenCalledTimes(1);

      expect(
          mockJson.mock.invocationCallOrder[0]
      ).toBeLessThan(
          mockRpc.mock.invocationCallOrder[0]
      );
    });

    it("should reserve quota before reading Gemini configuration", async () => {
      const response = await handler(
          createRequest()
      );

      await expectAIResponse(response);

      expect(
          mockRpc.mock.invocationCallOrder[0]
      ).toBeLessThan(
          mockEnvGet.mock.invocationCallOrder[0]
      );
    });

    it("should reserve quota before invoking Gemini", async () => {
      const response = await handler(
          createRequest()
      );

      await expectAIResponse(response);

      expect(
          mockRpc.mock.invocationCallOrder[0]
      ).toBeLessThan(
          mockFetch.mock.invocationCallOrder[0]
      );
    });

    it("should wait for quota reservation to complete before invoking Gemini", async () => {
      let resolveQuota!: (value: unknown) => void;
      let notifyQuotaStarted!: () => void;

      const quotaStarted = new Promise<void>(
          resolve => {
            notifyQuotaStarted = resolve;
          }
      );

      mockRpc.mockImplementation(
          () => new Promise<unknown>(
              resolve => {
                resolveQuota = resolve;
                notifyQuotaStarted();
              }
          )
      );

      const pendingResponse = handler(
          createRequest()
      );

      await quotaStarted;

      expect(mockRpc).toHaveBeenCalledTimes(1);
      expect(mockFetch).not.toHaveBeenCalled();
      expect(mockEnvGet).not.toHaveBeenCalled();

      resolveQuota({
        data: [
          {
            allowed: true,
            reason: null,
            retry_after_seconds: 0,
            retry_available_at: null,
          },
        ],
        error: null,
      });

      const response = await pendingResponse;

      await expectAIResponse(response);
    });

    it.each(RATE_LIMIT_CASES)(
        "should return fallback for $reason",
        async ({ reason, retryAfterSeconds }) => {
          const retryAvailableAt = new Date(
              Date.parse("2026-12-02T08:00:00.000Z") +
              retryAfterSeconds * 1000
          ).toISOString();

          mockQuotaDenied(
              reason,
              retryAfterSeconds,
              retryAvailableAt
          );

          const response = await handler(
              createRequest()
          );

          await expectFallbackResponse(
              response,
              createRequestBody(),
              {
                reason,
                retryAfterSeconds,
                retryAvailableAt,
              }
          );
        }
    );

    it.each(PROGRAM_CODES)(
        "should enforce quota for %s",
        async programCode => {
          mockQuotaDenied("user_minute_limit");

          const body = {
            ...createRequestBody(),
            programCode,
          };

          const response = await handler(
              createRequest(body)
          );

          await expectFallbackResponse(
              response,
              body,
              {
                reason: "user_minute_limit",
                retryAfterSeconds: 60,
                retryAvailableAt: RETRY_AVAILABLE_AT,
              }
          );
        }
    );

    // All status and language combinations
    const RATE_LIMIT_FALLBACK_CASES = LANGUAGES.flatMap(
        language =>
            STATUSES.map(status => ({
              language,
              status,
            }))
    );

    it.each(RATE_LIMIT_FALLBACK_CASES)(
        "should return the correct $language rate-limited fallback for $status",
        async ({ language, status }) => {
          mockQuotaDenied("user_minute_limit");

          const body = {
            ...createRequestBody(),
            language,
            status,
          };

          const response = await handler(
              createRequest(body)
          );

          await expectFallbackResponse(
              response,
              body,
              {
                reason: "user_minute_limit",
                retryAfterSeconds: 60,
                retryAvailableAt: RETRY_AVAILABLE_AT,
              }
          );
        }
    );

    it("should return fallback when the quota database is unavailable", async () => {
      jest.spyOn(Date, "now").mockReturnValue(
          Date.parse("2026-12-02T08:00:00.000Z")
      );

      mockQuotaUnavailable();

      const response = await handler(
          createRequest()
      );

      await expectFallbackResponse(
          response,
          createRequestBody(),
          {
            reason: "rate_limiter_unavailable",
            retryAfterSeconds: 30,
            retryAvailableAt:
                "2026-12-02T08:00:30.000Z",
          }
      );
    });

    it("should return fallback when the quota RPC rejects", async () => {
      jest.spyOn(Date, "now").mockReturnValue(
          Date.parse("2026-12-02T08:00:00.000Z")
      );

      mockRpc.mockRejectedValue(
          new Error("Quota service unavailable")
      );

      const response = await handler(
          createRequest()
      );

      await expectFallbackResponse(
          response,
          createRequestBody(),
          {
            reason: "rate_limiter_unavailable",
            retryAfterSeconds: 30,
            retryAvailableAt:
                "2026-12-02T08:00:30.000Z",
          }
      );
    });

    it("should return fallback for an invalid quota response", async () => {
      jest.spyOn(Date, "now").mockReturnValue(
          Date.parse("2026-12-02T08:00:00.000Z")
      );

      mockRpc.mockResolvedValue({
        data: [],
        error: null,
      });

      const response = await handler(
          createRequest()
      );

      await expectFallbackResponse(
          response,
          createRequestBody(),
          {
            reason: "rate_limiter_unavailable",
            retryAfterSeconds: 30,
            retryAvailableAt:
                "2026-12-02T08:00:30.000Z",
          }
      );
    });

    it("should return fallback when admin client initialization fails", async () => {
      jest.spyOn(Date, "now").mockReturnValue(
          Date.parse("2026-12-02T08:00:00.000Z")
      );

      mockCreateAdminClient.mockImplementation(
          () => {
            throw new Error(
                "Admin client configuration error"
            );
          }
      );

      const response = await handler(
          createRequest()
      );

      expect(response.status).toBe(200);

      expectCorsHeaders(response);

      expect(
          response.headers.get("Content-Type")
      ).toContain("application/json");

      expect(await response.json()).toEqual({
        success: true,

        message:
            "Basic eligibility explanation generated successfully.",

        data: {
          ...generateFallbackExplanation(
              "potentially_eligible",
              "en"
          ),

          rateLimit: {
            reason: "rate_limiter_unavailable",
            retryAfterSeconds: 30,
            retryAvailableAt:
                "2026-12-02T08:00:30.000Z",
          },
        },
      });

      expect(mockCreateAdminClient).toHaveBeenCalledTimes(1);
      expect(mockRpc).not.toHaveBeenCalled();
      expect(mockFetch).not.toHaveBeenCalled();
      expect(mockEnvGet).not.toHaveBeenCalled();
      expect(mockTimeout).not.toHaveBeenCalled();
    });

    it("should not expose quota database error details", async () => {
      mockQuotaUnavailable();

      const response = await handler(
          createRequest()
      );

      const body = await response.text();

      expect(response.status).toBe(200);

      expect(body).not.toContain(
          "Quota database unavailable"
      );

      expect(body).not.toContain(QUOTA_RPC);
      expect(body).not.toContain(USER_ID);
      expect(body).not.toContain(ACCESS_TOKEN);
      expect(body).not.toContain(API_KEY);

      expect(mockFetch).not.toHaveBeenCalled();
    });

    it("should reserve quota separately for each valid request", async () => {
      const firstResponse = await handler(
          createRequest()
      );

      const secondResponse = await handler(
          createRequest()
      );

      expect(firstResponse.status).toBe(200);
      expect(secondResponse.status).toBe(200);

      expect(
          (await firstResponse.json()).data.source
      ).toBe("ai");

      expect(
          (await secondResponse.json()).data.source
      ).toBe("ai");

      expect(mockRpc).toHaveBeenCalledTimes(2);
      expect(mockFetch).toHaveBeenCalledTimes(2);

      expect(mockRpc).toHaveBeenNthCalledWith(
          1,
          QUOTA_RPC,
          {
            p_user_id: USER_ID,
          }
      );

      expect(mockRpc).toHaveBeenNthCalledWith(
          2,
          QUOTA_RPC,
          {
            p_user_id: USER_ID,
          }
      );
    });

    it("should stop invoking Gemini when quota becomes exhausted", async () => {
      const firstResponse = await handler(
          createRequest()
      );

      await expectAIResponse(firstResponse);

      mockQuotaDenied("user_minute_limit");

      const secondResponse = await handler(
          createRequest()
      );

      expect(secondResponse.status).toBe(200);

      expect(await secondResponse.json()).toEqual({
        success: true,

        message:
            "Basic eligibility explanation generated successfully.",

        data: {
          ...generateFallbackExplanation(
              "potentially_eligible",
              "en"
          ),

          rateLimit: {
            reason: "user_minute_limit",
            retryAfterSeconds: 60,
            retryAvailableAt: RETRY_AVAILABLE_AT,
          },
        },
      });

      expect(mockRpc).toHaveBeenCalledTimes(2);
      expect(mockFetch).toHaveBeenCalledTimes(1);
    });

    it("should resume AI generation when quota becomes available", async () => {
      mockQuotaDenied("user_minute_limit");

      const firstResponse = await handler(
          createRequest()
      );

      await expectFallbackResponse(
          firstResponse,
          createRequestBody(),
          {
            reason: "user_minute_limit",
            retryAfterSeconds: 60,
            retryAvailableAt: RETRY_AVAILABLE_AT,
          }
      );

      mockQuotaAllowed();

      const secondResponse = await handler(
          createRequest()
      );

      expect(secondResponse.status).toBe(200);

      expect(await secondResponse.json()).toEqual({
        success: true,

        message:
            "Eligibility explanation generated successfully.",

        data: {
          ...createAIContent(),
          source: "ai",
        },
      });

      expect(mockRpc).toHaveBeenCalledTimes(2);
      expect(mockFetch).toHaveBeenCalledTimes(1);
    });

    it("should not return rate limit metadata for an ordinary Gemini failure", async () => {
      mockGeminiError(429);

      const response = await handler(
          createRequest()
      );

      await expectFallbackResponse(response);

      expect(mockRpc).toHaveBeenCalledTimes(1);
      expect(mockFetch).toHaveBeenCalledTimes(1);
    });
  });

  describe("Fallback explanation requests", () => {
    it.each([
      400,
      401,
      403,
      404,
      429,
      500,
      503,
    ])(
        "should return HTTP 200 with fallback for Gemini HTTP %i",
        async status => {
          mockGeminiError(status);

          const response = await handler(
              createRequest()
          );

          await expectFallbackResponse(
              response
          );

          expect(mockFetch).toHaveBeenCalledTimes(1);
        }
    );

    it("should return a fallback when Gemini configuration is missing", async () => {
      mockEnvGet.mockReturnValue(undefined);

      const response = await handler(
          createRequest()
      );

      await expectFallbackResponse(response);

      expect(mockFetch).not.toHaveBeenCalled();
    });

    it("should return a fallback when the Gemini request fails", async () => {
      mockFetch.mockRejectedValue(
          new Error("Network request failed")
      );

      const response = await handler(
          createRequest()
      );

      await expectFallbackResponse(response);
    });

    it("should return a fallback when Gemini times out", async () => {
      const error = new Error(
          "Request timed out"
      );

      error.name = "TimeoutError";

      mockFetch.mockRejectedValue(error);

      const response = await handler(
          createRequest()
      );

      await expectFallbackResponse(response);

      expect(mockTimeout).toHaveBeenCalledWith(
          15000
      );
    });

    it("should return a fallback for invalid Gemini output", async () => {
      mockGeminiSuccess({
        explanation: "",
        nextSteps: [],
      });

      const response = await handler(
          createRequest()
      );

      await expectFallbackResponse(response);
    });

    it("should return a fallback for incomplete Gemini output", async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        status: 200,

        json: async () => ({
          candidates: [
            {
              finishReason: "MAX_TOKENS",
            },
          ],
        }),
      } as Response);

      const response = await handler(
          createRequest()
      );

      await expectFallbackResponse(response);
    });

    // All status and language combinations
    const FALLBACK_CASES = LANGUAGES.flatMap(
        language =>
            STATUSES.map(status => ({
              language,
              status,
            }))
    );

    it.each(FALLBACK_CASES)(
        "should return the correct $language fallback for $status",
        async ({ language, status }) => {
          mockGeminiError(429);

          const body = {
            ...createRequestBody(),
            language,
            status,
          };

          const response = await handler(
              createRequest(body)
          );

          await expectFallbackResponse(
              response,
              body
          );
        }
    );

    it("should not expose Gemini failure details in the fallback response", async () => {
      mockFetch.mockRejectedValue(
          new Error(
              "Internal Gemini configuration error"
          )
      );

      const response = await handler(
          createRequest()
      );

      const body = await response.text();

      expect(response.status).toBe(200);

      expect(body).not.toContain(
          "Internal Gemini configuration error"
      );

      expect(body).not.toContain(API_KEY);
    });
  });

  describe("Unexpected internal errors", () => {
    it("should return HTTP 500 when authentication unexpectedly fails", async () => {
      mockGetUser.mockRejectedValue(
          new Error(
              "Authentication service unavailable"
          )
      );

      const response = await handler(
          createRequest()
      );

      await expectErrorResponse(
          response,
          500,
          "Internal server error"
      );

      expect(mockFetch).not.toHaveBeenCalled();
    });

    it("should return HTTP 500 when creating the authentication client fails", async () => {
      mockCreateAuthClient.mockImplementation(
          () => {
            throw new Error(
                "Authentication configuration error"
            );
          }
      );

      const response = await handler(
          createRequest()
      );

      await expectErrorResponse(
          response,
          500,
          "Internal server error"
      );

      expect(mockFetch).not.toHaveBeenCalled();
    });

    it("should preserve an explicit HttpError status and message", async () => {
      mockGetUser.mockRejectedValue(
          new HttpError(
              503,
              "Authentication temporarily unavailable"
          )
      );

      const response = await handler(
          createRequest()
      );

      await expectErrorResponse(
          response,
          503,
          "Authentication temporarily unavailable"
      );

      expect(mockFetch).not.toHaveBeenCalled();
    });

    it("should handle non-Error exceptions", async () => {
      mockGetUser.mockRejectedValue(
          "Unexpected authentication failure"
      );

      const response = await handler(
          createRequest()
      );

      await expectErrorResponse(
          response,
          500,
          "Internal server error"
      );

      expect(console.error).toHaveBeenCalledWith(
          "Edge Function error:",
          "Unknown error"
      );

      expect(mockFetch).not.toHaveBeenCalled();
    });

    it("should not expose internal error details in the HTTP response", async () => {
      mockGetUser.mockRejectedValue(
          new Error(
              "Internal authentication configuration error"
          )
      );

      const response = await handler(
          createRequest()
      );

      const body = await response.text();

      expect(response.status).toBe(500);

      expect(body).not.toContain(
          "Internal authentication configuration error"
      );

      expect(JSON.parse(body)).toEqual({
        success: false,
        message: "Internal server error",
      });
    });
  });
});
