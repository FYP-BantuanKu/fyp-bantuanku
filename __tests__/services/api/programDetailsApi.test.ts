import {
  fetchProgramDetails,
} from "../../../src/services/api/programDetailsApi";

import {
  PROGRAM_DETAILS_TIMEOUT_MS,
  STR_SCHEME_YEAR,
} from "../../../src/constants/programs/programDetails";

import type {
  ProgramDetails,
} from "../../../src/types/programs";

import type {
  SupportedLanguage,
} from "../../../src/i18n/types";

const BASE_URL = "https://mock-api.example.com";

const validDetails: ProgramDetails = {
  programCode: "STR",
  language: "en",
  schemeYear: STR_SCHEME_YEAR,
  officialUrl: "https://example.com",
  lastReviewedAt: "2026-09-14",
  updatedAt: "2026-12-10T00:00:00Z",
  content: {
    description: "Government financial assistance",
    benefitSummary: "Financial assistance",
    eligibilityRequirements: ["Requirement"],
    benefits: ["Benefit"],
    requiredDocuments: ["Document"],
    applicationProcedures: ["Procedure"],
    applicationPeriod: "Throughout the year",
    notes: ["Additional information"],
  },
  sources: [
    {
      name: "Official reference",
      url: "https://example.com/reference",
    },
  ],
};

const mockFetch = jest.fn();
const originalFetch = global.fetch;

// Mock a successful JSON response
function mockResponse(data: unknown) {
  mockFetch.mockResolvedValue({
    ok: true,
    status: 200,
    json: jest.fn().mockResolvedValue(data),
  });
}

// Retrieve STR details
function requestStrDetails() {
  return fetchProgramDetails(
      BASE_URL,
      "STR",
      "en",
      STR_SCHEME_YEAR
  );
}

describe("Program details API", () => {
  beforeEach(() => {
    mockFetch.mockReset();
    global.fetch = mockFetch;
  });

  afterEach(() => {
    global.fetch = originalFetch;
    jest.useRealTimers();
  });

  describe("Request construction", () => {
    it("retrieves STR details with language and scheme year", async () => {
      mockResponse({
        success: true,
        data: validDetails,
      });

      await expect(
          requestStrDetails()
      ).resolves.toEqual(validDetails);

      expect(mockFetch).toHaveBeenCalledWith(
          `${BASE_URL}/api/v1/programs/STR/details?language=en&year=${STR_SCHEME_YEAR}`,
          expect.objectContaining({
            method: "GET",
            headers: {
              Accept: "application/json",
            },
            signal: expect.anything(),
          })
      );
    });

    it.each(["BA", "BAT", "BPT", "BWE"] as const)(
        "retrieves %s details without a scheme year",
        async (programCode) => {
          const {
            schemeYear,
            ...remainingDetails
          } = validDetails;

          const details = {
            ...remainingDetails,
            programCode,
          };

          mockResponse({
            success: true,
            data: details,
          });

          await expect(
              fetchProgramDetails(
                  BASE_URL,
                  programCode,
                  "en"
              )
          ).resolves.toEqual(details);

          expect(mockFetch).toHaveBeenCalledWith(
              `${BASE_URL}/api/v1/programs/${programCode}/details?language=en`,
              expect.anything()
          );
        }
    );

    it.each(["en", "ms", "zh"] as const)(
        "supports the %s language",
        async (language) => {
          const details = {
            ...validDetails,
            language,
          };

          mockResponse({
            success: true,
            data: details,
          });

          await expect(
              fetchProgramDetails(
                  BASE_URL,
                  "STR",
                  language,
                  STR_SCHEME_YEAR
              )
          ).resolves.toEqual(details);
        }
    );

    it("rejects unsupported languages before fetching", async () => {
      await expect(
          fetchProgramDetails(
              BASE_URL,
              "STR",
              "fr" as SupportedLanguage,
              STR_SCHEME_YEAR
          )
      ).rejects.toThrow(
          "Unsupported program details language"
      );

      expect(mockFetch).not.toHaveBeenCalled();
    });

    it.each([
      undefined,
      2019,
      2026.5,
      NaN,
    ])(
        "rejects invalid STR scheme year: %s",
        async (year) => {
          await expect(
              fetchProgramDetails(
                  BASE_URL,
                  "STR",
                  "en",
                  year
              )
          ).rejects.toThrow("Invalid STR scheme year");

          expect(mockFetch).not.toHaveBeenCalled();
        }
    );
  });

  describe("Response validation", () => {
    it.each([
      null,
      [],
      {},
      { success: false, data: validDetails },
      { success: true, data: null },
      { success: true, data: [] },
    ])(
        "rejects an invalid response structure: %j",
        async (response) => {
          mockResponse(response);

          await expect(
              requestStrDetails()
          ).rejects.toThrow(
              "STR API returned invalid program details"
          );
        }
    );

    it.each([
      ["programCode", "BA"],
      ["language", "ms"],
      ["schemeYear", STR_SCHEME_YEAR - 1],
      ["schemeYear", undefined],
      ["schemeYear", "2026"],
      ["officialUrl", "http://example.com"],
      ["officialUrl", "invalid-url"],
      ["officialUrl", "https://user:pass@example.com"],
      ["updatedAt", ""],
      ["updatedAt", null],
      ["lastReviewedAt", ""],
      ["lastReviewedAt", undefined],
      ["content", null],
      ["sources", null],
      ["sources", {}],
    ])(
        "rejects invalid response field %s: %j",
        async (field, value) => {
          mockResponse({
            success: true,
            data: {
              ...validDetails,
              [field]: value,
            },
          });

          await expect(
              requestStrDetails()
          ).rejects.toThrow(
              "STR API returned invalid program details"
          );
        }
    );

    it.each([
      ["description", ""],
      ["description", null],
      ["benefitSummary", "   "],
      ["applicationPeriod", 2026],
      ["eligibilityRequirements", null],
      ["benefits", "Benefit"],
      ["requiredDocuments", [123]],
      ["applicationProcedures", [""]],
      ["notes", ["   "]],
    ])(
        "rejects invalid content field %s: %j",
        async (field, value) => {
          mockResponse({
            success: true,
            data: {
              ...validDetails,
              content: {
                ...validDetails.content,
                [field]: value,
              },
            },
          });

          await expect(
              requestStrDetails()
          ).rejects.toThrow(
              "STR API returned invalid program details"
          );
        }
    );

    it.each([
      null,
      {},
      { name: "", url: "https://example.com" },
      { name: "Reference", url: "http://example.com" },
      { name: "Reference", url: "invalid-url" },
      {
        name: "Reference",
        url: "https://user:pass@example.com",
      },
    ])(
        "rejects an invalid reference source: %j",
        async (source) => {
          mockResponse({
            success: true,
            data: {
              ...validDetails,
              sources: [source],
            },
          });

          await expect(
              requestStrDetails()
          ).rejects.toThrow(
              "STR API returned invalid program details"
          );
        }
    );

    it("rejects JKM details containing a scheme year", async () => {
      mockResponse({
        success: true,
        data: {
          ...validDetails,
          programCode: "BA",
        },
      });

      await expect(
          fetchProgramDetails(BASE_URL, "BA", "en")
      ).rejects.toThrow(
          "BA API returned invalid program details"
      );
    });

    it("accepts a null last reviewed date", async () => {
      const details = {
        ...validDetails,
        lastReviewedAt: null,
      };

      mockResponse({
        success: true,
        data: details,
      });

      await expect(
          requestStrDetails()
      ).resolves.toEqual(details);
    });

    it("accepts empty optional information lists", async () => {
      const details = {
        ...validDetails,
        content: {
          ...validDetails.content,
          eligibilityRequirements: [],
          benefits: [],
          requiredDocuments: [],
          applicationProcedures: [],
          notes: [],
        },
        sources: [],
      };

      mockResponse({
        success: true,
        data: details,
      });

      await expect(
          requestStrDetails()
      ).resolves.toEqual(details);
    });
  });

  describe("Error handling", () => {
    it.each([400, 404, 429, 500, 503])(
        "handles HTTP %s responses",
        async (status) => {
          mockFetch.mockResolvedValue({
            ok: false,
            status,
          });

          await expect(
              requestStrDetails()
          ).rejects.toThrow(
              `Failed to retrieve STR program details (HTTP ${status})`
          );
        }
    );

    it("handles invalid JSON", async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        status: 200,
        json: jest.fn().mockRejectedValue(
            new SyntaxError("Invalid JSON")
        ),
      });

      await expect(
          requestStrDetails()
      ).rejects.toThrow(
          "STR API returned invalid JSON"
      );
    });

    it("handles network failures", async () => {
      mockFetch.mockRejectedValue(
          new Error("Network unavailable")
      );

      await expect(
          requestStrDetails()
      ).rejects.toThrow("Network unavailable");
    });

    it("aborts requests exceeding the timeout", async () => {
      jest.useFakeTimers();

      mockFetch.mockImplementation(
          (_url: string, options: RequestInit) =>
              new Promise((_resolve, reject) => {
                options.signal?.addEventListener(
                    "abort",
                    () => reject(new Error("Aborted"))
                );
              })
      );

      const request = requestStrDetails();

      const assertion = expect(
          request
      ).rejects.toThrow(
          "STR program details request timed out"
      );

      jest.advanceTimersByTime(
          PROGRAM_DETAILS_TIMEOUT_MS
      );

      await assertion;

      expect(
          mockFetch.mock.calls[0][1].signal.aborted
      ).toBe(true);
    });

    it("clears the timeout after a successful request", async () => {
      jest.useFakeTimers();

      mockResponse({
        success: true,
        data: validDetails,
      });

      await requestStrDetails();

      expect(jest.getTimerCount()).toBe(0);
    });
  });
});
