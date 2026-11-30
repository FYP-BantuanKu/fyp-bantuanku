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

// BWE tests
describe("Eligibility Facts - BWE", () => {
  type BweInput = NonNullable<EligibilityFactsInput["bwe"]>;

  type LivingArrangement = NonNullable<
      EligibilityFactsInput["livingArrangement"]
  >;

  function createBweApplicant(
      overrides: Partial<BweInput> = {},
      applicantOverrides: Partial<EligibilityFactsInput> = {}
  ): EligibilityFactsInput {
    return createApplicant({
      householdMembers: [],
      householdMembersComplete: true,
      livingArrangement: null,

      ...applicantOverrides,

      bwe: {
        assessmentSource: "questionnaire",
        hasChildren: false,
        livesWithFamilyOrCaregiver: true,
        dependsOnFamilyOrCaregiver: false,
        isInInstitution: false,
        familyOrCaregiverMonthlyIncome: 3000,
        familyOrCaregiverHouseholdSize: 3,

        ...overrides,
      },
    });
  }

  function createLivingArrangement(
      overrides: Partial<LivingArrangement> = {}
  ): LivingArrangement {
    return {
      lives_with_family: null,
      depends_on_family: null,
      depends_on_caregiver: null,
      is_in_institution: null,
      institution_type: null,
      receives_ration_grant: null,
      receives_free_services: null,

      ...overrides,
    };
  }

  function getFacts(
      overrides: Partial<BweInput> = {},
      applicantOverrides: Partial<EligibilityFactsInput> = {}
  ) {
    return buildEligibilityFacts(
        createBweApplicant(overrides, applicantOverrides),
        REFERENCE_DATE
    );
  }

  // Supporting household PGK assessment
  test.each<[number | null, number | null, boolean | null]>([
    [3000, 3, true],
    [1235, 2, false],
    [1236, 2, false],
    [1236.01, 2, true],
    [1237, 2, true],
    [1391, 4, false],
    [1392, 4, false],
    [1392.01, 4, true],
    [1393, 4, true],
    [2000, 6, false],
    [1500, 3, true],
    [0, 1, false],
    [3000, null, null],
    [1000, null, false],
    [null, 3, null],
    [null, null, null],
    [3000, 0, null],
    [3000, -1, null],
    [3000, 2.5, null],
    [-100, 3, null],
    [Number.NaN, 3, null],
    [Number.POSITIVE_INFINITY, 3, null],
    [3000, Number.NaN, null],
    [3000, Number.POSITIVE_INFINITY, null],
  ])(
      "BWE-FACT-PGK - Income %s, household size %s produces %s",
      (income, householdSize, expected) => {
        const facts = getFacts({
          familyOrCaregiverMonthlyIncome: income,
          familyOrCaregiverHouseholdSize: householdSize,
        });

        expect(
            facts.familyOrCaregiverIncomeExceedsPgk
        ).toBe(expected);
      }
  );

  test("BWE-FACT-001 - Supporting income is assessed for co-residence", () => {
    const facts = getFacts({
      livesWithFamilyOrCaregiver: true,
      dependsOnFamilyOrCaregiver: false,
    });

    expect(facts.livesWithFamilyOrCaregiver).toBe(true);
    expect(facts.dependsOnFamilyOrCaregiver).toBe(false);
    expect(facts.familyOrCaregiverIncomeExceedsPgk).toBe(true);
  });

  test("BWE-FACT-002 - Supporting income is assessed for dependency", () => {
    const facts = getFacts({
      livesWithFamilyOrCaregiver: false,
      dependsOnFamilyOrCaregiver: true,
    });

    expect(facts.livesWithFamilyOrCaregiver).toBe(false);
    expect(facts.dependsOnFamilyOrCaregiver).toBe(true);
    expect(facts.familyOrCaregiverIncomeExceedsPgk).toBe(true);
  });

  test("BWE-FACT-003 - Supporting income is not assessed without family support", () => {
    const facts = getFacts({
      livesWithFamilyOrCaregiver: false,
      dependsOnFamilyOrCaregiver: false,
    });

    expect(facts.familyOrCaregiverIncomeExceedsPgk).toBeNull();
  });

  test("BWE-FACT-004 - Supporting income is not assessed when applicant has children", () => {
    const facts = getFacts({
      hasChildren: true,
    });

    expect(facts.hasChildren).toBe(true);
    expect(facts.familyOrCaregiverIncomeExceedsPgk).toBeNull();
  });

  test("BWE-FACT-005 - Supporting income is not assessed when children status is unknown", () => {
    const facts = getFacts({
      hasChildren: null,
    });

    expect(facts.hasChildren).toBeNull();
    expect(facts.familyOrCaregiverIncomeExceedsPgk).toBeNull();
  });

  test("BWE-FACT-006 - Unknown support status remains unresolved", () => {
    const facts = getFacts({
      livesWithFamilyOrCaregiver: null,
      dependsOnFamilyOrCaregiver: false,
    });

    expect(facts.familyOrCaregiverIncomeExceedsPgk).toBeNull();
  });

  test("BWE-FACT-007 - Supporting income does not replace applicant household income", () => {
    const facts = getFacts({
      familyOrCaregiverMonthlyIncome: 6000,
      familyOrCaregiverHouseholdSize: 3,
    });

    expect(facts.monthlyHouseholdIncome).toBe(1000);
    expect(facts.householdSize).toBe(1);
    expect(facts.perCapitaHouseholdIncome).toBe(1000);
    expect(facts.familyOrCaregiverIncomeExceedsPgk).toBe(true);
  });

  // Children information
  test("BWE-FACT-008 - Questionnaire confirms absence of children", () => {
    const facts = getFacts({
      hasChildren: false,
    });

    expect(facts.hasChildren).toBe(false);
  });

  test("BWE-FACT-009 - Questionnaire identifies children outside household", () => {
    const facts = getFacts({
      hasChildren: true,
    });

    expect(facts.hasChildren).toBe(true);
  });

  test("BWE-FACT-010 - Recorded child conflicts with questionnaire declaration", () => {
    const facts = getFacts(
        {
          hasChildren: false,
        },
        {
          householdMembers: [
            createHouseholdMember(),
          ],
        }
    );

    expect(facts.hasChildren).toBeNull();
    expect(facts.familyOrCaregiverIncomeExceedsPgk).toBeNull();
  });

  test("BWE-FACT-011 - Complete household does not establish absence of children", () => {
    const facts = getFacts({
      hasChildren: null,
    });

    expect(facts.hasChildren).toBeNull();
  });

  // Institution status reconciliation
  test.each<[boolean | null, boolean | null, boolean | null]>([
    [false, false, false],
    [true, false, null],
    [false, true, null],
    [null, false, false],
    [false, null, false],
    [null, null, null],
  ])(
      "BWE-FACT-RESIDENCE - Profile %s and questionnaire %s produce exclusion %s",
      (recorded, declared, expected) => {
        const facts = getFacts(
            {
              isInInstitution: declared,
            },
            {
              livingArrangement: createLivingArrangement({
                is_in_institution: recorded,
              }),
            }
        );

        expect(
            facts.residesInExcludedInstitution
        ).toBe(expected);
      }
  );

  // Institution exclusion conditions
  test.each<[
        string | null,
        boolean | null,
        boolean | null,
        boolean | null
  ]>([
    ["jkm_institution", null, null, true],
    ["other", null, null, false],
    [null, null, null, null],
    ["day_care_centre", true, true, true],
    ["day_care_centre", true, false, false],
    ["day_care_centre", false, true, false],
    ["day_care_centre", false, false, false],
    ["day_care_centre", true, null, null],
    ["day_care_centre", null, true, null],
    ["day_care_centre", false, null, false],
    ["day_care_centre", null, false, false],
    ["day_care_centre", null, null, null],
    ["residential_care_centre", true, true, true],
    ["residential_care_centre", true, false, false],
    ["residential_care_centre", false, true, false],
    ["residential_care_centre", null, null, null],
  ])(
      "BWE-FACT-INSTITUTION - Type %s, grant %s, free services %s produces %s",
      (institutionType, grant, freeServices, expected) => {
        const facts = getFacts({
          isInInstitution: true,
          institutionType:
              institutionType as BweInput["institutionType"],
          careCentreReceivesRationGrant: grant,
          careCentreProvidesFreeServices: freeServices,
        });

        expect(
            facts.residesInExcludedInstitution
        ).toBe(expected);
      }
  );

  test("BWE-FACT-012 - Conflicting institution types remain unresolved", () => {
    const facts = getFacts(
        {
          isInInstitution: true,
          institutionType: "other",
        },
        {
          livingArrangement: createLivingArrangement({
            is_in_institution: true,
            institution_type: "jkm_institution",
          }),
        }
    );

    expect(facts.residesInJkmInstitution).toBeNull();
    expect(facts.residesInExcludedInstitution).toBeNull();
  });

  test("BWE-FACT-013 - Conflicting ration grant declarations remain unresolved", () => {
    const facts = getFacts(
        {
          isInInstitution: true,
          institutionType: "day_care_centre",
          careCentreReceivesRationGrant: false,
          careCentreProvidesFreeServices: true,
        },
        {
          livingArrangement: createLivingArrangement({
            is_in_institution: true,
            institution_type: "day_care_centre",
            receives_ration_grant: true,
            receives_free_services: true,
          }),
        }
    );

    expect(facts.residesInExcludedCareCentre).toBeNull();
    expect(facts.residesInExcludedInstitution).toBeNull();
  });

  test("BWE-FACT-014 - Conflicting free service declarations remain unresolved", () => {
    const facts = getFacts(
        {
          isInInstitution: true,
          institutionType: "residential_care_centre",
          careCentreReceivesRationGrant: true,
          careCentreProvidesFreeServices: false,
        },
        {
          livingArrangement: createLivingArrangement({
            is_in_institution: true,
            institution_type: "residential_care_centre",
            receives_ration_grant: true,
            receives_free_services: true,
          }),
        }
    );

    expect(facts.residesInExcludedCareCentre).toBeNull();
    expect(facts.residesInExcludedInstitution).toBeNull();
  });

  test("BWE-FACT-015 - Stale institution details are ignored outside an institution", () => {
    const facts = getFacts({
      isInInstitution: false,
      institutionType: "jkm_institution",
      careCentreReceivesRationGrant: true,
      careCentreProvidesFreeServices: true,
    });

    expect(facts.residesInJkmInstitution).toBe(false);
    expect(facts.residesInExcludedCareCentre).toBe(false);
    expect(facts.residesInExcludedInstitution).toBe(false);
  });

  test("BWE-FACT-016 - Stale institution type does not resolve unknown residence", () => {
    const facts = getFacts({
      isInInstitution: null,
      institutionType: "other",
    });

    expect(facts.residesInExcludedInstitution).toBeNull();
  });

  // Family and caregiver reconciliation
  test("BWE-FACT-017 - Conflicting family co-residence remains unresolved", () => {
    const facts = getFacts(
        {
          livesWithFamilyOrCaregiver: false,
        },
        {
          livingArrangement: createLivingArrangement({
            lives_with_family: true,
          }),
        }
    );

    expect(facts.livesWithFamilyOrCaregiver).toBeNull();
    expect(facts.familyOrCaregiverIncomeExceedsPgk).toBeNull();
  });

  test("BWE-FACT-018 - Not living with family does not exclude caregiver co-residence", () => {
    const facts = getFacts(
        {
          livesWithFamilyOrCaregiver: true,
        },
        {
          livingArrangement: createLivingArrangement({
            lives_with_family: false,
          }),
        }
    );

    expect(facts.livesWithFamilyOrCaregiver).toBe(true);
  });

  test("BWE-FACT-019 - Conflicting dependency declarations remain unresolved", () => {
    const facts = getFacts(
        {
          livesWithFamilyOrCaregiver: false,
          dependsOnFamilyOrCaregiver: false,
        },
        {
          livingArrangement: createLivingArrangement({
            depends_on_family: true,
            depends_on_caregiver: false,
          }),
        }
    );

    expect(facts.dependsOnFamilyOrCaregiver).toBeNull();
    expect(facts.familyOrCaregiverIncomeExceedsPgk).toBeNull();
  });

  test("BWE-FACT-020 - Confirmed co-residence satisfies support despite unknown dependency", () => {
    const facts = getFacts({
      livesWithFamilyOrCaregiver: true,
      dependsOnFamilyOrCaregiver: null,
    });

    expect(facts.familyOrCaregiverIncomeExceedsPgk).toBe(true);
  });

  // Final application assessment
  test("BWE-FACT-021 - Final application overrides recorded institution residence", () => {
    const facts = getFacts(
        {
          assessmentSource: "application",
          isInInstitution: false,
        },
        {
          livingArrangement: createLivingArrangement({
            is_in_institution: true,
            institution_type: "jkm_institution",
          }),
        }
    );

    expect(facts.residesInExcludedInstitution).toBe(false);
  });

  test("BWE-FACT-022 - Final application preserves unknown institution residence", () => {
    const facts = getFacts(
        {
          assessmentSource: "application",
          isInInstitution: null,
        },
        {
          livingArrangement: createLivingArrangement({
            is_in_institution: false,
          }),
        }
    );

    expect(facts.residesInExcludedInstitution).toBeNull();
  });

  test("BWE-FACT-023 - Final application overrides recorded institution type", () => {
    const facts = getFacts(
        {
          assessmentSource: "application",
          isInInstitution: true,
          institutionType: "other",
        },
        {
          livingArrangement: createLivingArrangement({
            is_in_institution: true,
            institution_type: "jkm_institution",
          }),
        }
    );

    expect(facts.residesInExcludedInstitution).toBe(false);
  });

  test("BWE-FACT-024 - Final application overrides recorded care centre information", () => {
    const facts = getFacts(
        {
          assessmentSource: "application",
          isInInstitution: true,
          institutionType: "day_care_centre",
          careCentreReceivesRationGrant: true,
          careCentreProvidesFreeServices: false,
        },
        {
          livingArrangement: createLivingArrangement({
            is_in_institution: true,
            institution_type: "day_care_centre",
            receives_ration_grant: true,
            receives_free_services: true,
          }),
        }
    );

    expect(facts.residesInExcludedCareCentre).toBe(false);
    expect(facts.residesInExcludedInstitution).toBe(false);
  });

  test("BWE-FACT-025 - Final application overrides recorded family support", () => {
    const facts = getFacts(
        {
          assessmentSource: "application",
          livesWithFamilyOrCaregiver: false,
          dependsOnFamilyOrCaregiver: false,
        },
        {
          livingArrangement: createLivingArrangement({
            lives_with_family: true,
            depends_on_family: true,
          }),
        }
    );

    expect(facts.livesWithFamilyOrCaregiver).toBe(false);
    expect(facts.dependsOnFamilyOrCaregiver).toBe(false);
    expect(facts.familyOrCaregiverIncomeExceedsPgk).toBeNull();
  });

  test("BWE-FACT-026 - Final application preserves unknown family support", () => {
    const facts = getFacts(
        {
          assessmentSource: "application",
          livesWithFamilyOrCaregiver: null,
          dependsOnFamilyOrCaregiver: null,
        },
        {
          livingArrangement: createLivingArrangement({
            lives_with_family: true,
            depends_on_family: true,
          }),
        }
    );

    expect(facts.livesWithFamilyOrCaregiver).toBeNull();
    expect(facts.dependsOnFamilyOrCaregiver).toBeNull();
    expect(facts.familyOrCaregiverIncomeExceedsPgk).toBeNull();
  });
});
