import { createAdminClient } from "../../../../supabase/functions/_shared/supabase.ts";
import {
  consumeExplanationQuota,
} from "../../../../supabase/functions/explain-eligibility/rate-limit-service.ts";

jest.mock(
    "../../../../supabase/functions/_shared/supabase.ts",
    () => ({
      createAdminClient: jest.fn(),
    })
);

const mockCreateAdminClient =
    createAdminClient as jest.MockedFunction<typeof createAdminClient>;

const mockRpc = jest.fn();

const USER_ID = "11111111-1111-4111-8111-111111111111";
const SECOND_USER_ID = "22222222-2222-4222-8222-222222222222";

const CURRENT_TIME = "2026-12-02T08:00:00.000Z";
const RETRY_TIME = "2026-12-02T08:01:00.000Z";
const UNAVAILABLE_RETRY_TIME = "2026-12-02T08:00:30.000Z";

const RATE_LIMIT_REASONS = [
  "global_minute_limit",
  "global_daily_limit",
  "user_minute_limit",
  "user_hourly_limit",
  "user_daily_limit",
] as const;

const ALLOWED_RESPONSE = {
  allowed: true,
  reason: null,
  retry_after_seconds: 0,
  retry_available_at: null,
};

const DENIED_RESPONSE = {
  allowed: false,
  reason: "user_minute_limit",
  retry_after_seconds: 60,
  retry_available_at: RETRY_TIME,
};

const EXPECTED_ALLOWED_RESULT = {
  allowed: true,
  reason: null,
  retryAfterSeconds: 0,
  retryAvailableAt: null,
};

const EXPECTED_UNAVAILABLE_RESULT = {
  allowed: false,
  reason: "rate_limiter_unavailable",
  retryAfterSeconds: 30,
  retryAvailableAt: UNAVAILABLE_RETRY_TIME,
};

function mockQuotaResponse(data: unknown): void {
  mockRpc.mockResolvedValue({
    data,
    error: null,
  });
}

describe("consumeExplanationQuota", () => {
  beforeEach(() => {
    jest.resetAllMocks();

    jest.spyOn(Date, "now").mockReturnValue(
        Date.parse(CURRENT_TIME)
    );

    jest.spyOn(console, "warn").mockImplementation(() => {});

    mockCreateAdminClient.mockReturnValue({
      rpc: mockRpc,
    } as unknown as ReturnType<typeof createAdminClient>);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  // RPC invocation
  describe("RPC invocation", () => {
    it("creates an admin client", async () => {
      mockQuotaResponse([ALLOWED_RESPONSE]);

      await consumeExplanationQuota(USER_ID);

      expect(mockCreateAdminClient).toHaveBeenCalledTimes(1);
    });

    it("calls the correct quota reservation RPC", async () => {
      mockQuotaResponse([ALLOWED_RESPONSE]);

      await consumeExplanationQuota(USER_ID);

      expect(mockRpc).toHaveBeenCalledTimes(1);

      expect(mockRpc).toHaveBeenCalledWith(
          "consume_eligibility_explanation_quota",
          {
            p_user_id: USER_ID,
          }
      );
    });

    it("passes the supplied applicant ID", async () => {
      mockQuotaResponse([ALLOWED_RESPONSE]);

      await consumeExplanationQuota(SECOND_USER_ID);

      expect(mockRpc).toHaveBeenCalledWith(
          "consume_eligibility_explanation_quota",
          {
            p_user_id: SECOND_USER_ID,
          }
      );
    });

    it("reserves quota separately for each invocation", async () => {
      mockQuotaResponse([ALLOWED_RESPONSE]);

      await consumeExplanationQuota(USER_ID);
      await consumeExplanationQuota(SECOND_USER_ID);

      expect(mockRpc).toHaveBeenCalledTimes(2);

      expect(mockRpc).toHaveBeenNthCalledWith(
          1,
          "consume_eligibility_explanation_quota",
          {
            p_user_id: USER_ID,
          }
      );

      expect(mockRpc).toHaveBeenNthCalledWith(
          2,
          "consume_eligibility_explanation_quota",
          {
            p_user_id: SECOND_USER_ID,
          }
      );
    });
  });

  // Allowed quota
  describe("allowed quota", () => {
    it("returns a successful quota reservation", async () => {
      mockQuotaResponse([ALLOWED_RESPONSE]);

      const result = await consumeExplanationQuota(USER_ID);

      expect(result).toEqual(EXPECTED_ALLOWED_RESULT);
    });

    it("does not log a warning for an allowed reservation", async () => {
      mockQuotaResponse([ALLOWED_RESPONSE]);

      await consumeExplanationQuota(USER_ID);

      expect(console.warn).not.toHaveBeenCalled();
    });

    it("accepts additional response fields", async () => {
      mockQuotaResponse([
        {
          ...ALLOWED_RESPONSE,
          additional_field: "ignored",
        },
      ]);

      const result = await consumeExplanationQuota(USER_ID);

      expect(result).toEqual(EXPECTED_ALLOWED_RESULT);
    });
  });

  // Denied quota
  describe("denied quota", () => {
    it.each(RATE_LIMIT_REASONS)(
        "returns the %s reason",
        async (reason) => {
          mockQuotaResponse([
            {
              ...DENIED_RESPONSE,
              reason,
            },
          ]);

          const result = await consumeExplanationQuota(USER_ID);

          expect(result).toEqual({
            allowed: false,
            reason,
            retryAfterSeconds: 60,
            retryAvailableAt: RETRY_TIME,
          });
        }
    );

    it("does not log a warning for a valid denied reservation", async () => {
      mockQuotaResponse([DENIED_RESPONSE]);

      await consumeExplanationQuota(USER_ID);

      expect(console.warn).not.toHaveBeenCalled();
    });

    it.each([
      1,
      30,
      60,
      3600,
      86400,
    ])(
        "preserves a retry duration of %i seconds",
        async (retryAfterSeconds) => {
          const retryAvailableAt = new Date(
              Date.parse(CURRENT_TIME) +
              retryAfterSeconds * 1000
          ).toISOString();

          mockQuotaResponse([
            {
              ...DENIED_RESPONSE,
              retry_after_seconds: retryAfterSeconds,
              retry_available_at: retryAvailableAt,
            },
          ]);

          const result = await consumeExplanationQuota(USER_ID);

          expect(result).toEqual({
            allowed: false,
            reason: "user_minute_limit",
            retryAfterSeconds,
            retryAvailableAt,
          });
        }
    );

    it("normalizes a database timestamp to ISO format", async () => {
      mockQuotaResponse([
        {
          ...DENIED_RESPONSE,
          retry_available_at: "2026-12-02T16:01:00+08:00",
        },
      ]);

      const result = await consumeExplanationQuota(USER_ID);

      expect(result).toEqual({
        allowed: false,
        reason: "user_minute_limit",
        retryAfterSeconds: 60,
        retryAvailableAt: RETRY_TIME,
      });
    });

    it("accepts additional fields in a denied response", async () => {
      mockQuotaResponse([
        {
          ...DENIED_RESPONSE,
          additional_field: "ignored",
        },
      ]);

      const result = await consumeExplanationQuota(USER_ID);

      expect(result).toEqual({
        allowed: false,
        reason: "user_minute_limit",
        retryAfterSeconds: 60,
        retryAvailableAt: RETRY_TIME,
      });
    });
  });

  // Invalid RPC response
  describe("invalid RPC response", () => {
    const invalidResponses: Array<[string, unknown]> = [
      ["null", null],
      ["undefined", undefined],
      ["object", ALLOWED_RESPONSE],
      ["string", "invalid"],
      ["number", 123],
      ["boolean", true],
      ["empty array", []],
      [
        "multiple rows",
        [ALLOWED_RESPONSE, DENIED_RESPONSE],
      ],
    ];

    it.each(invalidResponses)(
        "fails closed when the RPC returns %s",
        async (_description, data) => {
          mockQuotaResponse(data);

          const result = await consumeExplanationQuota(USER_ID);

          expect(result).toEqual(EXPECTED_UNAVAILABLE_RESULT);

          expect(console.warn).toHaveBeenCalledWith(
              "[Eligibility Explanation] Rate limiter unavailable:",
              "Invalid quota reservation response"
          );
        }
    );
  });

  // Invalid quota row
  describe("invalid quota row", () => {
    const invalidRows: Array<[string, unknown]> = [
      ["null", null],
      ["undefined", undefined],
      ["false", false],
      ["zero", 0],
      ["empty string", ""],
      ["string", "invalid"],
      ["number", 123],
      ["boolean", true],
      ["array", []],
    ];

    it.each(invalidRows)(
        "fails closed when the quota row is %s",
        async (_description, row) => {
          mockQuotaResponse([row]);

          const result = await consumeExplanationQuota(USER_ID);

          expect(result).toEqual(EXPECTED_UNAVAILABLE_RESULT);

          expect(console.warn).toHaveBeenCalledWith(
              "[Eligibility Explanation] Rate limiter unavailable:",
              "Invalid quota response"
          );
        }
    );
  });

  // Invalid allowed quota
  describe("invalid allowed quota", () => {
    const invalidFields: Array<[string, unknown]> = [
      ["reason", "user_minute_limit"],
      ["reason", undefined],
      ["reason", ""],
      ["reason", false],
      ["retry_after_seconds", 1],
      ["retry_after_seconds", -1],
      ["retry_after_seconds", "0"],
      ["retry_after_seconds", null],
      ["retry_after_seconds", undefined],
      ["retry_available_at", RETRY_TIME],
      ["retry_available_at", ""],
      ["retry_available_at", undefined],
      ["retry_available_at", 0],
    ];

    it.each(invalidFields)(
        "rejects an invalid %s value of %p",
        async (field, value) => {
          mockQuotaResponse([
            {
              ...ALLOWED_RESPONSE,
              [field]: value,
            },
          ]);

          const result = await consumeExplanationQuota(USER_ID);

          expect(result).toEqual(EXPECTED_UNAVAILABLE_RESULT);

          expect(console.warn).toHaveBeenCalledWith(
              "[Eligibility Explanation] Rate limiter unavailable:",
              "Invalid allowed quota response"
          );
        }
    );
  });

  // Invalid denied quota
  describe("invalid denied quota", () => {
    const invalidFields: Array<[string, unknown]> = [
      ["allowed", undefined],
      ["allowed", null],
      ["allowed", "false"],
      ["allowed", 0],
      ["allowed", 1],

      ["reason", undefined],
      ["reason", null],
      ["reason", ""],
      ["reason", "unknown_limit"],
      ["reason", "rate_limiter_unavailable"],
      ["reason", "USER_MINUTE_LIMIT"],
      ["reason", 123],
      ["reason", false],
      ["reason", {}],
      ["reason", []],

      ["retry_after_seconds", undefined],
      ["retry_after_seconds", null],
      ["retry_after_seconds", "60"],
      ["retry_after_seconds", false],
      ["retry_after_seconds", 0],
      ["retry_after_seconds", -1],
      ["retry_after_seconds", 1.5],
      ["retry_after_seconds", NaN],
      ["retry_after_seconds", Infinity],
      ["retry_after_seconds", -Infinity],

      ["retry_available_at", undefined],
      ["retry_available_at", null],
      ["retry_available_at", 123],
      ["retry_available_at", false],
      ["retry_available_at", {}],
      ["retry_available_at", ""],
      ["retry_available_at", "invalid-date"],
    ];

    it.each(invalidFields)(
        "rejects an invalid %s value of %p",
        async (field, value) => {
          mockQuotaResponse([
            {
              ...DENIED_RESPONSE,
              [field]: value,
            },
          ]);

          const result = await consumeExplanationQuota(USER_ID);

          expect(result).toEqual(EXPECTED_UNAVAILABLE_RESULT);

          expect(console.warn).toHaveBeenCalledWith(
              "[Eligibility Explanation] Rate limiter unavailable:",
              "Invalid denied quota response"
          );
        }
    );

    it("rejects an empty quota object", async () => {
      mockQuotaResponse([{}]);

      const result = await consumeExplanationQuota(USER_ID);

      expect(result).toEqual(EXPECTED_UNAVAILABLE_RESULT);
    });
  });

  // Database errors
  describe("database errors", () => {
    it("fails closed when the RPC returns a database error", async () => {
      mockRpc.mockResolvedValue({
        data: null,
        error: {
          message: "Database unavailable",
        },
      });

      const result = await consumeExplanationQuota(USER_ID);

      expect(result).toEqual(EXPECTED_UNAVAILABLE_RESULT);

      expect(console.warn).toHaveBeenCalledWith(
          "[Eligibility Explanation] Rate limiter unavailable:",
          "Quota reservation failed: Database unavailable"
      );
    });

    it("prioritizes a database error over valid response data", async () => {
      mockRpc.mockResolvedValue({
        data: [ALLOWED_RESPONSE],
        error: {
          message: "Database error",
        },
      });

      const result = await consumeExplanationQuota(USER_ID);

      expect(result).toEqual(EXPECTED_UNAVAILABLE_RESULT);

      expect(console.warn).toHaveBeenCalledWith(
          "[Eligibility Explanation] Rate limiter unavailable:",
          "Quota reservation failed: Database error"
      );
    });

    it("fails closed when the RPC rejects", async () => {
      mockRpc.mockRejectedValue(
          new Error("Network unavailable")
      );

      const result = await consumeExplanationQuota(USER_ID);

      expect(result).toEqual(EXPECTED_UNAVAILABLE_RESULT);

      expect(console.warn).toHaveBeenCalledWith(
          "[Eligibility Explanation] Rate limiter unavailable:",
          "Network unavailable"
      );
    });

    it("fails closed when the RPC throws synchronously", async () => {
      mockRpc.mockImplementation(() => {
        throw new Error("Unexpected RPC error");
      });

      const result = await consumeExplanationQuota(USER_ID);

      expect(result).toEqual(EXPECTED_UNAVAILABLE_RESULT);

      expect(console.warn).toHaveBeenCalledWith(
          "[Eligibility Explanation] Rate limiter unavailable:",
          "Unexpected RPC error"
      );
    });
  });

  // Admin client errors
  describe("admin client errors", () => {
    it("fails closed when admin client initialization fails", async () => {
      mockCreateAdminClient.mockImplementation(() => {
        throw new Error("Missing environment variable");
      });

      const result = await consumeExplanationQuota(USER_ID);

      expect(result).toEqual(EXPECTED_UNAVAILABLE_RESULT);

      expect(mockRpc).not.toHaveBeenCalled();

      expect(console.warn).toHaveBeenCalledWith(
          "[Eligibility Explanation] Rate limiter unavailable:",
          "Missing environment variable"
      );
    });
  });

  // Unexpected exceptions
  describe("unexpected exceptions", () => {
    const unexpectedErrors: Array<[string, unknown]> = [
      ["string", "Unexpected error"],
      ["number", 123],
      ["object", { message: "Unexpected error" }],
      ["null", null],
      ["undefined", undefined],
    ];

    it.each(unexpectedErrors)(
        "handles a non-Error rejection containing %s",
        async (_description, error) => {
          mockRpc.mockRejectedValue(error);

          const result = await consumeExplanationQuota(USER_ID);

          expect(result).toEqual(EXPECTED_UNAVAILABLE_RESULT);

          expect(console.warn).toHaveBeenCalledWith(
              "[Eligibility Explanation] Rate limiter unavailable:",
              "Unknown error"
          );
        }
    );

    it("handles a non-Error admin client exception", async () => {
      mockCreateAdminClient.mockImplementation(() => {
        throw "Unexpected initialization error";
      });

      const result = await consumeExplanationQuota(USER_ID);

      expect(result).toEqual(EXPECTED_UNAVAILABLE_RESULT);

      expect(mockRpc).not.toHaveBeenCalled();

      expect(console.warn).toHaveBeenCalledWith(
          "[Eligibility Explanation] Rate limiter unavailable:",
          "Unknown error"
      );
    });
  });

  // Fail-closed retry behaviour
  describe("fail-closed retry behaviour", () => {
    it("returns a default retry duration of 30 seconds", async () => {
      mockRpc.mockRejectedValue(
          new Error("Database unavailable")
      );

      const result = await consumeExplanationQuota(USER_ID);

      expect(result.retryAfterSeconds).toBe(30);
    });

    it("calculates the retry timestamp from the current time", async () => {
      mockRpc.mockRejectedValue(
          new Error("Database unavailable")
      );

      const result = await consumeExplanationQuota(USER_ID);

      expect(result.retryAvailableAt).toBe(
          UNAVAILABLE_RETRY_TIME
      );
    });

    it("recalculates the retry timestamp for subsequent failures", async () => {
      mockRpc.mockRejectedValue(
          new Error("Database unavailable")
      );

      const firstResult = await consumeExplanationQuota(USER_ID);

      jest.spyOn(Date, "now").mockReturnValue(
          Date.parse("2026-12-02T08:05:00.000Z")
      );

      const secondResult = await consumeExplanationQuota(USER_ID);

      expect(firstResult.retryAvailableAt).toBe(
          UNAVAILABLE_RETRY_TIME
      );

      expect(secondResult.retryAvailableAt).toBe(
          "2026-12-02T08:05:30.000Z"
      );
    });

    it("allows a subsequent reservation after the database recovers", async () => {
      mockRpc
          .mockRejectedValueOnce(
              new Error("Database unavailable")
          )
          .mockResolvedValueOnce({
            data: [ALLOWED_RESPONSE],
            error: null,
          });

      const firstResult = await consumeExplanationQuota(USER_ID);
      const secondResult = await consumeExplanationQuota(USER_ID);

      expect(firstResult).toEqual(
          EXPECTED_UNAVAILABLE_RESULT
      );

      expect(secondResult).toEqual(
          EXPECTED_ALLOWED_RESULT
      );

      expect(mockRpc).toHaveBeenCalledTimes(2);
    });

    it("returns a valid denial after the database recovers", async () => {
      mockRpc
          .mockRejectedValueOnce(
              new Error("Database unavailable")
          )
          .mockResolvedValueOnce({
            data: [DENIED_RESPONSE],
            error: null,
          });

      const firstResult = await consumeExplanationQuota(USER_ID);
      const secondResult = await consumeExplanationQuota(USER_ID);

      expect(firstResult).toEqual(
          EXPECTED_UNAVAILABLE_RESULT
      );

      expect(secondResult).toEqual({
        allowed: false,
        reason: "user_minute_limit",
        retryAfterSeconds: 60,
        retryAvailableAt: RETRY_TIME,
      });
    });
  });
});
