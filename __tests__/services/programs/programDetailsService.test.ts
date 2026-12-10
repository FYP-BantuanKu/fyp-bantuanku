import type {
  ProgramDetails,
} from "../../../src/types/programs";

import {
  STR_SCHEME_YEAR,
} from "../../../src/constants/programs/programDetails";

jest.mock("../../../src/services/api", () => ({
  getStrProgramDetails: jest.fn(),
  getJkmProgramDetails: jest.fn(),
}));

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
    eligibilityRequirements: [],
    benefits: [],
    requiredDocuments: [],
    applicationProcedures: [],
    applicationPeriod: "Throughout the year",
    notes: [],
  },
  sources: [],
};

describe("Program details service", () => {
  let getProgramDetails: typeof import(
      "../../../src/services/programs/programDetailsService"
      ).getProgramDetails;

  let mockStrApi: jest.Mock;
  let mockJkmApi: jest.Mock;

  beforeEach(() => {
    jest.resetModules();

    const api = require("../../../src/services/api");

    mockStrApi = api.getStrProgramDetails;
    mockJkmApi = api.getJkmProgramDetails;

    getProgramDetails = require(
        "../../../src/services/programs/programDetailsService"
    ).getProgramDetails;
  });

  it("routes STR requests to the STR API", async () => {
    mockStrApi.mockResolvedValue(validDetails);

    await expect(
        getProgramDetails("STR", "en")
    ).resolves.toEqual(validDetails);

    expect(mockStrApi).toHaveBeenCalledWith("en");
    expect(mockJkmApi).not.toHaveBeenCalled();
  });

  it.each(["BA", "BAT", "BPT", "BWE"] as const)(
      "routes %s requests to the JKM API",
      async (programCode) => {
        const {
          schemeYear,
          ...remainingDetails
        } = validDetails;

        const details = {
          ...remainingDetails,
          programCode,
        };

        mockJkmApi.mockResolvedValue(details);

        await expect(
            getProgramDetails(programCode, "en")
        ).resolves.toEqual(details);

        expect(mockJkmApi).toHaveBeenCalledWith(
            programCode,
            "en"
        );

        expect(mockStrApi).not.toHaveBeenCalled();
      }
  );

  it.each(["en", "ms", "zh"] as const)(
      "forwards the %s language to the STR API",
      async (language) => {
        mockStrApi.mockResolvedValue({
          ...validDetails,
          language,
        });

        await getProgramDetails("STR", language);

        expect(mockStrApi).toHaveBeenCalledWith(
            language
        );
      }
  );

  it.each(["en", "ms", "zh"] as const)(
      "forwards the %s language to the JKM API",
      async (language) => {
        const {
          schemeYear,
          ...remainingDetails
        } = validDetails;

        mockJkmApi.mockResolvedValue({
          ...remainingDetails,
          programCode: "BA",
          language,
        });

        await getProgramDetails("BA", language);

        expect(mockJkmApi).toHaveBeenCalledWith(
            "BA",
            language
        );
      }
  );

  it("reuses cached program information", async () => {
    mockStrApi.mockResolvedValue(validDetails);

    await getProgramDetails("STR", "en");
    await getProgramDetails("STR", "en");

    expect(mockStrApi).toHaveBeenCalledTimes(1);
  });

  it("retrieves new information when refresh is forced", async () => {
    const updatedDetails = {
      ...validDetails,
      updatedAt: "2026-12-10T01:00:00Z",
    };

    mockStrApi
        .mockResolvedValueOnce(validDetails)
        .mockResolvedValueOnce(updatedDetails);

    await getProgramDetails("STR", "en");

    await expect(
        getProgramDetails("STR", "en", {
          forceRefresh: true,
        })
    ).resolves.toEqual(updatedDetails);

    expect(mockStrApi).toHaveBeenCalledTimes(2);
  });

  it("deduplicates concurrent service requests", async () => {
    mockStrApi.mockResolvedValue(validDetails);

    await Promise.all([
      getProgramDetails("STR", "en"),
      getProgramDetails("STR", "en"),
      getProgramDetails("STR", "en"),
    ]);

    expect(mockStrApi).toHaveBeenCalledTimes(1);
  });

  it("propagates STR API errors", async () => {
    mockStrApi.mockRejectedValue(
        new Error("STR API unavailable")
    );

    await expect(
        getProgramDetails("STR", "en")
    ).rejects.toThrow("STR API unavailable");
  });

  it("propagates JKM API errors", async () => {
    mockJkmApi.mockRejectedValue(
        new Error("JKM API unavailable")
    );

    await expect(
        getProgramDetails("BA", "en")
    ).rejects.toThrow("JKM API unavailable");
  });

  it("allows another request after an API failure", async () => {
    mockStrApi
        .mockRejectedValueOnce(
            new Error("API unavailable")
        )
        .mockResolvedValueOnce(validDetails);

    await expect(
        getProgramDetails("STR", "en")
    ).rejects.toThrow("API unavailable");

    await expect(
        getProgramDetails("STR", "en")
    ).resolves.toEqual(validDetails);

    expect(mockStrApi).toHaveBeenCalledTimes(2);
  });
});
