import { jest } from "@jest/globals";

import {
  supabaseTestClient,
} from "../../helpers/supabaseTestClient";

import {
  BWE_SUBMISSION_SCENARIOS,
} from "../../fixtures/bweSubmissionFixtures";

import {
  getOrCreateJkmApplication,
  getApplicationById,
} from "../../../src/services/applications/applicationServices";

import {
  saveJkmApplicationData,
  getJkmApplicationData,
} from "../../../src/services/applications/jkm/jkmApplicationDataService";

import {
  getJkmApplicantReview,
  getJkmExternalSubmissionState,
  submitJkmApplication,
} from "../../../src/services/applications/jkm/jkmApplicationService";

import {
  persistApplicationEligibilityAssessment,
  getApplicationPreliminaryEligibility,
} from "../../../src/services/applications/applicationEligibilityService";

import {
  assessApplicantEligibility,
} from "../../../src/services/eligibility/eligibility";

jest.mock("../../../src/lib/supabase.ts", () => {
  const { supabaseTestClient } = require(
      "../../helpers/supabaseTestClient"
  );

  return {
    __esModule: true,
    supabase: supabaseTestClient,
  };
});

const scenarios = [
  {
    ...BWE_SUBMISSION_SCENARIOS.standard,

    email: process.env.E2E_BWE_APPLICANT_EMAIL!,
    password: process.env.E2E_BWE_APPLICANT_PASSWORD!,
    userId: process.env.E2E_BWE_APPLICANT_USER_ID!,

    expectedProfileId:
        "c685d33b-077f-44ae-88de-71c9f43e9731",

    expectedFullName:
        "Test Senior Low Income",

    expectedPersonalIncome: 300,
    expectedHouseholdIncome: 300,
    expectedHouseholdMembers: 0,
  },
  {
    ...BWE_SUBMISSION_SCENARIOS.specialConsideration,

    email: process.env.E2E_BWE_SPECIAL_APPLICANT_EMAIL!,
    password: process.env.E2E_BWE_SPECIAL_APPLICANT_PASSWORD!,
    userId: process.env.E2E_BWE_SPECIAL_APPLICANT_USER_ID!,

    expectedProfileId:
        "5704c472-e9b1-4c86-89fa-79b3d94a8f9c",

    expectedFullName:
        "Test BWE Special Consideration",

    expectedPersonalIncome: 0,
    expectedHouseholdIncome: 2500,
    expectedHouseholdMembers: 1,
  },
];

describe("BantuanKu - Deployed BWE Application E2E", () => {
  afterEach(async () => {
    await supabaseTestClient.auth.signOut({
      scope: "local",
    });
  });

  test.each(scenarios)(
      "$scenarioId - $expectedEligibilityStatus submission lifecycle",
      async (scenario) => {
        const {
          data: authData,
          error: authError,
        } = await supabaseTestClient.auth.signInWithPassword({
          email: scenario.email,
          password: scenario.password,
        });

        if (authError) {
          throw authError;
        }

        expect(authData.user?.id).toBe(scenario.userId);
        expect(authData.session).not.toBeNull();

        const {
          data: profile,
          error: profileError,
        } = await supabaseTestClient
            .from("profiles")
            .select(`
                    id,
                    user_id,
                    full_name,
                    citizenship,
                    household_members_complete
                `)
            .eq("user_id", scenario.userId)
            .single();

        if (profileError) {
          throw profileError;
        }

        expect(profile.id).toBe(scenario.expectedProfileId);
        expect(profile.full_name).toBe(scenario.expectedFullName);
        expect(profile.citizenship).toBe("malaysian");
        expect(profile.household_members_complete).toBe(true);

        const review = await getJkmApplicantReview(
            profile.id,
            "BWE"
        );

        expect(review.profileReady).toBe(true);
        expect(review.profileComplete).toBe(true);
        expect(review.addressComplete).toBe(true);
        expect(review.householdComplete).toBe(true);
        expect(review.householdMembersComplete).toBe(true);

        const {
          data: financialProfile,
          error: financialError,
        } = await supabaseTestClient
            .from("financial_profiles")
            .select(`
                    monthly_personal_income,
                    monthly_household_income
                `)
            .eq("profile_id", profile.id)
            .single();

        if (financialError) {
          throw financialError;
        }

        expect(
            financialProfile.monthly_personal_income
        ).toBe(scenario.expectedPersonalIncome);

        expect(
            financialProfile.monthly_household_income
        ).toBe(scenario.expectedHouseholdIncome);

        const {
          data: householdMembers,
          error: householdError,
        } = await supabaseTestClient
            .from("household_members")
            .select("id, relationship")
            .eq("profile_id", profile.id);

        if (householdError) {
          throw householdError;
        }

        expect(householdMembers).toHaveLength(
            scenario.expectedHouseholdMembers
        );

        expect(
            householdMembers.some(
                (member) => member.relationship === "child"
            )
        ).toBe(false);

        console.log(
            `[${scenario.scenarioId}] Applicant verified`
        );

        const application =
            await getOrCreateJkmApplication("BWE");

        expect(application.id).toBeTruthy();
        expect(application.profileId).toBe(profile.id);
        expect(application.programCode).toBe("bwe");

        expect([
          "draft",
          "in_progress",
          "ready_for_review",
        ]).toContain(application.status);

        const initialSubmissionState =
            await getJkmExternalSubmissionState(
                application.id
            );

        expect([
          null,
          "failed",
        ]).toContain(initialSubmissionState);

        console.log(
            `[${scenario.scenarioId}] Application ID:`,
            application.id
        );

        const draft = scenario.createDraft();

        await saveJkmApplicationData(
            application.id,
            draft
        );

        const savedDraft = await getJkmApplicationData(
            application.id
        );

        expect(savedDraft).toEqual(draft);

        console.log(
            `[${scenario.scenarioId}] Draft persisted`
        );

        const declarations = draft.programSpecificData;

        const assessment = await assessApplicantEligibility(
            "BWE",
            {
              answers: {
                bwe: {
                  assessmentSource: "application",

                  hasChildren:
                      declarations.hasChildren ?? null,

                  livesWithFamilyOrCaregiver:
                      declarations.livesWithFamilyOrCaregiver ?? null,

                  dependsOnFamilyOrCaregiver:
                      declarations.dependsOnFamilyOrCaregiver ?? null,

                  familyOrCaregiverMonthlyIncome:
                      declarations.familyOrCaregiverMonthlyIncome ?? null,

                  familyOrCaregiverHouseholdSize:
                      declarations.familyOrCaregiverHouseholdSize ?? null,

                  isInInstitution:
                      declarations.isInInstitution ?? null,

                  institutionType:
                      declarations.institutionType ?? null,

                  careCentreReceivesRationGrant:
                      declarations.careCentreReceivesRationGrant ?? null,

                  careCentreProvidesFreeServices:
                      declarations.careCentreProvidesFreeServices ?? null,
                },
              },
            }
        );

        expect(assessment.programCode).toBe("BWE");
        expect(assessment.criteriaVersion).toBe(2);
        expect(assessment.rules).toHaveLength(3);

        expect(assessment.result.status).toBe(
            scenario.expectedEligibilityStatus
        );

        const snapshot =
            await persistApplicationEligibilityAssessment(
                application.id,
                assessment
            );

        expect(snapshot.status).toBe(
            scenario.expectedEligibilityStatus
        );

        expect(
            await getApplicationPreliminaryEligibility(
                application.id
            )
        ).toEqual(snapshot);

        expect(
            await getJkmApplicationData(application.id)
        ).toEqual(draft);

        console.log(
            `[${scenario.scenarioId}] Eligibility:`,
            snapshot.status
        );

        const confirmation = await submitJkmApplication(
            application.id,
            "BWE"
        );

        expect(confirmation.applicationId).toBe(
            application.id
        );

        expect(confirmation.provider).toBe("jkm");
        expect(confirmation.submissionState).toBe("submitted");
        expect(confirmation.providerStatus).toBe("submitted");
        expect(confirmation.alreadySubmitted).toBe(false);
        expect(confirmation.providerApplicationId).toBeTruthy();

        expect(confirmation.referenceNo).toMatch(
            /^JKM-BWE-\d{4}-[A-F0-9]{12}$/
        );

        expect(
            Number.isFinite(
                Date.parse(confirmation.submittedAt)
            )
        ).toBe(true);

        console.log(
            `[${scenario.scenarioId}] JKM reference:`,
            confirmation.referenceNo
        );

        console.log(
            `[${scenario.scenarioId}] Provider application ID:`,
            confirmation.providerApplicationId
        );

        const submittedApplication =
            await getApplicationById(
                application.id,
                "BWE"
            );

        expect(submittedApplication.status).toBe(
            "simulated_submitted"
        );

        expect(
            submittedApplication.externalSubmission
        ).toMatchObject({
          provider: "jkm",
          submissionState: "submitted",
          providerApplicationId:
          confirmation.providerApplicationId,
          referenceNo:
          confirmation.referenceNo,
          providerStatus: "submitted",
        });

        expect(
            await getJkmExternalSubmissionState(
                application.id
            )
        ).toBe("submitted");

        expect(
            await getJkmApplicationData(application.id)
        ).toEqual(draft);

        expect(
            await getApplicationPreliminaryEligibility(
                application.id
            )
        ).toEqual(snapshot);

        const duplicateConfirmation =
            await submitJkmApplication(
                application.id,
                "BWE"
            );

        expect(
            duplicateConfirmation.alreadySubmitted
        ).toBe(true);

        expect(
            duplicateConfirmation.applicationId
        ).toBe(confirmation.applicationId);

        expect(
            duplicateConfirmation.providerApplicationId
        ).toBe(confirmation.providerApplicationId);

        expect(
            duplicateConfirmation.referenceNo
        ).toBe(confirmation.referenceNo);

        expect(
            duplicateConfirmation.submittedAt
        ).toBe(confirmation.submittedAt);

        const {
          data: externalSubmissions,
          error: submissionError,
        } = await supabaseTestClient
            .from("external_application_submissions")
            .select(`
                    provider_application_id,
                    reference_no,
                    submission_state,
                    provider_status
                `)
            .eq("application_id", application.id)
            .eq("provider", "jkm");

        if (submissionError) {
          throw submissionError;
        }

        expect(externalSubmissions).toHaveLength(1);

        expect(externalSubmissions[0]).toMatchObject({
          provider_application_id:
          confirmation.providerApplicationId,
          reference_no:
          confirmation.referenceNo,
          submission_state: "submitted",
          provider_status: "submitted",
        });

        console.log(
            `[${scenario.scenarioId}] Duplicate protection verified`
        );

        await expect(
            saveJkmApplicationData(
                application.id,
                draft
            )
        ).rejects.toThrow();

        await expect(
            persistApplicationEligibilityAssessment(
                application.id,
                assessment
            )
        ).rejects.toThrow();

        console.log(
            `[${scenario.scenarioId}] Submitted application locked`
        );
      },
      120000
  );
});
