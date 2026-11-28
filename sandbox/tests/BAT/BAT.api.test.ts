import {
  beforeAll,
  describe,
  expect,
  test,
} from "@jest/globals";

import { getJkmEligibilityCriteria } from "../../../src/services/api";

import {
  adaptJkmEligibilityResponse,
} from "../../../src/adapters/jkmEligibilityAdapter.ts";

import { evaluateProgramEligibility } from "../../../src/utils/eligibility/eligibilityEngine.ts";

import type {
  EligibilityFacts,
  EligibilityStatus,
} from "../../../src/types/eligibility.ts";

import type { EligibilityThresholds } from "../../../src/utils/eligibility/eligibilityThresholds.ts";

import { batApiResponse } from "../../fixtures/batApiResponse.ts";

type RuleMatchState = boolean | null;

type ApiResponse = Awaited<
    ReturnType<typeof getJkmEligibilityCriteria>
>;

type AdaptedRules = ReturnType<
    typeof adaptJkmEligibilityResponse
>;

interface BatApiTestCase {
  id: string;
  name: string;
  overrides: Partial<EligibilityFacts>;
  thresholds?: EligibilityThresholds;
  expectedStatus: EligibilityStatus;
  expectedRuleStates: Record<string, RuleMatchState>;
}

function createEligibleFacts(
    overrides: Partial<EligibilityFacts> = {}
): EligibilityFacts {
  return {
    age: null,
    ageByBirthYear: null,
    citizenship: "Malaysian",
    residenceCountry: "Malaysia",
    state: null,
    maritalStatus: null,

    monthlyPersonalIncome: null,
    monthlyHouseholdIncome: 2000,
    householdSize: 2,
    perCapitaHouseholdIncome: 700,

    numberOfDependents: null,
    numberOfEligibleChildren: null,
    hasChildren: null,
    hasEligibleChildren: null,
    isFullTimeStudent: null,
    isFullTimeIptaIptsStudent: null,

    receivesJkmMonthlyAssistance: null,
    isJkmTargetGroup: true,

    isOku: null,
    okuRegistered: null,
    hasChronicIllness: null,
    isBedridden: null,
    requiresContinuousTreatment: null,
    continuousTreatmentMonths: null,

    residesInJkmInstitution: null,
    residesInExcludedCareCentre: null,
    residesInExcludedInstitution: null,
    livesWithFamilyOrCaregiver: null,
    dependsOnFamilyOrCaregiver: null,
    familyOrCaregiverIncomeExceedsPgk: null,

    applicantIsPatient: null,
    applicantIsCaregiver: null,
    patientCitizenship: null,
    patientResidenceCountry: null,
    patientIsOku: null,
    patientHasChronicIllness: null,
    patientIsBedridden: null,
    patientRequiresContinuousTreatment: null,
    patientContinuousTreatmentMonths: null,
    hasCaregiver: null,
    caregiverCitizenship: null,
    caregiverProvidesIntensiveCare: null,

    hasMedicalOrJkmRecommendation: true,
    requestedAssistiveEquipment: true,
    estimatedEquipmentCost: 5000,
    hasHospitalReferral: null,

    socioeconomicAssessmentRequired: null,
    medicalAssessmentRequired: null,

    baAdditionalCircumstancesRequireReview: null,
    batRecommendationOrEquipmentRequiresReview: false,
    batSpecialConsiderationRequested: false,
    bptMedicalOrCaregiverReviewRequired: null,

    ...overrides,
  };
}

// Test-only PGK values, not official JKM thresholds.
const testThresholds: EligibilityThresholds = {
  BAT_POOR_HOUSEHOLD_PGK: 2500,
  BAT_POOR_PER_CAPITA_PGK: 600,
};

const expectedRuleCodes = [
  "BAT-001",
  "BAT-002",
  "BAT-003",
  "BAT-004",
  "BAT-005",
  "BAT-006",
];

const testCases: BatApiTestCase[] = [
  {
    id: "BAT-API-008",
    name: "Standard Eligible Applicant",

    overrides: {
      estimatedEquipmentCost: 5000,
    },

    expectedStatus: "potentially_eligible",

    expectedRuleStates: {
      "BAT-001": true,
      "BAT-002": false,
      "BAT-003": false,
      "BAT-004": false,
      "BAT-005": false,
      "BAT-006": false,
    },
  },

  {
    id: "BAT-API-009",
    name: "Equipment Cost Equals RM10,000",

    overrides: {
      estimatedEquipmentCost: 10000,
    },

    expectedStatus: "potentially_eligible",

    expectedRuleStates: {
      "BAT-001": true,
      "BAT-002": false,
      "BAT-003": false,
      "BAT-004": false,
      "BAT-005": false,
      "BAT-006": false,
    },
  },

  {
    id: "BAT-API-010",
    name: "Equipment Cost Equals RM15,000",

    overrides: {
      estimatedEquipmentCost: 15000,
    },

    expectedStatus: "manual_verification",

    expectedRuleStates: {
      "BAT-001": true,
      "BAT-002": false,
      "BAT-003": true,
      "BAT-004": false,
      "BAT-005": false,
      "BAT-006": false,
    },
  },

  {
    id: "BAT-API-011",
    name: "Equipment Cost Equals RM20,000",

    overrides: {
      estimatedEquipmentCost: 20000,
    },

    expectedStatus: "manual_verification",

    expectedRuleStates: {
      "BAT-001": true,
      "BAT-002": false,
      "BAT-003": true,
      "BAT-004": false,
      "BAT-005": false,
      "BAT-006": false,
    },
  },

  {
    id: "BAT-API-012",
    name: "Equipment Cost Equals RM20,000.01",

    overrides: {
      estimatedEquipmentCost: 20000.01,
    },

    expectedStatus: "manual_verification",

    expectedRuleStates: {
      "BAT-001": true,
      "BAT-002": false,
      "BAT-003": false,
      "BAT-004": false,
      "BAT-005": false,
      "BAT-006": true,
    },
  },

  {
    id: "BAT-API-013",
    name: "Equipment Cost Equals RM25,000",

    overrides: {
      estimatedEquipmentCost: 25000,
    },

    expectedStatus: "manual_verification",

    expectedRuleStates: {
      "BAT-001": true,
      "BAT-002": false,
      "BAT-003": false,
      "BAT-004": false,
      "BAT-005": false,
      "BAT-006": true,
    },
  },

  {
    id: "BAT-API-014",
    name: "High Equipment Cost Without Preliminary Eligibility",

    overrides: {
      estimatedEquipmentCost: 25000,
      isJkmTargetGroup: false,
    },

    expectedStatus: "potentially_ineligible",

    expectedRuleStates: {
      "BAT-001": false,
      "BAT-002": false,
      "BAT-003": false,
      "BAT-004": false,
      "BAT-005": true,
      "BAT-006": false,
    },
  },

  {
    id: "BAT-API-015",
    name: "High Equipment Cost With Unresolved PGK Thresholds",

    overrides: {
      estimatedEquipmentCost: 25000,
    },

    thresholds: {},

    expectedStatus: "insufficient_information",

    expectedRuleStates: {
      "BAT-001": null,
      "BAT-002": false,
      "BAT-003": false,
      "BAT-004": false,
      "BAT-005": null,
      "BAT-006": null,
    },
  },

  {
    id: "BAT-API-016",
    name: "Unknown Equipment Cost",

    overrides: {
      estimatedEquipmentCost: null,
    },

    expectedStatus: "potentially_eligible",

    expectedRuleStates: {
      "BAT-001": true,
      "BAT-002": false,
      "BAT-003": null,
      "BAT-004": false,
      "BAT-005": false,
      "BAT-006": null,
    },
  },

  {
    id: "BAT-API-017",
    name: "Multiple Manual Verification Rules",

    overrides: {
      estimatedEquipmentCost: 25000,
      batRecommendationOrEquipmentRequiresReview: true,
    },

    expectedStatus: "manual_verification",

    expectedRuleStates: {
      "BAT-001": true,
      "BAT-002": true,
      "BAT-003": false,
      "BAT-004": false,
      "BAT-005": false,
      "BAT-006": true,
    },
  },
];

describe("BantuanKu - BAT Live API Integration Testing", () => {
  let apiResponse: ApiResponse;
  let batRules: AdaptedRules;

  beforeAll(async () => {
    apiResponse = await getJkmEligibilityCriteria("BAT");

    batRules = adaptJkmEligibilityResponse(
        apiResponse,
        "BAT"
    );
  });

  test("BAT-API-001 - Successfully Retrieve Deployed BAT Criteria", () => {
    expect(apiResponse).toBeDefined();
    expect(apiResponse.success).toBe(true);
    expect(apiResponse.data).toBeDefined();
    expect(apiResponse.data.criteria).toBeDefined();

    expect(
        Array.isArray(apiResponse.data.criteria.rules)
    ).toBe(true);

    expect(
        apiResponse.data.criteria.rules.length
    ).toBeGreaterThan(0);
  });

  test("BAT-API-002 - Correct Program Code and Name", () => {
    expect(apiResponse.data.programCode).toBe("BAT");

    expect(apiResponse.data.programName).toBe(
        batApiResponse.data.programName
    );

    expect(
        apiResponse.data.criteria.programCode
    ).toBe("BAT");
  });

  test("BAT-API-003 - Eligibility Version 2 and Schema Version 1", () => {
    expect(apiResponse.data.version).toBe(2);

    expect(
        apiResponse.data.criteria.schemaVersion
    ).toBe(1);
  });

  test("BAT-API-004 - All Six Expected Rules Exist", () => {
    const ruleCodes = apiResponse.data.criteria.rules.map(
        (rule) => rule.ruleCode
    );

    expect(ruleCodes).toEqual(expectedRuleCodes);
    expect(ruleCodes).toHaveLength(6);

    expect(
        new Set(ruleCodes).size
    ).toBe(6);
  });

  test("BAT-API-005 - BAT-006 Definition Matches Specification", () => {
    const bat006 = apiResponse.data.criteria.rules.find(
        (rule) => rule.ruleCode === "BAT-006"
    );

    expect(bat006).toBeDefined();

    expect(bat006).toMatchObject({
      ruleCode: "BAT-006",
      name: "Equipment Cost Exceeds Assistance Limit",

      conditions: {
        all: [
          {
            ruleMatched: "BAT-001",
          },
          {
            field: "application.equipmentCost",
            operator: "gt",
            value: 20000,
          },
        ],
      },

      result: "further_assessment_required",
    });

    expect(bat006?.assessmentNotes).toBe(
        "The estimated equipment cost exceeds the documented maximum BAT assistance amount. JKM assessment is required to determine the applicable assistance amount and available options."
    );
  });

  test("BAT-API-006 - Live Criteria Match Local Version 2 Fixture", () => {
    expect(apiResponse.data.version).toBe(
        batApiResponse.data.version
    );

    expect(apiResponse.data.criteria).toEqual(
        batApiResponse.data.criteria
    );
  });

  test("BAT-API-007 - Successfully Adapt Live API Rules", () => {
    expect(batRules).toHaveLength(6);

    expect(batRules).toEqual(
        adaptJkmEligibilityResponse(
            batApiResponse,
            "BAT"
        )
    );
  });

  test.each(testCases)(
      "$id - $name",
      ({
         overrides,
         thresholds,
         expectedStatus,
         expectedRuleStates,
       }) => {
        const result = evaluateProgramEligibility(
            "BAT",
            batRules,
            createEligibleFacts(overrides),
            thresholds ?? testThresholds
        );

        expect(result.status).toBe(expectedStatus);

        for (const [ruleId, expectedState] of Object.entries(
            expectedRuleStates
        )) {
          const ruleResult = result.ruleResults.find(
              (rule) => rule.ruleId === ruleId
          );

          expect(ruleResult).toBeDefined();
          expect(ruleResult?.matched).toBe(expectedState);
        }

        const expectedMatchedRuleIds = Object.entries(
            expectedRuleStates
        )
            .filter(([, matched]) => matched === true)
            .map(([ruleId]) => ruleId);

        expect(result.matchedRuleIds).toEqual(
            expectedMatchedRuleIds
        );

        expect(Object.keys(expectedRuleStates)).toHaveLength(6);
        expect(result.ruleResults).toHaveLength(6);

        if (expectedStatus === "manual_verification") {
          expect(
              result.manualVerification.length
          ).toBeGreaterThan(0);
        } else {
          expect(result.manualVerification).toHaveLength(0);
        }
      }
  );
});
