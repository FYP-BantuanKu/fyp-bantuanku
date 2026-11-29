import { buildEligibilityFacts, type EligibilityFactsInput } from "../../src/utils/eligibility/eligibilityFacts";

const REFERENCE_DATE = new Date(2026, 9, 28);

type HouseholdMember = EligibilityFactsInput["householdMembers"][number];

function createHouseholdMember(
    overrides: Partial<HouseholdMember> = {}
): HouseholdMember {
  return {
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
    ...overrides,
  };
}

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
      createHouseholdMember(),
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

// Age tests
describe("Eligibility Facts - Age", () => {
  test("calculates completed age correctly", () => {
    const facts = buildEligibilityFacts(
        createApplicant(),
        REFERENCE_DATE
    );

    expect(facts.age).toBe(65);
    expect(facts.ageByBirthYear).toBe(65);
  });

  test("distinguishes completed age from birth-year age", () => {
    const facts = buildEligibilityFacts(
        createApplicant({
          profile: {
            ...createApplicant().profile,
            date_of_birth: "1966-12-15",
          },
        }),
        REFERENCE_DATE
    );

    expect(facts.age).toBe(59);
    expect(facts.ageByBirthYear).toBe(60);
  });

  test("returns null for invalid date of birth", () => {
    const facts = buildEligibilityFacts(
        createApplicant({
          profile: {
            ...createApplicant().profile,
            date_of_birth: "1961-02-30",
          },
        }),
        REFERENCE_DATE
    );

    expect(facts.age).toBeNull();
    expect(facts.ageByBirthYear).toBeNull();
  });

  test("returns null for future date of birth", () => {
    const facts = buildEligibilityFacts(
        createApplicant({
          profile: {
            ...createApplicant().profile,
            date_of_birth: "2030-01-01",
          },
        }),
        REFERENCE_DATE
    );

    expect(facts.age).toBeNull();
    expect(facts.ageByBirthYear).toBeNull();
  });
});

// Personal information
describe("Eligibility Facts - Personal Information", () => {
  test("maps citizenship correctly", () => {
    const facts = buildEligibilityFacts(
        createApplicant(),
        REFERENCE_DATE
    );

    expect(facts.citizenship).toBe("Malaysian");
  });

  test("maps residence information correctly", () => {
    const facts = buildEligibilityFacts(
        createApplicant(),
        REFERENCE_DATE
    );

    expect(facts.residenceCountry).toBe("Malaysia");
    expect(facts.state).toBe("Selangor");
  });

  test("preserves unknown residence information", () => {
    const facts = buildEligibilityFacts(
        createApplicant({ address: null }),
        REFERENCE_DATE
    );

    expect(facts.residenceCountry).toBeNull();
    expect(facts.state).toBeNull();
  });
});

// Household tests
describe("Eligibility Facts - Household", () => {
  test("calculates household size", () => {
    const facts = buildEligibilityFacts(
        createApplicant(),
        REFERENCE_DATE
    );

    expect(facts.householdSize).toBe(2);
  });

  test("counts dependent household members", () => {
    const facts = buildEligibilityFacts(
        createApplicant({
          householdMembers: [
            createHouseholdMember({
              date_of_birth: "2010-01-01",
              is_dependent: true,
            }),
            createHouseholdMember({
              relationship: "parent",
              date_of_birth: "1940-01-01",
              is_dependent: false,
            }),
          ],
        }),
        REFERENCE_DATE
    );

    expect(facts.householdSize).toBe(3);
    expect(facts.numberOfDependents).toBe(1);
  });

  test("returns null when dependent status is unknown", () => {
    const facts = buildEligibilityFacts(
        createApplicant({
          householdMembers: [
            createHouseholdMember({
              is_dependent: null,
            }),
          ],
        }),
        REFERENCE_DATE
    );

    expect(facts.numberOfDependents).toBeNull();
  });

  test("recognizes recorded children", () => {
    const facts = buildEligibilityFacts(
        createApplicant(),
        REFERENCE_DATE
    );

    expect(facts.hasChildren).toBe(true);
  });

  test("does not assume absence of children", () => {
    const facts = buildEligibilityFacts(
        createApplicant({
          householdMembers: [],
          householdMembersComplete: null,
        }),
        REFERENCE_DATE
    );

    expect(facts.hasChildren).toBeNull();
  });
});

// Financial tests
describe("Eligibility Facts - Financial Information", () => {
  test("calculates per-capita household income", () => {
    const facts = buildEligibilityFacts(
        createApplicant(),
        REFERENCE_DATE
    );

    expect(facts.monthlyHouseholdIncome).toBe(1000);
    expect(facts.householdSize).toBe(2);
    expect(facts.perCapitaHouseholdIncome).toBe(500);
  });

  test("calculates per-capita income for larger households", () => {
    const facts = buildEligibilityFacts(
        createApplicant({
          householdMembers: [
            createHouseholdMember({
              date_of_birth: "2010-01-01",
              is_dependent: true,
            }),
            createHouseholdMember({
              date_of_birth: "2012-01-01",
              is_dependent: true,
            }),
            createHouseholdMember({
              relationship: "parent",
              date_of_birth: "1940-01-01",
            }),
          ],
        }),
        REFERENCE_DATE
    );

    expect(facts.householdSize).toBe(4);
    expect(facts.perCapitaHouseholdIncome).toBe(250);
  });

  test("preserves missing income as null", () => {
    const facts = buildEligibilityFacts(
        createApplicant({
          financialProfile: null,
        }),
        REFERENCE_DATE
    );

    expect(facts.monthlyPersonalIncome).toBeNull();
    expect(facts.monthlyHouseholdIncome).toBeNull();
    expect(facts.perCapitaHouseholdIncome).toBeNull();
  });
});

// Student tests
describe("Eligibility Facts - Student Information", () => {
  test("identifies a full-time student", () => {
    const facts = buildEligibilityFacts(
        createApplicant({
          profile: {
            ...createApplicant().profile,
            is_student: true,
            study_mode: "full_time",
          },
        }),
        REFERENCE_DATE
    );

    expect(facts.isFullTimeStudent).toBe(true);
  });

  test("identifies a non-student", () => {
    const facts = buildEligibilityFacts(
        createApplicant(),
        REFERENCE_DATE
    );

    expect(facts.isFullTimeStudent).toBe(false);
    expect(facts.isFullTimeIptaIptsStudent).toBe(false);
  });

  test("preserves unknown student status", () => {
    const facts = buildEligibilityFacts(
        createApplicant({
          profile: {
            ...createApplicant().profile,
            is_student: null,
          },
        }),
        REFERENCE_DATE
    );

    expect(facts.isFullTimeStudent).toBeNull();
    expect(facts.isFullTimeIptaIptsStudent).toBeNull();
  });

  test.each(["ipta", "ipts"])(
      "identifies full-time %s student for STR",
      (institutionType) => {
        const facts = buildEligibilityFacts(
            createApplicant({
              profile: {
                ...createApplicant().profile,
                is_student: true,
                study_mode: "full_time",
                institution_type: institutionType,
              },
            }),
            REFERENCE_DATE
        );

        expect(facts.isFullTimeIptaIptsStudent).toBe(true);
      }
  );

  test("identifies part-time IPTA student as not full-time", () => {
    const facts = buildEligibilityFacts(
        createApplicant({
          profile: {
            ...createApplicant().profile,
            is_student: true,
            study_mode: "part_time",
            institution_type: "ipta",
          },
        }),
        REFERENCE_DATE
    );

    expect(facts.isFullTimeStudent).toBe(false);
    expect(facts.isFullTimeIptaIptsStudent).toBe(false);
  });

  test("preserves unknown institution type", () => {
    const facts = buildEligibilityFacts(
        createApplicant({
          profile: {
            ...createApplicant().profile,
            is_student: true,
            study_mode: "full_time",
            institution_type: null,
          },
        }),
        REFERENCE_DATE
    );

    expect(facts.isFullTimeIptaIptsStudent).toBeNull();
  });

  test("does not classify other institution as confirmed IPTA/IPTS", () => {
    const facts = buildEligibilityFacts(
        createApplicant({
          profile: {
            ...createApplicant().profile,
            is_student: true,
            study_mode: "full_time",
            institution_type: "other",
          },
        }),
        REFERENCE_DATE
    );

    expect(facts.isFullTimeIptaIptsStudent).toBeNull();
  });
});

// STR eligible-child facts
describe("Eligibility Facts - STR Eligible Children", () => {
  function createEligibleChild(
      overrides: Partial<HouseholdMember> = {}
  ): HouseholdMember {
    return createHouseholdMember({
      date_of_birth: "2010-01-01",
      identification_no: "100101100001",
      citizenship: "Malaysian",
      employment_status: "unemployed",
      monthly_income: 0,
      is_student: false,
      ...overrides,
    });
  }

  test("counts an eligible child aged 18 or below", () => {
    const facts = buildEligibilityFacts(
        createApplicant({
          householdMembers: [createEligibleChild()],
        }),
        REFERENCE_DATE
    );

    expect(facts.numberOfEligibleChildren).toBe(1);
    expect(facts.hasEligibleChildren).toBe(true);
  });

  test("counts an adult child studying full-time at IPTA", () => {
    const facts = buildEligibilityFacts(
        createApplicant({
          householdMembers: [
            createEligibleChild({
              date_of_birth: "2005-01-01",
              is_student: true,
              study_mode: "full_time",
              institution_type: "ipta",
            }),
          ],
        }),
        REFERENCE_DATE
    );

    expect(facts.numberOfEligibleChildren).toBe(1);
    expect(facts.hasEligibleChildren).toBe(true);
  });

  test("does not count an employed child", () => {
    const facts = buildEligibilityFacts(
        createApplicant({
          householdMembers: [
            createEligibleChild({
              employment_status: "employed",
            }),
          ],
        }),
        REFERENCE_DATE
    );

    expect(facts.numberOfEligibleChildren).toBe(0);
    expect(facts.hasEligibleChildren).toBe(false);
  });

  test("does not count a child with income", () => {
    const facts = buildEligibilityFacts(
        createApplicant({
          householdMembers: [
            createEligibleChild({
              monthly_income: 500,
            }),
          ],
        }),
        REFERENCE_DATE
    );

    expect(facts.numberOfEligibleChildren).toBe(0);
    expect(facts.hasEligibleChildren).toBe(false);
  });

  test("does not count an adult child who is not studying", () => {
    const facts = buildEligibilityFacts(
        createApplicant({
          householdMembers: [
            createEligibleChild({
              date_of_birth: "2000-01-01",
              is_student: false,
            }),
          ],
        }),
        REFERENCE_DATE
    );

    expect(facts.numberOfEligibleChildren).toBe(0);
  });

  test("preserves unknown eligibility when child income is missing", () => {
    const facts = buildEligibilityFacts(
        createApplicant({
          householdMembers: [
            createEligibleChild({
              monthly_income: null,
            }),
          ],
        }),
        REFERENCE_DATE
    );

    expect(facts.numberOfEligibleChildren).toBeNull();
    expect(facts.hasEligibleChildren).toBeNull();
  });

  test("preserves unknown eligibility when identification is missing", () => {
    const facts = buildEligibilityFacts(
        createApplicant({
          householdMembers: [
            createEligibleChild({
              identification_no: null,
            }),
          ],
        }),
        REFERENCE_DATE
    );

    expect(facts.numberOfEligibleChildren).toBeNull();
  });

  test("does not count non-child household relationships", () => {
    const facts = buildEligibilityFacts(
        createApplicant({
          householdMembers: [
            createEligibleChild({
              relationship: "grandchild",
            }),
            createEligibleChild({
              relationship: "sibling",
            }),
          ],
        }),
        REFERENCE_DATE
    );

    expect(facts.numberOfEligibleChildren).toBe(0);
  });

  test("preserves uncertainty when eligible and unknown children coexist", () => {
    const facts = buildEligibilityFacts(
        createApplicant({
          householdMembers: [
            createEligibleChild(),
            createEligibleChild({
              monthly_income: null,
            }),
          ],
        }),
        REFERENCE_DATE
    );

    expect(facts.numberOfEligibleChildren).toBeNull();
    expect(facts.hasEligibleChildren).toBe(true);
    // expect(facts.hasEligibleChildren).toBeNull();
  });
});

// Living arrangement tests
describe("Eligibility Facts - Living Arrangements", () => {
  test("identifies family dependency", () => {
    const facts = buildEligibilityFacts(
        createApplicant({
          livingArrangement: {
            lives_with_family: true,
            depends_on_family: true,
            depends_on_caregiver: false,
            is_in_institution: false,
            institution_type: null,
          },
        }),
        REFERENCE_DATE
    );

    expect(facts.dependsOnFamilyOrCaregiver).toBe(true);
  });

  test("identifies no family or caregiver dependency", () => {
    const facts = buildEligibilityFacts(
        createApplicant(),
        REFERENCE_DATE
    );

    expect(facts.dependsOnFamilyOrCaregiver).toBe(false);
  });

  test("preserves unknown institution status", () => {
    const facts = buildEligibilityFacts(
        createApplicant({
          livingArrangement: null,
        }),
        REFERENCE_DATE
    );

    expect(facts.residesInExcludedInstitution).toBeNull();
  });

  test("identifies applicant outside an institution", () => {
    const facts = buildEligibilityFacts(
        createApplicant(),
        REFERENCE_DATE
    );

    expect(facts.residesInExcludedInstitution).toBe(false);
  });
});

// Health tests
describe("Eligibility Facts - Health Information", () => {
  test("maps OKU information correctly", () => {
    const facts = buildEligibilityFacts(
        createApplicant({
          healthProfile: {
            is_oku: true,
            oku_registered: true,
            has_chronic_illness: false,
            is_bedridden: false,
            requires_continuous_treatment: false,
            treatment_start_date: null,
          },
        }),
        REFERENCE_DATE
    );

    expect(facts.isOku).toBe(true);
    expect(facts.okuRegistered).toBe(true);
  });

  test("calculates completed treatment months", () => {
    const facts = buildEligibilityFacts(
        createApplicant({
          healthProfile: {
            is_oku: false,
            oku_registered: false,
            has_chronic_illness: true,
            is_bedridden: false,
            requires_continuous_treatment: true,
            treatment_start_date: "2026-04-28",
          },
        }),
        REFERENCE_DATE
    );

    expect(facts.continuousTreatmentMonths).toBe(6);
  });
});

// Caregiver tests
describe("Eligibility Facts - Caregivers", () => {
  test("identifies a recorded caregiver for the applicant as patient", () => {
    const facts = buildEligibilityFacts(
        createApplicant({
          caregivers: [
            {
              citizenship: "Malaysian",
              provides_intensive_care: true,
            },
          ],
          bpt: {
            applicantRole: "patient",
          },
        }),
        REFERENCE_DATE
    );

    expect(facts.applicantIsPatient).toBe(true);
    expect(facts.hasCaregiver).toBe(true);
    expect(facts.caregiverCitizenship).toBe("Malaysian");
    expect(facts.caregiverProvidesIntensiveCare).toBe(true);
  });

  test("does not assume absence of caregiver", () => {
    const facts = buildEligibilityFacts(
        createApplicant({
          caregivers: [],
        }),
        REFERENCE_DATE
    );

    expect(facts.hasCaregiver).toBeNull();
  });

  test("does not assign applicant caregiver records to an unidentified patient", () => {
    const facts = buildEligibilityFacts(
        createApplicant({
          caregivers: [
            {
              citizenship: "Malaysian",
              provides_intensive_care: true,
            },
          ],
        }),
        REFERENCE_DATE
    );

    expect(facts.hasCaregiver).toBeNull();
  });
});

// Welfare assistance tests
describe("Eligibility Facts - Welfare Assistance", () => {
  test("identifies active JKM monthly assistance", () => {
    const facts = buildEligibilityFacts(
        createApplicant({
          welfareAssistance: [
            {
              program_name: "Test Assistance",
              agency: "JKM",
              assistance_type: "monthly",
              is_active: true,
              start_date: "2026-01-01",
              end_date: null,
            },
          ],
        }),
        REFERENCE_DATE
    );

    expect(facts.receivesJkmMonthlyAssistance).toBe(true);
  });

  test("does not count inactive JKM assistance", () => {
    const facts = buildEligibilityFacts(
        createApplicant({
          welfareAssistance: [
            {
              program_name: "Test Assistance",
              agency: "JKM",
              assistance_type: "monthly",
              is_active: false,
              start_date: "2026-01-01",
              end_date: null,
            },
          ],
        }),
        REFERENCE_DATE
    );

    expect(facts.receivesJkmMonthlyAssistance).toBeNull();
  });

  test("preserves unknown assistance status", () => {
    const facts = buildEligibilityFacts(
        createApplicant(),
        REFERENCE_DATE
    );

    expect(facts.receivesJkmMonthlyAssistance).toBeNull();
  });
});

// BA tests
describe("Eligibility Facts - BA", () => {
  test.each<[string, string | null]>([
    ...["Kuala Lumpur", "Putrajaya", "Labuan"].flatMap(
        (state): [string, string][] => [
          [state, state],
          [` W.P. ${state} `, state],
          [`Wilayah Persekutuan ${state}`, state],
          [state.toLowerCase().replace(/ /g, "_"), state],
        ]
    ),
    ...[
      "Johor", "Kedah", "Kelantan", "Melaka", "Negeri Sembilan",
      "Pahang", "Perak", "Perlis", "Pulau Pinang", "Sabah",
      "Sarawak", "Selangor", "Terengganu",
    ].map((state): [string, string] => [state, state]),
    [" Selangor ", "Selangor"],
    ["", null],
    ["   ", null],
  ])("normalizes residence %s to %s", (state, expected) => {
    const input = createApplicant({
      address: {
        state_territory: state,
        country_code: "Malaysia",
      },
    });

    expect(
        buildEligibilityFacts(input, REFERENCE_DATE).state
    ).toBe(expected);

    expect(input.address?.state_territory).toBe(state);
  });

  test.each([
    { is_active: false },
    { is_active: null },
    { end_date: "2026-10-27" },
    { start_date: "2026-10-29" },
    { start_date: "2026-02-30" },
    { end_date: "unknown" },
    { agency: "LHDNM" },
    { agency: null },
    { assistance_type: "one_off" },
    { assistance_type: null },
  ])(
      "does not infer absence from non-qualifying assistance %j",
      (overrides) => {
        const facts = buildEligibilityFacts(
            createApplicant({
              welfareAssistance: [
                {
                  program_name: "Test Assistance",
                  agency: "JKM",
                  assistance_type: "monthly",
                  is_active: true,
                  start_date: "2026-01-01",
                  end_date: null,
                  ...overrides,
                },
              ],
            }),
            REFERENCE_DATE
        );

        expect(facts.receivesJkmMonthlyAssistance).toBeNull();
      }
  );

  test("counts confirmed active assistance among unrelated and inactive records", () => {
    const active = {
      program_name: "Test Assistance",
      agency: " jkm ",
      assistance_type: " Monthly ",
      is_active: true,
      start_date: "2026-10-28",
      end_date: "2026-10-28",
    };

    const facts = buildEligibilityFacts(
        createApplicant({
          welfareAssistance: [
            { ...active, agency: "LHDNM" },
            { ...active, is_active: false },
            active,
          ],
        }),
        REFERENCE_DATE
    );

    expect(facts.receivesJkmMonthlyAssistance).toBe(true);
  });

  test("preserves missing BA circumstances as unknown", () => {
    expect(
        buildEligibilityFacts(createApplicant(), REFERENCE_DATE)
            .baAdditionalCircumstancesRequireReview
    ).toBeNull();
  });

  test.each([true, false, null])(
      "does not infer BA review from health or dependant status %s",
      (status) => {
        const applicant = createApplicant();

        applicant.financialProfile = {
          monthly_personal_income: 0,
          monthly_household_income: 0,
        };

        applicant.healthProfile = {
          ...applicant.healthProfile!,
          is_oku: status,
          has_chronic_illness: status,
        };

        applicant.householdMembers[0].is_dependent = status;

        expect(
            buildEligibilityFacts(applicant, REFERENCE_DATE)
                .baAdditionalCircumstancesRequireReview
        ).toBeNull();
      }
  );

  // BPT tests
  describe("Eligibility Facts - BPT", () => {
    test("BPT-FACT-001 - Questionnaire prioritizes existing health profile", () => {
      const facts = buildEligibilityFacts(
          createApplicant({
            bpt: {
              assessmentSource: "questionnaire",
              applicantRole: "patient",
              patient: {
                isOku: true,
                hasChronicIllness: true,
                isBedridden: true,
                requiresContinuousTreatment: true,
                treatmentStartDate: "2026-04-28",
              },
            },
          }),
          REFERENCE_DATE
      );

      expect(facts.applicantIsPatient).toBe(true);
      expect(facts.applicantIsCaregiver).toBe(false);

      expect(facts.patientIsOku).toBe(false);
      expect(facts.patientHasChronicIllness).toBe(false);
      expect(facts.patientIsBedridden).toBe(false);
      expect(facts.patientRequiresContinuousTreatment).toBe(false);
      expect(facts.patientContinuousTreatmentMonths).toBeNull();
    });

    test("BPT-FACT-002 - Questionnaire falls back to answers when health profile is incomplete", () => {
      const facts = buildEligibilityFacts(
          createApplicant({
            healthProfile: {
              is_oku: null,
              oku_registered: null,
              has_chronic_illness: null,
              is_bedridden: null,
              requires_continuous_treatment: null,
              treatment_start_date: null,
            },

            bpt: {
              assessmentSource: "questionnaire",
              applicantRole: "patient",
              patient: {
                isOku: true,
                hasChronicIllness: true,
                isBedridden: false,
                requiresContinuousTreatment: true,
                treatmentStartDate: "2026-04-28",
              },
            },
          }),
          REFERENCE_DATE
      );

      expect(facts.patientIsOku).toBe(true);
      expect(facts.patientHasChronicIllness).toBe(true);
      expect(facts.patientIsBedridden).toBe(false);
      expect(facts.patientRequiresContinuousTreatment).toBe(true);
      expect(facts.patientContinuousTreatmentMonths).toBe(6);
    });

    test("BPT-FACT-003 - Questionnaire falls back when health profile is absent", () => {
      const facts = buildEligibilityFacts(
          createApplicant({
            healthProfile: null,

            bpt: {
              applicantRole: "patient",
              patient: {
                isOku: true,
                hasChronicIllness: false,
                isBedridden: true,
              },
            },
          }),
          REFERENCE_DATE
      );

      expect(facts.patientIsOku).toBe(true);
      expect(facts.patientHasChronicIllness).toBe(false);
      expect(facts.patientIsBedridden).toBe(true);
    });

    test("BPT-FACT-004 - Final application health declaration overrides older profile", () => {
      const facts = buildEligibilityFacts(
          createApplicant({
            bpt: {
              assessmentSource: "application",
              applicantRole: "patient",
              patient: {
                isOku: true,
                hasChronicIllness: true,
                isBedridden: false,
                requiresContinuousTreatment: true,
                treatmentStartDate: "2026-04-28",
              },
            },
          }),
          REFERENCE_DATE
      );

      expect(facts.patientIsOku).toBe(true);
      expect(facts.patientHasChronicIllness).toBe(true);
      expect(facts.patientIsBedridden).toBe(false);
      expect(facts.patientRequiresContinuousTreatment).toBe(true);
      expect(facts.patientContinuousTreatmentMonths).toBe(6);

      expect(facts.isOku).toBe(false);
      expect(facts.hasChronicIllness).toBe(false);
      expect(facts.requiresContinuousTreatment).toBe(false);
    });

    test("BPT-FACT-005 - Final application preserves explicitly unknown health declarations", () => {
      const facts = buildEligibilityFacts(
          createApplicant({
            healthProfile: {
              is_oku: true,
              oku_registered: true,
              has_chronic_illness: true,
              is_bedridden: true,
              requires_continuous_treatment: true,
              treatment_start_date: "2026-04-28",
            },

            bpt: {
              assessmentSource: "application",
              applicantRole: "patient",
              patient: {
                isOku: null,
                hasChronicIllness: null,
                isBedridden: null,
                requiresContinuousTreatment: null,
                treatmentStartDate: null,
              },
            },
          }),
          REFERENCE_DATE
      );

      expect(facts.patientIsOku).toBeNull();
      expect(facts.patientHasChronicIllness).toBeNull();
      expect(facts.patientIsBedridden).toBeNull();
      expect(facts.patientRequiresContinuousTreatment).toBeNull();
      expect(facts.patientContinuousTreatmentMonths).toBeNull();

      expect(facts.isOku).toBe(true);
      expect(facts.hasChronicIllness).toBe(true);
      expect(facts.isBedridden).toBe(true);
    });

    test("BPT-FACT-006 - Final application preserves explicitly false health declarations", () => {
      const facts = buildEligibilityFacts(
          createApplicant({
            healthProfile: {
              is_oku: true,
              oku_registered: true,
              has_chronic_illness: true,
              is_bedridden: true,
              requires_continuous_treatment: true,
              treatment_start_date: "2026-04-28",
            },

            bpt: {
              assessmentSource: "application",
              applicantRole: "patient",
              patient: {
                isOku: false,
                hasChronicIllness: false,
                isBedridden: false,
                requiresContinuousTreatment: false,
                treatmentStartDate: null,
              },
            },
          }),
          REFERENCE_DATE
      );

      expect(facts.patientIsOku).toBe(false);
      expect(facts.patientHasChronicIllness).toBe(false);
      expect(facts.patientIsBedridden).toBe(false);
      expect(facts.patientRequiresContinuousTreatment).toBe(false);
      expect(facts.patientContinuousTreatmentMonths).toBeNull();
    });

    test("BPT-FACT-007 - Caregiver health profile is not assigned to another patient", () => {
      const facts = buildEligibilityFacts(
          createApplicant({
            bpt: {
              assessmentSource: "questionnaire",
              applicantRole: "caregiver",
              patient: {
                citizenship: "Malaysian",
                residenceCountry: "Malaysia",
                isOku: true,
                hasChronicIllness: true,
                isBedridden: true,
              },
            },
          }),
          REFERENCE_DATE
      );

      expect(facts.applicantIsPatient).toBe(false);
      expect(facts.applicantIsCaregiver).toBe(true);

      expect(facts.patientIsOku).toBe(true);
      expect(facts.patientHasChronicIllness).toBe(true);
      expect(facts.patientIsBedridden).toBe(true);

      expect(facts.isOku).toBe(false);
      expect(facts.hasChronicIllness).toBe(false);
      expect(facts.isBedridden).toBe(false);
    });

    test("BPT-FACT-008 - Missing patient health does not fall back to caregiver health", () => {
      const facts = buildEligibilityFacts(
          createApplicant({
            healthProfile: {
              is_oku: true,
              oku_registered: true,
              has_chronic_illness: true,
              is_bedridden: true,
              requires_continuous_treatment: true,
              treatment_start_date: "2026-04-28",
            },

            bpt: {
              assessmentSource: "application",
              applicantRole: "caregiver",
              patient: {
                isOku: null,
                hasChronicIllness: null,
                isBedridden: null,
              },
            },
          }),
          REFERENCE_DATE
      );

      expect(facts.patientIsOku).toBeNull();
      expect(facts.patientHasChronicIllness).toBeNull();
      expect(facts.patientIsBedridden).toBeNull();
      expect(facts.patientRequiresContinuousTreatment).toBeNull();
      expect(facts.patientContinuousTreatmentMonths).toBeNull();
    });

    test("BPT-FACT-009 - Self-applicant identity remains based on profile", () => {
      const facts = buildEligibilityFacts(
          createApplicant({
            bpt: {
              assessmentSource: "application",
              applicantRole: "patient",
              patient: {
                citizenship: "Non-Malaysian",
                residenceCountry: "Other",
              },
            },
          }),
          REFERENCE_DATE
      );

      expect(facts.patientCitizenship).toBe("Malaysian");
      expect(facts.patientResidenceCountry).toBe("Malaysia");
    });

    test("BPT-FACT-010 - Self-applicant identity falls back when profile information is missing", () => {
      const facts = buildEligibilityFacts(
          createApplicant({
            profile: {
              ...createApplicant().profile,
              citizenship: null,
            },

            address: null,

            bpt: {
              assessmentSource: "application",
              applicantRole: "patient",
              patient: {
                citizenship: "Malaysian",
                residenceCountry: "Malaysia",
              },
            },
          }),
          REFERENCE_DATE
      );

      expect(facts.patientCitizenship).toBe("Malaysian");
      expect(facts.patientResidenceCountry).toBe("Malaysia");

      expect(facts.citizenship).toBeNull();
      expect(facts.residenceCountry).toBeNull();
    });

    test("BPT-FACT-011 - Another patient's identity remains independent of applicant profile", () => {
      const facts = buildEligibilityFacts(
          createApplicant({
            bpt: {
              assessmentSource: "application",
              applicantRole: "caregiver",
              patient: {
                citizenship: "Non-Malaysian",
                residenceCountry: "Other",
              },
            },
          }),
          REFERENCE_DATE
      );

      expect(facts.citizenship).toBe("Malaysian");
      expect(facts.residenceCountry).toBe("Malaysia");

      expect(facts.patientCitizenship).toBe("Non-Malaysian");
      expect(facts.patientResidenceCountry).toBe("Other");
    });

    test("BPT-FACT-012 - Final declaration of no caregiver clears previous caregiver facts", () => {
      const facts = buildEligibilityFacts(
          createApplicant({
            caregivers: [
              {
                citizenship: "Malaysian",
                provides_intensive_care: true,
              },
            ],

            bpt: {
              assessmentSource: "application",
              applicantRole: "patient",
              patient: {
                hasCaregiver: false,
              },
              caregiverCitizenship: "Malaysian",
              caregiverProvidesIntensiveCare: true,
            },
          }),
          REFERENCE_DATE
      );

      expect(facts.hasCaregiver).toBe(false);
      expect(facts.caregiverCitizenship).toBeNull();
      expect(facts.caregiverProvidesIntensiveCare).toBeNull();
    });

    test("BPT-FACT-013 - Final application caregiver declaration overrides recorded caregiver", () => {
      const facts = buildEligibilityFacts(
          createApplicant({
            caregivers: [
              {
                citizenship: "Malaysian",
                provides_intensive_care: true,
              },
            ],

            bpt: {
              assessmentSource: "application",
              applicantRole: "patient",
              patient: {
                hasCaregiver: true,
              },
              caregiverCitizenship: "Non-Malaysian",
              caregiverProvidesIntensiveCare: false,
            },
          }),
          REFERENCE_DATE
      );

      expect(facts.hasCaregiver).toBe(true);
      expect(facts.caregiverCitizenship).toBe("Non-Malaysian");
      expect(facts.caregiverProvidesIntensiveCare).toBe(false);
    });

    test("BPT-FACT-014 - Final application preserves unknown caregiver arrangement", () => {
      const facts = buildEligibilityFacts(
          createApplicant({
            caregivers: [
              {
                citizenship: "Malaysian",
                provides_intensive_care: true,
              },
            ],

            bpt: {
              assessmentSource: "application",
              applicantRole: "patient",
              patient: {
                hasCaregiver: null,
              },
              caregiverCitizenship: null,
              caregiverProvidesIntensiveCare: null,
            },
          }),
          REFERENCE_DATE
      );

      expect(facts.hasCaregiver).toBeNull();
      expect(facts.caregiverCitizenship).toBeNull();
      expect(facts.caregiverProvidesIntensiveCare).toBeNull();
    });

    test("BPT-FACT-015 - Caregiver applicant derives caregiver presence and citizenship", () => {
      const facts = buildEligibilityFacts(
          createApplicant({
            bpt: {
              assessmentSource: "application",
              applicantRole: "caregiver",
              patient: {
                hasCaregiver: null,
              },
              caregiverCitizenship: null,
              caregiverProvidesIntensiveCare: true,
            },
          }),
          REFERENCE_DATE
      );

      expect(facts.applicantIsCaregiver).toBe(true);
      expect(facts.applicantIsPatient).toBe(false);

      expect(facts.hasCaregiver).toBe(true);
      expect(facts.caregiverCitizenship).toBe("Malaysian");
      expect(facts.caregiverProvidesIntensiveCare).toBe(true);
    });

    test("BPT-FACT-016 - Continuous treatment false ignores stale treatment date", () => {
      const facts = buildEligibilityFacts(
          createApplicant({
            bpt: {
              assessmentSource: "application",
              applicantRole: "patient",
              patient: {
                requiresContinuousTreatment: false,
                treatmentStartDate: "2026-04-28",
              },
            },
          }),
          REFERENCE_DATE
      );

      expect(facts.patientRequiresContinuousTreatment).toBe(false);
      expect(facts.patientContinuousTreatmentMonths).toBeNull();
    });

    test.each<[string | null, number | null]>([
      ["2026-07-28", 3],
      ["2026-07-29", 2],
      ["2026-04-28", 6],
      ["2026-10-28", 0],
      ["2026-10-29", null],
      ["2026-02-30", null],
      [null, null],
    ])(
        "BPT-FACT-017 - Treatment start date %s produces %s completed months",
        (treatmentStartDate, expectedMonths) => {
          const facts = buildEligibilityFacts(
              createApplicant({
                bpt: {
                  assessmentSource: "application",
                  applicantRole: "patient",
                  patient: {
                    requiresContinuousTreatment: true,
                    treatmentStartDate,
                  },
                },
              }),
              REFERENCE_DATE
          );

          expect(
              facts.patientRequiresContinuousTreatment
          ).toBe(true);

          expect(
              facts.patientContinuousTreatmentMonths
          ).toBe(expectedMonths);
        }
    );

    test.each([true, false, null])(
        "BPT-FACT-018 - Preserves medical or caregiver review flag %s",
        (reviewRequired) => {
          const facts = buildEligibilityFacts(
              createApplicant({
                bpt: {
                  assessmentSource: "application",
                  applicantRole: "patient",
                  medicalOrCaregiverReviewRequired: reviewRequired,
                },
              }),
              REFERENCE_DATE
          );

          expect(
              facts.bptMedicalOrCaregiverReviewRequired
          ).toBe(reviewRequired);
        }
    );

    test("BPT-FACT-019 - Fact generation does not mutate application declarations", () => {
      const applicant = createApplicant({
        bpt: {
          assessmentSource: "application",
          applicantRole: "patient",
          patient: {
            isOku: true,
            hasChronicIllness: true,
            isBedridden: true,
            hasCaregiver: false,
          },
          caregiverCitizenship: "Malaysian",
          caregiverProvidesIntensiveCare: true,
        },
      });

      const original = JSON.parse(
          JSON.stringify(applicant)
      );

      buildEligibilityFacts(
          applicant,
          REFERENCE_DATE
      );

      expect(applicant).toEqual(original);
    });
  });
});
