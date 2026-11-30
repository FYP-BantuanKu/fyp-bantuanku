import type { JkmEligibilityApiResponse } from "../../src/adapters/jkmEligibilityAdapter";

export const bweApiResponse: JkmEligibilityApiResponse = {
  success: true,

  data: {
    programCode: "BWE",
    programName: "Bantuan Warga Emas",
    version: 2,
    updatedAt: "2026-10-01",

    criteria: {
      schemaVersion: 1,
      programCode: "BWE",
      source: "BantuanKu V1.0 program specification",
      scope: "preliminary_guidance_only",
      thresholdNotes: "Hardcore Poor PGK references: RM1,236 household or RM348 per capita (2026 BantuanKu reference).",

      rules: [
        {
          ruleCode: "BWE-001",
          name: "Standard Eligibility",
          result: "preliminary_match",
          assessmentNotes: "JKM investigation and means-tested assessment remain required.",

          conditions: {
            all: [
              {
                field: "applicant.citizenship",
                operator: "eq",
                value: "Malaysian",
              },
              {
                field: "applicant.residenceCountry",
                operator: "eq",
                value: "Malaysia",
              },
              {
                field: "applicant.ageByBirthYear",
                operator: "gte",
                value: 60,
              },
              {
                any: [
                  {
                    field: "household.monthlyIncome",
                    operator: "lte",
                    value: 1236,
                  },
                  {
                    field: "household.monthlyPerCapitaIncome",
                    operator: "lte",
                    value: 348,
                  },
                ],
              },
              {
                field: "applicant.residesInExcludedInstitution",
                operator: "eq",
                value: false,
              },
            ],
          },
        },

        {
          ruleCode: "BWE-002",
          name: "Elderly Without Children Special Consideration",
          result: "further_assessment_required",
          assessmentNotes: "Special consideration by JKM; PGK assessment must be verified.",

          conditions: {
            all: [
              {
                field: "applicant.citizenship",
                operator: "eq",
                value: "Malaysian",
              },
              {
                field: "applicant.residenceCountry",
                operator: "eq",
                value: "Malaysia",
              },
              {
                field: "applicant.ageByBirthYear",
                operator: "gte",
                value: 60,
              },
              {
                field: "applicant.hasChildren",
                operator: "eq",
                value: false,
              },
              {
                any: [
                  {
                    field: "applicant.livesWithFamilyOrCaregiver",
                    operator: "eq",
                    value: true,
                  },
                  {
                    field: "applicant.dependsOnFamilyOrCaregiver",
                    operator: "eq",
                    value: true,
                  },
                ],
              },
              {
                field:
                    "applicant.familyOrCaregiverIncomeExceedsApplicablePGK",
                operator: "eq",
                value: true,
              },
              {
                field: "applicant.residesInExcludedInstitution",
                operator: "eq",
                value: false,
              },
            ],
          },
        },

        {
          ruleCode: "BWE-003",
          name: "No Preliminary Match",
          result: "no_preliminary_match",

          conditions: {
            not: {
              any: [
                {
                  ruleMatched: "BWE-001",
                },
                {
                  ruleMatched: "BWE-002",
                },
              ],
            },
          },
        },
      ],
    },
  },
};
