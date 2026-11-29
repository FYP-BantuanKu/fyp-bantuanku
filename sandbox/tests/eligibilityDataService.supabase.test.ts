import { supabaseTestClient } from "../helpers/supabaseTestClient";
import { buildEligibilityFacts } from "../../src/utils/eligibility/eligibilityFacts";
import { getApplicantEligibilityData } from "../../src/services/eligibility/eligibilityDataService";

jest.mock("../../src/lib/supabase", () => {
  const { supabaseTestClient } = jest.requireActual(
      "../helpers/supabaseTestClient"
  );

  return {
    supabase: supabaseTestClient,
  };
});
const TEST_EMAIL = process.env.TEST_APPLICANT_EMAIL;
const TEST_PASSWORD = process.env.TEST_APPLICANT_PASSWORD;

function expectedCitizenship(
    value: string | null
): string | null {
  if (!value) {
    return null;
  }

  switch (value.trim().toLowerCase()) {
    case "malaysian":
      return "Malaysian";

    case "non_malaysian":
    case "non-malaysian":
      return "Non-Malaysian";

    default:
      return null;
  }
}

function expectedCountry(
    value: string | null
): string | null {
  if (!value) {
    return null;
  }

  switch (value.trim().toUpperCase()) {
    case "MY":
    case "MALAYSIA":
      return "Malaysia";

    default:
      return null;
  }
}

function expectedNumber(
    value: string | number | null | undefined
): number | null {
  if (
      value === null ||
      value === undefined ||
      (typeof value === "string" && value.trim() === "")
  ) {
    return null;
  }

  const number = Number(value);

  return Number.isFinite(number)
      ? number
      : null;
}

async function getTestUser() {
  const {
    data: { user },
    error,
  } = await supabaseTestClient.auth.getUser();

  if (error) {
    throw error;
  }

  if (!user) {
    throw new Error("No authenticated test user.");
  }

  return user;
}

async function getTestProfileId(): Promise<string> {
  const user = await getTestUser();

  const { data: profile, error } =
      await supabaseTestClient
          .from("profiles")
          .select("id, user_id")
          .eq("user_id", user.id)
          .single();

  if (error) {
    throw error;
  }

  if (!profile) {
    throw new Error("Test applicant profile not found.");
  }

  if (profile.user_id !== user.id) {
    throw new Error(
        "Profile does not belong to authenticated test user."
    );
  }

  return profile.id;
}

describe("BantuanKu - Real Supabase Eligibility Data", () => {
  beforeAll(async () => {
    if (!TEST_EMAIL || !TEST_PASSWORD) {
      throw new Error(
          "Missing TEST_APPLICANT_EMAIL or TEST_APPLICANT_PASSWORD."
      );
    }

    const { data, error } =
        await supabaseTestClient.auth.signInWithPassword({
          email: TEST_EMAIL.trim(),
          password: TEST_PASSWORD,
        });

    if (error) {
      throw new Error(
          `Supabase test authentication failed: ${error.message}`
      );
    }

    if (!data.user || !data.session) {
      throw new Error(
          "Authentication returned no user or session."
      );
    }
  });

  afterAll(async () => {
    await supabaseTestClient.auth.signOut();
  });

  test("SUP-000 - Production Supabase module uses test client", () => {
    const { supabase } = require("../../src/lib/supabase");

    expect(supabase).toBeDefined();
    expect(supabase.auth).toBeDefined();
    expect(supabase.from).toBeDefined();

    expect(supabase).toBe(supabaseTestClient);
  });

  test(
      "SUP-001 - Authenticated test applicant exists",
      async () => {
        const {
          data: { user },
          error,
        } = await supabaseTestClient.auth.getUser();

        expect(error).toBeNull();

        expect(user).not.toBeNull();

        expect(user?.email).toBe(TEST_EMAIL!.trim());
      }
  );

  test(
      "SUP-002 - Authenticated user has a linked profile",
      async () => {
        const user = await getTestUser();

        const { data: profile, error } =
            await supabaseTestClient
                .from("profiles")
                .select("id, user_id")
                .eq("user_id", user.id)
                .single();

        expect(error).toBeNull();

        expect(profile).not.toBeNull();

        expect(profile?.id).toBeTruthy();

        expect(profile?.user_id).toBe(user.id);
      }
  );

  test(
      "SUP-003 - Production service retrieves actual profile information",
      async () => {
        const profileId = await getTestProfileId();

        const { data: profile, error } =
            await supabaseTestClient
                .from("profiles")
                .select(`
            date_of_birth,
            citizenship,
            marital_status,
            is_student,
            study_mode
          `)
                .eq("id", profileId)
                .single();

        expect(error).toBeNull();

        expect(profile).not.toBeNull();

        const applicant =
            await getApplicantEligibilityData();

        expect(applicant.profile).toBeDefined();

        expect(
            applicant.profile.date_of_birth
        ).toBe(profile!.date_of_birth);

        expect(
            applicant.profile.citizenship
        ).toBe(
            expectedCitizenship(profile!.citizenship)
        );

        expect(
            applicant.profile.marital_status
        ).toBe(profile!.marital_status);

        expect(
            applicant.profile.is_student
        ).toBe(profile!.is_student);

        expect(
            applicant.profile.study_mode
        ).toBe(profile!.study_mode);
      }
  );

  test(
      "SUP-004 - Production service retrieves residential address",
      async () => {
        const profileId = await getTestProfileId();

        const { data: address, error } =
            await supabaseTestClient
                .from("addresses")
                .select(`
            state_territory,
            country_code
          `)
                .eq("profile_id", profileId)
                .eq("address_type", "residential")
                .eq("is_primary", true)
                .maybeSingle();

        expect(error).toBeNull();

        const applicant =
            await getApplicantEligibilityData();

        if (!address) {
          expect(applicant.address).toBeNull();

          return;
        }

        expect(applicant.address).not.toBeNull();

        expect(
            applicant.address?.state_territory
        ).toBe(address.state_territory);

        expect(
            applicant.address?.country_code
        ).toBe(
            expectedCountry(address.country_code)
        );
      }
  );

  test(
      "SUP-005 - Production service retrieves financial information",
      async () => {
        const profileId = await getTestProfileId();

        const { data: financial, error } =
            await supabaseTestClient
                .from("financial_profiles")
                .select(`
            monthly_personal_income,
            monthly_household_income
          `)
                .eq("profile_id", profileId)
                .maybeSingle();

        expect(error).toBeNull();

        const applicant =
            await getApplicantEligibilityData();

        if (!financial) {
          expect(
              applicant.financialProfile
          ).toBeNull();

          return;
        }

        expect(
            applicant.financialProfile
        ).not.toBeNull();

        expect(
            applicant.financialProfile
                ?.monthly_personal_income
        ).toBe(
            expectedNumber(
                financial.monthly_personal_income
            )
        );

        expect(
            applicant.financialProfile
                ?.monthly_household_income
        ).toBe(
            expectedNumber(
                financial.monthly_household_income
            )
        );
      }
  );

  test(
      "SUP-006 - Household records belong to authenticated applicant",
      async () => {
        const profileId = await getTestProfileId();

        const { data: household, error } =
            await supabaseTestClient
                .from("household_members")
                .select(`
            profile_id,
            relationship,
            date_of_birth,
            is_dependent
          `)
                .eq("profile_id", profileId);

        expect(error).toBeNull();

        expect(household).not.toBeNull();

        for (const member of household ?? []) {
          expect(
              member.profile_id
          ).toBe(profileId);
        }

        const applicant =
            await getApplicantEligibilityData();

        const expectedMembers =
            (household ?? []).map((member) =>
                expect.objectContaining({
                  relationship: member.relationship,
                  date_of_birth: member.date_of_birth,
                  is_dependent: member.is_dependent,
                })
            );

        expect(
            applicant.householdMembers
        ).toEqual(
            expect.arrayContaining(expectedMembers)
        );

        expect(
            applicant.householdMembers
        ).toHaveLength(expectedMembers.length);
      }
  );

  test(
      "SUP-007 - Actual applicant data generates eligibility facts",
      async () => {
        const applicant =
            await getApplicantEligibilityData();

        const facts =
            buildEligibilityFacts(applicant);

        expect(facts).toBeDefined();

        expect(
            facts.citizenship
        ).toBe(
            applicant.profile.citizenship
        );

        expect(
            facts.residenceCountry
        ).toBe(
            applicant.address?.country_code ?? null
        );

        expect(
            facts.monthlyHouseholdIncome
        ).toBe(
            applicant.financialProfile
                ?.monthly_household_income ?? null
        );

        if (applicant.profile.date_of_birth) {
          const birthYear = Number(
              applicant.profile.date_of_birth.substring(0, 4)
          );

          const expectedAgeByBirthYear =
              new Date().getFullYear() - birthYear;

          expect(
              facts.ageByBirthYear
          ).toBe(expectedAgeByBirthYear);
        } else {
          expect(
              facts.ageByBirthYear
          ).toBeNull();
        }
      }
  );

  test(
      "SUP-008 - Production service retrieves complete applicant data",
      async () => {
        const applicant =
            await getApplicantEligibilityData();

        expect(applicant).toBeDefined();

        expect(applicant.profile).toBeDefined();

        expect(
            Array.isArray(applicant.householdMembers)
        ).toBe(true);

        expect(
            Array.isArray(applicant.caregivers)
        ).toBe(true);

        expect(
            Array.isArray(applicant.welfareAssistance)
        ).toBe(true);

        expect(
            applicant.address === null ||
            typeof applicant.address === "object"
        ).toBe(true);

        expect(
            applicant.financialProfile === null ||
            typeof applicant.financialProfile === "object"
        ).toBe(true);

        expect(
            applicant.healthProfile === null ||
            typeof applicant.healthProfile === "object"
        ).toBe(true);

        expect(
            applicant.livingArrangement === null ||
            typeof applicant.livingArrangement === "object"
        ).toBe(true);
      }
  );

  test(
      "SUP-009 - BPT application assessment source is preserved",
      async () => {
        const applicant = await getApplicantEligibilityData({
          bpt: {
            assessmentSource: "application",
            applicantRole: "patient",
            patient: {
              isOku: true,
              hasChronicIllness: true,
              isBedridden: true,
              hasCaregiver: false,
            },
          },
        });

        expect(applicant.bpt?.assessmentSource).toBe(
            "application"
        );

        expect(applicant.bpt?.applicantRole).toBe(
            "patient"
        );

        const facts = buildEligibilityFacts(applicant);

        expect(facts.applicantIsPatient).toBe(true);
        expect(facts.applicantIsCaregiver).toBe(false);

        expect(facts.patientIsOku).toBe(true);
        expect(facts.patientHasChronicIllness).toBe(true);
        expect(facts.patientIsBedridden).toBe(true);
        expect(facts.hasCaregiver).toBe(false);
      }
  );

  test(
      "SUP-010 - BPT questionnaire is the default assessment source",
      async () => {
        const applicant = await getApplicantEligibilityData({
          bpt: {
            applicantRole: "patient",
            patient: {
              isOku: true,
            },
          },
        });

        expect(applicant.bpt?.assessmentSource).toBe(
            "questionnaire"
        );
      }
  );

  test.each([
    "non_malaysian",
    "non-malaysian",
    "Non-Malaysian",
    " Non-Malaysian ",
  ])(
      "SUP-011 - Normalizes BPT patient citizenship %s",
      async (citizenship) => {
        const applicant = await getApplicantEligibilityData({
          bpt: {
            assessmentSource: "application",
            applicantRole: "caregiver",
            patient: {
              citizenship,
            },
          },
        });

        expect(
            applicant.bpt?.patient?.citizenship
        ).toBe("Non-Malaysian");

        const facts = buildEligibilityFacts(applicant);

        expect(facts.patientCitizenship).toBe(
            "Non-Malaysian"
        );
      }
  );

  test.each([
    "non_malaysian",
    "non-malaysian",
    "Non-Malaysian",
    " Non-Malaysian ",
  ])(
      "SUP-012 - Normalizes BPT caregiver citizenship %s",
      async (citizenship) => {
        const applicant = await getApplicantEligibilityData({
          bpt: {
            assessmentSource: "application",
            applicantRole: "patient",
            patient: {
              hasCaregiver: true,
            },
            caregiverCitizenship: citizenship,
          },
        });

        expect(
            applicant.bpt?.caregiverCitizenship
        ).toBe("Non-Malaysian");

        const facts = buildEligibilityFacts(applicant);

        expect(facts.hasCaregiver).toBe(true);

        expect(facts.caregiverCitizenship).toBe(
            "Non-Malaysian"
        );
      }
  );

  test.each<[string | null, string | null]>([
    ["Malaysia", "Malaysia"],
    ["MY", "Malaysia"],
    ["Other", "Other"],
    ["other", "Other"],
    [" Other ", "Other"],
    ["SG", "SG"],
    ["", null],
    [null, null],
  ])(
      "SUP-013 - Normalizes BPT patient residence %s to %s",
      async (residenceCountry, expected) => {
        const applicant = await getApplicantEligibilityData({
          bpt: {
            assessmentSource: "application",
            applicantRole: "caregiver",
            patient: {
              residenceCountry,
            },
          },
        });

        expect(
            applicant.bpt?.patient?.residenceCountry
        ).toBe(expected);

        const facts = buildEligibilityFacts(applicant);

        expect(
            facts.patientResidenceCountry
        ).toBe(expected);
      }
  );

  test(
      "SUP-014 - Final BPT declaration preserves false and null health values",
      async () => {
        const applicant = await getApplicantEligibilityData({
          bpt: {
            assessmentSource: "application",
            applicantRole: "patient",
            patient: {
              isOku: false,
              hasChronicIllness: null,
              isBedridden: false,
              requiresContinuousTreatment: null,
              treatmentStartDate: null,
            },
          },
        });

        expect(applicant.bpt?.patient?.isOku).toBe(false);

        expect(
            applicant.bpt?.patient?.hasChronicIllness
        ).toBeNull();

        const facts = buildEligibilityFacts(applicant);

        expect(facts.patientIsOku).toBe(false);
        expect(facts.patientHasChronicIllness).toBeNull();
        expect(facts.patientIsBedridden).toBe(false);
        expect(facts.patientRequiresContinuousTreatment).toBeNull();
        expect(facts.patientContinuousTreatmentMonths).toBeNull();
      }
  );

  test(
      "SUP-015 - Final BPT declaration of no caregiver clears caregiver facts",
      async () => {
        const applicant = await getApplicantEligibilityData({
          bpt: {
            assessmentSource: "application",
            applicantRole: "patient",
            patient: {
              hasCaregiver: false,
            },
            caregiverCitizenship: "Malaysian",
            caregiverProvidesIntensiveCare: true,
          },
        });

        const facts = buildEligibilityFacts(applicant);

        expect(facts.hasCaregiver).toBe(false);
        expect(facts.caregiverCitizenship).toBeNull();
        expect(facts.caregiverProvidesIntensiveCare).toBeNull();
      }
  );

  test(
      "SUP-016 - Explicit BPT null override does not load saved answers",
      async () => {
        const applicant = await getApplicantEligibilityData({
          bpt: null,
        });

        expect(applicant.bpt).toBeNull();

        const facts = buildEligibilityFacts(applicant);

        expect(facts.applicantIsPatient).toBeNull();
        expect(facts.applicantIsCaregiver).toBeNull();
        expect(facts.patientIsOku).toBeNull();
        expect(facts.patientIsBedridden).toBeNull();
      }
  );

  test(
      "SUP-017 - Final BPT assessment does not overwrite saved questionnaire",
      async () => {
        const before = await getApplicantEligibilityData();

        const application = await getApplicantEligibilityData({
          bpt: {
            assessmentSource: "application",
            applicantRole: "patient",
            patient: {
              isOku: true,
              hasChronicIllness: true,
              isBedridden: true,
              hasCaregiver: false,
            },
          },
        });

        expect(application.bpt?.assessmentSource).toBe(
            "application"
        );

        const after = await getApplicantEligibilityData();

        expect(after.bpt).toEqual(before.bpt);
      }
  );
});
