import {
  beforeAll,
  describe,
  expect,
  test,
} from "@jest/globals";
import { getJkmEligibilityCriteria } from "../../../src/services/api";
import { adaptJkmEligibilityResponse } from "../../../src/adapters/jkmEligibilityAdapter.ts";
import { evaluateProgramEligibility } from "../../../src/utils/eligibility/eligibilityEngine.ts";
import type {
  EligibilityFacts,
  EligibilityStatus,
} from "../../../src/types/eligibility.ts";
import type { EligibilityThresholds } from "../../../src/utils/eligibility/eligibilityThresholds.ts";
import { bptApiResponse } from "../../fixtures/bptApiResponse.ts";

type RuleMatchState = boolean | null;

interface BptApiTestCase {
  id: string;
  name: string;
  overrides: Partial<EligibilityFacts>;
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
    monthlyHouseholdIncome: 3000,
    householdSize: null,
    perCapitaHouseholdIncome: null,

    numberOfDependents: null,
    numberOfEligibleChildren: null,
    hasChildren: null,
    hasEligibleChildren: null,
    isFullTimeStudent: null,
    isFullTimeIptaIptsStudent: null,

    receivesJkmMonthlyAssistance: null,
    isJkmTargetGroup: null,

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

    applicantIsPatient: false,
    applicantIsCaregiver: true,
    patientCitizenship: "Malaysian",
    patientResidenceCountry: "Malaysia",
    patientIsOku: true,
    patientHasChronicIllness: false,
    patientIsBedridden: true,
    patientRequiresContinuousTreatment: false,
    patientContinuousTreatmentMonths: null,
    hasCaregiver: true,
    caregiverCitizenship: "Malaysian",
    caregiverProvidesIntensiveCare: true,

    hasMedicalOrJkmRecommendation: null,
    requestedAssistiveEquipment: null,
    estimatedEquipmentCost: null,
    hasHospitalReferral: null,

    socioeconomicAssessmentRequired: null,
    medicalAssessmentRequired: null,

    baAdditionalCircumstancesRequireReview: null,
    batRecommendationOrEquipmentRequiresReview: null,
    batSpecialConsiderationRequested: null,
    bptMedicalOrCaregiverReviewRequired: false,

    ...overrides,
  };
}

const thresholds: EligibilityThresholds = {};

const expectedRuleIds = [
  "BPT-001",
  "BPT-002",
  "BPT-003",
  "BPT-004",
  "BPT-005",
];

const testCases: BptApiTestCase[] = [
  {
    id: "BPT-API-008",
    name: "Eligible Caregiver Pathway",

    overrides: {},

    expectedStatus: "potentially_eligible",

    expectedRuleStates: {
      "BPT-001": true,
      "BPT-002": false,
      "BPT-003": false,
      "BPT-004": false,
      "BPT-005": false,
    },
  },

  {
    id: "BPT-API-009",
    name: "Eligible Non-Bedridden Chronic Patient",

    overrides: {
      applicantIsPatient: true,
      applicantIsCaregiver: false,
      patientIsOku: false,
      patientIsBedridden: false,
      patientHasChronicIllness: true,
      patientRequiresContinuousTreatment: true,
      patientContinuousTreatmentMonths: 3,
    },

    expectedStatus: "potentially_eligible",

    expectedRuleStates: {
      "BPT-001": false,
      "BPT-002": true,
      "BPT-003": false,
      "BPT-004": false,
      "BPT-005": false,
    },
  },

  {
    id: "BPT-API-010",
    name: "Continuous Treatment Below Three Months",

    overrides: {
      applicantIsPatient: true,
      applicantIsCaregiver: false,
      patientIsOku: false,
      patientIsBedridden: false,
      patientHasChronicIllness: true,
      patientRequiresContinuousTreatment: true,
      patientContinuousTreatmentMonths: 2,
    },

    expectedStatus: "potentially_ineligible",

    expectedRuleStates: {
      "BPT-001": false,
      "BPT-002": false,
      "BPT-003": false,
      "BPT-004": false,
      "BPT-005": true,
    },
  },

  {
    id: "BPT-API-011",
    name: "Bedridden Patient Without Caregiver",

    overrides: {
      applicantIsPatient: true,
      applicantIsCaregiver: false,
      hasCaregiver: false,
      caregiverCitizenship: null,
      caregiverProvidesIntensiveCare: null,
    },

    expectedStatus: "potentially_eligible",

    expectedRuleStates: {
      "BPT-001": false,
      "BPT-002": false,
      "BPT-003": true,
      "BPT-004": false,
      "BPT-005": false,
    },
  },

  {
    id: "BPT-API-012",
    name: "Bedridden Patient With Non-Malaysian Caregiver",

    overrides: {
      applicantIsPatient: true,
      applicantIsCaregiver: false,
      hasCaregiver: true,
      caregiverCitizenship: "Non-Malaysian",
    },

    expectedStatus: "potentially_eligible",

    expectedRuleStates: {
      "BPT-001": false,
      "BPT-002": false,
      "BPT-003": true,
      "BPT-004": false,
      "BPT-005": false,
    },
  },

  {
    id: "BPT-API-013",
    name: "Bedridden Patient With Malaysian Caregiver",

    overrides: {
      applicantIsPatient: true,
      applicantIsCaregiver: false,
      hasCaregiver: true,
      caregiverCitizenship: "Malaysian",
    },

    expectedStatus: "potentially_ineligible",

    expectedRuleStates: {
      "BPT-001": false,
      "BPT-002": false,
      "BPT-003": false,
      "BPT-004": false,
      "BPT-005": true,
    },
  },

  {
    id: "BPT-API-014",
    name: "Unknown Caregiver Citizenship",

    overrides: {
      applicantIsPatient: true,
      applicantIsCaregiver: false,
      hasCaregiver: true,
      caregiverCitizenship: null,
    },

    expectedStatus: "insufficient_information",

    expectedRuleStates: {
      "BPT-001": false,
      "BPT-002": false,
      "BPT-003": null,
      "BPT-004": false,
      "BPT-005": null,
    },
  },

  {
    id: "BPT-API-015",
    name: "Unknown Caregiver Presence With Known Citizenship",

    overrides: {
      applicantIsPatient: true,
      applicantIsCaregiver: false,
      hasCaregiver: null,
      caregiverCitizenship: "Non-Malaysian",
    },

    expectedStatus: "insufficient_information",

    expectedRuleStates: {
      "BPT-001": false,
      "BPT-002": false,
      "BPT-003": null,
      "BPT-004": false,
      "BPT-005": null,
    },
  },

  {
    id: "BPT-API-016",
    name: "Non-Patient Applicant Cannot Match Self-Application",

    overrides: {
      applicantIsPatient: false,
      applicantIsCaregiver: false,
      hasCaregiver: false,
      caregiverCitizenship: null,
      caregiverProvidesIntensiveCare: null,
    },

    expectedStatus: "potentially_ineligible",

    expectedRuleStates: {
      "BPT-001": false,
      "BPT-002": false,
      "BPT-003": false,
      "BPT-004": false,
      "BPT-005": true,
    },
  },

  {
    id: "BPT-API-017",
    name: "Unknown Patient Applicant Role",

    overrides: {
      applicantIsPatient: null,
      applicantIsCaregiver: false,
      hasCaregiver: false,
      caregiverCitizenship: null,
      caregiverProvidesIntensiveCare: null,
    },

    expectedStatus: "insufficient_information",

    expectedRuleStates: {
      "BPT-001": false,
      "BPT-002": false,
      "BPT-003": null,
      "BPT-004": false,
      "BPT-005": null,
    },
  },

  {
    id: "BPT-API-018",
    name: "Bedridden Patient Household Income RM5,000",

    overrides: {
      applicantIsPatient: true,
      applicantIsCaregiver: false,
      hasCaregiver: false,
      caregiverCitizenship: null,
      caregiverProvidesIntensiveCare: null,
      monthlyHouseholdIncome: 5000,
    },

    expectedStatus: "potentially_eligible",

    expectedRuleStates: {
      "BPT-001": false,
      "BPT-002": false,
      "BPT-003": true,
      "BPT-004": false,
      "BPT-005": false,
    },
  },

  {
    id: "BPT-API-019",
    name: "Bedridden Patient Household Income RM5,000.01",

    overrides: {
      applicantIsPatient: true,
      applicantIsCaregiver: false,
      hasCaregiver: false,
      caregiverCitizenship: null,
      caregiverProvidesIntensiveCare: null,
      monthlyHouseholdIncome: 5000.01,
    },

    expectedStatus: "potentially_ineligible",

    expectedRuleStates: {
      "BPT-001": false,
      "BPT-002": false,
      "BPT-003": false,
      "BPT-004": false,
      "BPT-005": true,
    },
  },

  {
    id: "BPT-API-020",
    name: "Further Medical or Caregiver Assessment Required",

    overrides: {
      applicantIsPatient: true,
      applicantIsCaregiver: false,
      hasCaregiver: true,
      caregiverCitizenship: "Non-Malaysian",
      bptMedicalOrCaregiverReviewRequired: true,
    },

    expectedStatus: "manual_verification",

    expectedRuleStates: {
      "BPT-001": false,
      "BPT-002": false,
      "BPT-003": true,
      "BPT-004": true,
      "BPT-005": false,
    },
  },

  {
    id: "BPT-API-021",
    name: "Patient Resides Outside Malaysia",

    overrides: {
      applicantIsPatient: true,
      applicantIsCaregiver: false,
      residenceCountry: "Other",
      patientResidenceCountry: "Other",
      hasCaregiver: false,
      caregiverCitizenship: null,
      caregiverProvidesIntensiveCare: null,
    },

    expectedStatus: "potentially_ineligible",

    expectedRuleStates: {
      "BPT-001": false,
      "BPT-002": false,
      "BPT-003": false,
      "BPT-004": false,
      "BPT-005": true,
    },
  },

  {
    id: "BPT-API-022",
    name: "Unknown Continuous Treatment Duration",

    overrides: {
      applicantIsPatient: true,
      applicantIsCaregiver: false,
      patientIsOku: false,
      patientIsBedridden: false,
      patientHasChronicIllness: true,
      patientRequiresContinuousTreatment: true,
      patientContinuousTreatmentMonths: null,
    },

    expectedStatus: "insufficient_information",

    expectedRuleStates: {
      "BPT-001": false,
      "BPT-002": null,
      "BPT-003": false,
      "BPT-004": false,
      "BPT-005": null,
    },
  },
];

describe("BantuanKu - BPT Live API Integration Testing", () => {
  let liveResponse: Awaited<
      ReturnType<typeof getJkmEligibilityCriteria>
  >;

  let liveRules: ReturnType<
      typeof adaptJkmEligibilityResponse
  >;

  beforeAll(async () => {
    liveResponse = await getJkmEligibilityCriteria("BPT");

    liveRules = adaptJkmEligibilityResponse(
        liveResponse,
        "BPT"
    );
  });

  test("BPT-API-001 - Successful API Response", () => {
    expect(liveResponse).toBeDefined();
    expect(liveResponse.success).toBe(true);
    expect(liveResponse.data).toBeDefined();
    expect(liveResponse.data.criteria).toBeDefined();

    expect(
        Array.isArray(liveResponse.data.criteria.rules)
    ).toBe(true);

    expect(
        liveResponse.data.criteria.rules.length
    ).toBeGreaterThan(0);
  });

  test("BPT-API-002 - Correct Programme Identity", () => {
    expect(liveResponse.data.programCode).toBe("BPT");

    expect(liveResponse.data.programName).toBe(
        bptApiResponse.data.programName
    );

    expect(
        liveResponse.data.criteria.programCode
    ).toBe("BPT");
  });

  test("BPT-API-003 - Correct Eligibility and Schema Versions", () => {
    expect(liveResponse.data.version).toBe(2);

    expect(
        liveResponse.data.criteria.schemaVersion
    ).toBe(1);

    expect(liveResponse.data.updatedAt).toEqual(
        expect.any(String)
    );

    expect(
        liveResponse.data.updatedAt?.trim().length ?? 0
    ).toBeGreaterThan(0);
  });

  test("BPT-API-004 - Five Unique Eligibility Rules", () => {
    const ruleIds =
        liveResponse.data.criteria.rules.map(
            (rule) => rule.ruleCode
        );

    expect(ruleIds).toHaveLength(5);
    expect(new Set(ruleIds).size).toBe(5);
    expect(ruleIds).toEqual(expectedRuleIds);
  });

  test("BPT-API-005 - Correct BPT-003 V2 Rule Definition", () => {
    const liveRule =
        liveResponse.data.criteria.rules.find(
            (rule) => rule.ruleCode === "BPT-003"
        );

    expect(liveRule).toBeDefined();

    expect(liveRule).toEqual({
      ruleCode: "BPT-003",
      name: "Bedridden Patient Without Eligible Malaysian Caregiver",

      conditions: {
        all: [
          {
            field: "applicant.isPatient",
            operator: "eq",
            value: true,
          },
          {
            field: "patient.citizenship",
            operator: "eq",
            value: "Malaysian",
          },
          {
            field: "patient.residenceCountry",
            operator: "eq",
            value: "Malaysia",
          },
          {
            field: "patient.isBedridden",
            operator: "eq",
            value: true,
          },
          {
            any: [
              {
                field: "patient.isOKU",
                operator: "eq",
                value: true,
              },
              {
                field: "patient.hasChronicIllness",
                operator: "eq",
                value: true,
              },
            ],
          },
          {
            any: [
              {
                field: "patient.hasCaregiver",
                operator: "eq",
                value: false,
              },
              {
                all: [
                  {
                    field: "patient.hasCaregiver",
                    operator: "eq",
                    value: true,
                  },
                  {
                    field: "caregiver.citizenship",
                    operator: "neq",
                    value: "Malaysian",
                  },
                ],
              },
            ],
          },
          {
            field: "household.monthlyIncome",
            operator: "lte",
            value: 5000,
          },
        ],
      },

      result: "preliminary_match",

      assessmentNotes:
          "Potential match in patient's own name; caregiver arrangement requires JKM assessment.",
    });
  });

  test("BPT-API-006 - Remote Criteria Match Local Fixture", () => {
    expect(
        liveResponse.data.criteria
    ).toEqual(
        bptApiResponse.data.criteria
    );
  });

  test("BPT-API-007 - Adapted Remote Rules Match Local Rules", () => {
    const localRules = adaptJkmEligibilityResponse(
        structuredClone(bptApiResponse),
        "BPT"
    );

    expect(liveRules).toHaveLength(5);
    expect(localRules).toHaveLength(5);

    expect(
        liveRules.map((rule) => rule.id)
    ).toEqual(expectedRuleIds);

    expect(liveRules).toEqual(localRules);
  });

  test.each(testCases)(
      "$id - $name",
      ({
         overrides,
         expectedStatus,
         expectedRuleStates,
       }) => {
        const facts = createEligibleFacts(overrides);

        const result = evaluateProgramEligibility(
            "BPT",
            liveRules,
            facts,
            thresholds
        );

        expect(result.status).toBe(expectedStatus);

        for (const [ruleId, expectedState] of Object.entries(
            expectedRuleStates
        )) {
          const ruleResult = result.ruleResults.find(
              (rule) => rule.ruleId === ruleId
          );

          expect(ruleResult).toBeDefined();

          expect(ruleResult?.matched).toBe(
              expectedState
          );
        }

        const expectedMatchedRuleIds = Object.entries(
            expectedRuleStates
        )
            .filter(([, matched]) => matched === true)
            .map(([ruleId]) => ruleId);

        expect(result.matchedRuleIds).toEqual(
            expectedMatchedRuleIds
        );

        expect(
            Object.keys(expectedRuleStates)
        ).toHaveLength(5);

        expect(result.ruleResults).toHaveLength(5);

        if (expectedStatus === "manual_verification") {
          expect(
              result.manualVerification.length
          ).toBeGreaterThan(0);
        } else {
          expect(
              result.manualVerification
          ).toHaveLength(0);
        }
      }
  );
});
