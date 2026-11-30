import { assessApplicantEligibility } from "../../../src/services/eligibility/eligibility.ts";
import { getApplicantEligibilityData } from "../../../src/services/eligibility/eligibilityDataService.ts";
import { getJkmEligibilityCriteria } from "../../../src/services/api";
import type { EligibilityFactsInput } from "../../../src/utils/eligibility/eligibilityFacts.ts";
import { bweApiResponse } from "../../fixtures/bweApiResponse.ts";

jest.mock(
    "../../../src/services/eligibility/eligibilityDataService.ts",
    () => ({
      getApplicantEligibilityData: jest.fn(),
    })
);

jest.mock("../../../src/services/api/jkmApi.ts", () => ({
  getJkmEligibilityCriteria: jest.fn(),
}));

const mockGetApplicantEligibilityData =
    jest.mocked(getApplicantEligibilityData);

const mockGetJkmEligibilityCriteria =
    jest.mocked(getJkmEligibilityCriteria);

function createApplicant(
    overrides: Partial<EligibilityFactsInput> = {}
): EligibilityFactsInput {
  const base: EligibilityFactsInput = {
    profile: {
      date_of_birth: "1961-05-15",
      citizenship: "Malaysian",
      marital_status: "single",
      is_student: false,
      study_mode: null,
      institution_type: null,
    },

    address: {
      state_territory: "Selangor",
      country_code: "Malaysia",
    },

    financialProfile: {
      monthly_personal_income: 500,
      monthly_household_income: 1000,
    },

    householdMembers: [
      {
        relationship: "child",
        date_of_birth: "1990-01-01",
        is_dependent: false,
        identification_no: null,
        citizenship: "Malaysian",
        employment_status: null,
        monthly_income: null,
        is_student: false,
        study_mode: null,
        institution_type: null,
      },
    ],

    householdMembersComplete: true,

    healthProfile: {
      is_oku: false,
      oku_registered: false,
      has_chronic_illness: false,
      is_bedridden: false,
      requires_continuous_treatment: false,
      treatment_start_date: null,
    },

    livingArrangement: {
      lives_with_family: true,
      depends_on_family: false,
      depends_on_caregiver: false,
      is_in_institution: false,
      institution_type: null,
    },

    caregivers: [],
    welfareAssistance: [],
  };

  return {
    ...base,
    ...overrides,
    profile: {
      ...base.profile,
      ...overrides.profile,
    },
  };
}

beforeEach(() => {
  jest.resetAllMocks();

  mockGetApplicantEligibilityData.mockResolvedValue(
      createApplicant()
  );

  mockGetJkmEligibilityCriteria.mockResolvedValue(
      structuredClone(bweApiResponse)
  );
});

describe("BantuanKu - BWE Assessment Integration", () => {
  test("BWE-INT-001 - Eligible Applicant", async () => {
    const assessment = await assessApplicantEligibility("BWE");

    expect(assessment.result.status).toBe(
        "potentially_eligible"
    );

    expect(assessment.result.matchedRuleIds).toContain(
        "BWE-001"
    );

    expect(
        assessment.facts.ageByBirthYear
    ).toBeGreaterThanOrEqual(60);

    expect(assessment.facts.monthlyHouseholdIncome).toBe(
        1000
    );

    expect(assessment.facts.perCapitaHouseholdIncome).toBe(
        500
    );
  });

  test("BWE-INT-002 - Applicant Below Minimum Age", async () => {
    mockGetApplicantEligibilityData.mockResolvedValue(
        createApplicant({
          profile: {
            ...createApplicant().profile,
            date_of_birth: "1981-05-15",
          },
        })
    );

    const assessment = await assessApplicantEligibility("BWE");

    expect(assessment.result.status).toBe(
        "potentially_ineligible"
    );

    expect(assessment.result.matchedRuleIds).toContain(
        "BWE-003"
    );
  });

  test("BWE-INT-003 - Missing Required Information", async () => {
    mockGetApplicantEligibilityData.mockResolvedValue(
        createApplicant({
          financialProfile: null,
          livingArrangement: null,
        })
    );

    const assessment = await assessApplicantEligibility("BWE");

    expect(assessment.result.status).toBe(
        "insufficient_information"
    );

    expect(
        assessment.result.ruleResults.find(
            (rule) => rule.ruleId === "BWE-001"
        )?.matched
    ).toBeNull();
  });

  test("BWE-INT-004 - No Eligibility Rules", async () => {
    const response = structuredClone(bweApiResponse);

    response.data.criteria.rules = [];

    mockGetJkmEligibilityCriteria.mockResolvedValue(
        response
    );

    await expect(
        assessApplicantEligibility("BWE")
    ).rejects.toThrow(
        "JKM eligibility criteria must contain rules"
    );
  });

  test("BWE-INT-005 - Applicant Retrieval Failure", async () => {
    mockGetApplicantEligibilityData.mockRejectedValue(
        new Error("Supabase retrieval failed")
    );

    await expect(
        assessApplicantEligibility("BWE")
    ).rejects.toThrow(
        "Supabase retrieval failed"
    );
  });

  test("BWE-INT-006 - JKM API Failure", async () => {
    mockGetJkmEligibilityCriteria.mockRejectedValue(
        new Error("JKM API unavailable")
    );

    await expect(
        assessApplicantEligibility("BWE")
    ).rejects.toThrow(
        "JKM API unavailable"
    );
  });

  test("BWE-INT-007 - Criteria Version", async () => {
    const assessment = await assessApplicantEligibility("BWE");

    expect(assessment.criteriaVersion).toBe(2);
    expect(assessment.programCode).toBe("BWE");
  });

  test("BWE-INT-008 - Complete Assessment Output", async () => {
    const assessment = await assessApplicantEligibility("BWE");

    expect(assessment.facts).toBeDefined();
    expect(assessment.rules).toHaveLength(3);
    expect(assessment.result.ruleResults).toHaveLength(3);

    expect(
        assessment.rules.map((rule) => rule.id)
    ).toEqual([
      "BWE-001",
      "BWE-002",
      "BWE-003",
    ]);

    expect(
        assessment.rules[0].governmentOutcome
    ).toBe("preliminary_match");
  });

  test("009 - Dynamic Thresholds", async () => {
    const assessment = await assessApplicantEligibility(
        "BWE",
        {
          thresholds: {
            householdIncomeLimit: 1236,
          },
        }
    );

    expect(assessment.result.status).toBe(
        "potentially_eligible"
    );
  });

  test("BWE-INT-010 - Assessment Timestamp", async () => {
    const assessment = await assessApplicantEligibility("BWE");

    expect(
        Number.isNaN(Date.parse(assessment.assessedAt))
    ).toBe(false);

    expect(
        new Date(assessment.assessedAt).toISOString()
    ).toBe(assessment.assessedAt);
  });

  test.each([
    [true, false],
    [false, true],
    [true, null],
    [null, true],
  ])(
      "BWE-INT-011 - Special consideration with co-residence %p and dependency %p",
      async (livesWithFamilyOrCaregiver, dependsOnFamilyOrCaregiver) => {
        mockGetApplicantEligibilityData.mockResolvedValue(
            createApplicant({
              householdMembers: [],
              livingArrangement: null,

              financialProfile: {
                monthly_personal_income: 500,
                monthly_household_income: 2000,
              },

              bwe: {
                assessmentSource: "questionnaire",
                hasChildren: false,
                livesWithFamilyOrCaregiver,
                dependsOnFamilyOrCaregiver,
                isInInstitution: false,
                familyOrCaregiverMonthlyIncome: 3000,
                familyOrCaregiverHouseholdSize: 3,
              },
            })
        );

        const assessment = await assessApplicantEligibility("BWE");

        expect(assessment.facts.hasChildren).toBe(false);

        expect(
            assessment.facts.livesWithFamilyOrCaregiver
        ).toBe(livesWithFamilyOrCaregiver);

        expect(
            assessment.facts.dependsOnFamilyOrCaregiver
        ).toBe(dependsOnFamilyOrCaregiver);

        expect(
            assessment.facts.familyOrCaregiverIncomeExceedsPgk
        ).toBe(true);

        expect(assessment.result.status).toBe(
            "manual_verification"
        );

        expect(assessment.result.matchedRuleIds).toEqual([
          "BWE-002",
        ]);
      }
  );

  test("BWE-INT-012 - Missing supporting household size", async () => {
    mockGetApplicantEligibilityData.mockResolvedValue(
        createApplicant({
          householdMembers: [],
          livingArrangement: null,

          financialProfile: {
            monthly_personal_income: 500,
            monthly_household_income: 2000,
          },

          bwe: {
            hasChildren: false,
            livesWithFamilyOrCaregiver: true,
            dependsOnFamilyOrCaregiver: false,
            isInInstitution: false,
            familyOrCaregiverMonthlyIncome: 3000,
            familyOrCaregiverHouseholdSize: null,
          },
        })
    );

    const assessment = await assessApplicantEligibility("BWE");

    expect(
        assessment.facts.familyOrCaregiverIncomeExceedsPgk
    ).toBeNull();

    expect(assessment.result.status).toBe(
        "insufficient_information"
    );
  });

  test("BWE-INT-013 - Supporting household does not exceed PGK", async () => {
    mockGetApplicantEligibilityData.mockResolvedValue(
        createApplicant({
          householdMembers: [],
          livingArrangement: null,

          financialProfile: {
            monthly_personal_income: 500,
            monthly_household_income: 2000,
          },

          bwe: {
            hasChildren: false,
            livesWithFamilyOrCaregiver: true,
            dependsOnFamilyOrCaregiver: false,
            isInInstitution: false,
            familyOrCaregiverMonthlyIncome: 1236,
            familyOrCaregiverHouseholdSize: 2,
          },
        })
    );

    const assessment = await assessApplicantEligibility("BWE");

    expect(
        assessment.facts.familyOrCaregiverIncomeExceedsPgk
    ).toBe(false);

    expect(assessment.result.status).toBe(
        "potentially_ineligible"
    );

    expect(assessment.result.matchedRuleIds).toEqual([
      "BWE-003",
    ]);
  });

  test("BWE-INT-014 - Conflicting institution declarations", async () => {
    mockGetApplicantEligibilityData.mockResolvedValue(
        createApplicant({
          livingArrangement: {
            ...createApplicant().livingArrangement!,
            is_in_institution: true,
            institution_type: "jkm_institution",
          },

          bwe: {
            assessmentSource: "questionnaire",
            isInInstitution: false,
          },
        })
    );

    const assessment = await assessApplicantEligibility("BWE");

    expect(
        assessment.facts.residesInExcludedInstitution
    ).toBeNull();

    expect(assessment.result.status).toBe(
        "insufficient_information"
    );
  });

  test("BWE-INT-015 - Final application institution declaration takes precedence", async () => {
    mockGetApplicantEligibilityData.mockResolvedValue(
        createApplicant({
          livingArrangement: {
            ...createApplicant().livingArrangement!,
            is_in_institution: true,
            institution_type: "jkm_institution",
          },

          bwe: {
            assessmentSource: "application",
            isInInstitution: false,
          },
        })
    );

    const assessment = await assessApplicantEligibility("BWE");

    expect(
        assessment.facts.residesInExcludedInstitution
    ).toBe(false);

    expect(assessment.result.status).toBe(
        "potentially_eligible"
    );

    expect(assessment.result.matchedRuleIds).toEqual([
      "BWE-001",
    ]);
  });

  test("BWE-INT-016 - Recorded child conflicts with questionnaire declaration", async () => {
    mockGetApplicantEligibilityData.mockResolvedValue(
        createApplicant({
          livingArrangement: null,

          financialProfile: {
            monthly_personal_income: 500,
            monthly_household_income: 2000,
          },

          bwe: {
            hasChildren: false,
            livesWithFamilyOrCaregiver: true,
            dependsOnFamilyOrCaregiver: true,
            isInInstitution: false,
            familyOrCaregiverMonthlyIncome: 3000,
            familyOrCaregiverHouseholdSize: 3,
          },
        })
    );

    const assessment = await assessApplicantEligibility("BWE");

    expect(assessment.facts.hasChildren).toBeNull();

    expect(assessment.result.status).toBe(
        "insufficient_information"
    );
  });

  test("BWE-INT-017 - Applicant residing overseas cannot qualify for special consideration", async () => {
    mockGetApplicantEligibilityData.mockResolvedValue(
        createApplicant({
          householdMembers: [],
          livingArrangement: null,

          address: {
            state_territory: null,
            country_code: "SG",
          },

          financialProfile: {
            monthly_personal_income: 500,
            monthly_household_income: 2000,
          },

          bwe: {
            hasChildren: false,
            livesWithFamilyOrCaregiver: true,
            dependsOnFamilyOrCaregiver: true,
            isInInstitution: false,
            familyOrCaregiverMonthlyIncome: 3000,
            familyOrCaregiverHouseholdSize: 3,
          },
        })
    );

    const assessment = await assessApplicantEligibility("BWE");

    expect(assessment.result.status).toBe(
        "potentially_ineligible"
    );

    expect(assessment.result.matchedRuleIds).toEqual([
      "BWE-003",
    ]);
  });
});
