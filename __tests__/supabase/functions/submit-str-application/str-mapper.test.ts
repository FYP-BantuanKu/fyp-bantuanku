import {
  mapToStrApplication,
} from "../../../../supabase/functions/submit-str-application/str-mapper";

import type {
  StrMapperInput,
} from "../../../../supabase/functions/submit-str-application/str-mapper";

import {
  HttpError,
} from "../../../../supabase/functions/_shared/response";

// Create a valid STR mapper input
function createInput(
    overrides: Partial<StrMapperInput> = {}
): StrMapperInput {
  return {
    applicationId: "11111111-1111-4111-8111-111111111111",
    applicationYear: 2027,

    profile: {
      full_name: "Test Applicant",
      identification_no: "000101000000",
      date_of_birth: "2000-01-01",
      gender: "female",
      citizenship: "malaysian",
      marital_status: "single",
      mobile_phone: "0120000000",
      home_phone: null,
      email: "applicant@example.com",
      occupation: "Student",
      employment_status: null,
      is_student: true,
      study_mode: "full_time",
      institution_type: null,
    },

    address: {
      address_line_1: "Test Address",
      address_line_2: null,
      postcode: "50000",
      city: "Kuala Lumpur",
      state_territory: "Kuala Lumpur",
      country_code: "MY",
    },

    financialProfile: {
      monthly_personal_income: 0,
      monthly_household_income: 1500,
      income_source: null,
    },

    householdMembers: [],

    supportingDocuments: [],

    ...overrides,
  };
}

// Create a household member
function createHouseholdMember(
    overrides: Record<string, unknown> = {}
): Record<string, unknown> {
  return {
    full_name: "Test Household Member",
    identification_no: "700101-00-0000",
    relationship: "parent",
    date_of_birth: "1970-01-01",
    gender: "female",
    citizenship: "malaysian",
    is_dependent: false,
    employment_status: null,
    occupation: null,
    monthly_income: 1500,
    is_student: false,
    study_mode: null,
    institution_type: null,
    is_oku: false,
    oku_registered: false,

    ...overrides,
  };
}

describe("STR mapper identification number regression", () => {
  test("STR-M01: normalizes formatted applicant MyKad", () => {
    const input = createInput();

    input.profile.identification_no = "000101-00-0000";

    const result = mapToStrApplication(input);

    expect(
        result.applicationData.applicant.identificationNo
    ).toBe("000101000000");

    // Original profile data must remain unchanged
    expect(
        input.profile.identification_no
    ).toBe("000101-00-0000");
  });

  test("STR-M02: preserves unformatted applicant MyKad", () => {
    const input = createInput();

    const result = mapToStrApplication(input);

    expect(
        result.applicationData.applicant.identificationNo
    ).toBe("000101000000");
  });

  test("STR-M03: normalizes formatted household member MyKad", () => {
    const input = createInput({
      householdMembers: [
        createHouseholdMember(),
      ],
    });

    const result = mapToStrApplication(input);

    expect(
        result.applicationData.household.members[0]
            .identificationNo
    ).toBe("700101000000");

    // Original household data must remain unchanged
    expect(
        input.householdMembers[0].identification_no
    ).toBe("700101-00-0000");
  });

  test("STR-M04: normalizes multiple household members", () => {
    const input = createInput({
      householdMembers: [
        createHouseholdMember({
          identification_no: "700101-00-0000",
        }),
        createHouseholdMember({
          identification_no: "750101000001",
        }),
        createHouseholdMember({
          identification_no: "050101-00-0002",
          relationship: "sibling",
        }),
      ],
    });

    const result = mapToStrApplication(input);

    expect(
        result.applicationData.household.members.map(
            (member) => member.identificationNo
        )
    ).toEqual([
      "700101000000",
      "750101000001",
      "050101000002",
    ]);
  });

  test("STR-M05: preserves missing household identification as null", () => {
    const input = createInput({
      householdMembers: [
        createHouseholdMember({
          identification_no: null,
        }),
      ],
    });

    const result = mapToStrApplication(input);

    expect(
        result.applicationData.household.members[0]
            .identificationNo
    ).toBeNull();
  });

  test("STR-M06: preserves non-Malaysian identification format", () => {
    const input = createInput({
      householdMembers: [
        createHouseholdMember({
          identification_no: "AB-123456",
          citizenship: "non_malaysian",
        }),
      ],
    });

    const result = mapToStrApplication(input);

    expect(
        result.applicationData.household.members[0]
            .identificationNo
    ).toBe("AB-123456");
  });

  test("STR-M07: rejects missing applicant identification", () => {
    const input = createInput();

    input.profile.identification_no = null;

    expect(() =>
        mapToStrApplication(input)
    ).toThrow(HttpError);

    expect(() =>
        mapToStrApplication(input)
    ).toThrow(
        "Applicant identification number is required"
    );

    expect(() =>
        mapToStrApplication(input)
    ).toThrow(
        expect.objectContaining({
          status: 422,
        })
    );
  });

  test("STR-M08: rejects excessively long household identification", () => {
    const input = createInput({
      householdMembers: [
        createHouseholdMember({
          identification_no: "1234567890123",
        }),
      ],
    });

    expect(() =>
        mapToStrApplication(input)
    ).toThrow(HttpError);

    expect(() =>
        mapToStrApplication(input)
    ).toThrow(
        "Household member identification number must not exceed 12 characters"
    );

    expect(() =>
        mapToStrApplication(input)
    ).toThrow(
        expect.objectContaining({
          status: 422,
        })
    );
  });
});

describe("STR mapper supporting document regression", () => {
  test("STR-M09: preserves supporting document metadata during identification normalization", () => {
    const input = createInput({
      householdMembers: [
        createHouseholdMember(),
      ],

      supportingDocuments: [
        {
          requirementType: "income_proof",
          document: {
            id: "22222222-2222-4222-8222-222222222222",
            document_type: "income_proof",
            original_filename: "test-income-proof.pdf",
            mime_type: "application/pdf",
            file_size_bytes: 102400,
            issued_at: "2026-12-01",
            expires_at: null,
            storage_path: "private/test-income-proof.pdf",
          },
        },
      ],
    });

    const result = mapToStrApplication(input);

    expect(
        result.applicationData.household.members[0]
            .identificationNo
    ).toBe("700101000000");

    expect(
        result.applicationData.supportingDocuments
    ).toEqual([
      {
        documentId: "22222222-2222-4222-8222-222222222222",
        requirementType: "income_proof",
        documentType: "income_proof",
        originalFilename: "test-income-proof.pdf",
        mimeType: "application/pdf",
        fileSizeBytes: 102400,
        issuedAt: "2026-12-01",
        expiresAt: null,
      },
    ]);

    // Private storage paths must not be exposed
    expect(
        JSON.stringify(result)
    ).not.toContain("private/test-income-proof.pdf");
  });

  test("STR-M10: returns an empty array when no supporting documents exist", () => {
    const input = createInput({
      supportingDocuments: undefined,
    });

    const result = mapToStrApplication(input);

    expect(
        result.applicationData.supportingDocuments
    ).toEqual([]);
  });
});
