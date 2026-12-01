import type {
  BweApplicationDraftData,
} from "../../src/types/applications";

export function createStandardBweApplicationDraft():
    BweApplicationDraftData {
  return {
    schemaVersion: 1,
    programCode: "BWE",

    programSpecificData: {
      hasChildren: false,

      livesWithFamilyOrCaregiver: false,
      dependsOnFamilyOrCaregiver: false,

      familyOrCaregiverMonthlyIncome: null,
      familyOrCaregiverHouseholdSize: null,

      isInInstitution: false,
      institutionType: null,
      careCentreReceivesRationGrant: null,
      careCentreProvidesFreeServices: null,

      incomeDeclarationDetails: null,

      specialConsiderationRequested: false,
      specialConsiderationReason: null,
    },
  };
}

export function createSpecialConsiderationBweApplicationDraft():
    BweApplicationDraftData {
  return {
    schemaVersion: 1,
    programCode: "BWE",

    programSpecificData: {
      hasChildren: false,

      livesWithFamilyOrCaregiver: true,
      dependsOnFamilyOrCaregiver: true,

      familyOrCaregiverMonthlyIncome: 2500,
      familyOrCaregiverHouseholdSize: 2,

      isInInstitution: false,
      institutionType: null,
      careCentreReceivesRationGrant: null,
      careCentreProvidesFreeServices: null,

      incomeDeclarationDetails:
          "Synthetic E2E applicant with no personal income " +
          "who depends on family support.",

      specialConsiderationRequested: true,
      specialConsiderationReason:
          "Synthetic E2E application for an elderly applicant " +
          "without children who depends on family support.",
    },
  };
}

export const BWE_SUBMISSION_SCENARIOS = {
  standard: {
    scenarioId: "BWE-E2E-01",
    expectedEligibilityStatus: "potentially_eligible",
    createDraft: createStandardBweApplicationDraft,
  },

  specialConsideration: {
    scenarioId: "BWE-E2E-02",
    expectedEligibilityStatus: "manual_verification",
    createDraft: createSpecialConsiderationBweApplicationDraft,
  },
} as const;
