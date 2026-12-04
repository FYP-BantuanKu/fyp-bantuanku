import {
  mapNullableIdentificationNo,
  mapRequiredIdentificationNo,
} from "../../../../supabase/functions/_shared/validators";

import { HttpError } from "../../../../supabase/functions/_shared/response";

describe("mapNullableIdentificationNo", () => {
  test.each([
    ["000101-00-0000", "000101000000"],
    ["000101000000", "000101000000"],
    ["  000101-00-0000  ", "000101000000"],
    ["ABC123456", "ABC123456"],
    ["AB-123456", "AB-123456"],
    ["  ABC123456  ", "ABC123456"],
    ["123456789012", "123456789012"],
  ])("normalizes %s to %s", (input, expected) => {
    expect(
        mapNullableIdentificationNo(
            input,
            "Identification number"
        )
    ).toBe(expected);
  });

  test.each([
    null,
    undefined,
    "",
    "   ",
  ])("returns null for empty input: %p", (input) => {
    expect(
        mapNullableIdentificationNo(
            input,
            "Identification number"
        )
    ).toBeNull();
  });

  test.each([
    123456789012,
    true,
    {},
    [],
  ])("rejects non-string input: %p", (input) => {
    expect(() =>
        mapNullableIdentificationNo(
            input,
            "Identification number"
        )
    ).toThrow(HttpError);
  });

  test.each([
    "1234567890123",
    "000101-000-0000",
    "ABCDEFGHIJKLM",
  ])("rejects identification exceeding 12 characters: %s", (input) => {
    expect(() =>
        mapNullableIdentificationNo(
            input,
            "Identification number"
        )
    ).toThrow(
        "Identification number must not exceed 12 characters"
    );
  });
});

describe("mapRequiredIdentificationNo", () => {
  test.each([
    ["000101-00-0000", "000101000000"],
    ["000101000000", "000101000000"],
    ["ABC123456", "ABC123456"],
  ])("normalizes required identification: %s", (input, expected) => {
    expect(
        mapRequiredIdentificationNo(
            input,
            "Applicant identification number"
        )
    ).toBe(expected);
  });

  test.each([
    null,
    undefined,
    "",
    "   ",
  ])("rejects missing required identification: %p", (input) => {
    expect(() =>
        mapRequiredIdentificationNo(
            input,
            "Applicant identification number"
        )
    ).toThrow(
        "Applicant identification number is required"
    );
  });

  test("rejects invalid input type", () => {
    expect(() =>
        mapRequiredIdentificationNo(
            123456789012,
            "Applicant identification number"
        )
    ).toThrow(HttpError);
  });

  test("rejects identification exceeding maximum length", () => {
    expect(() =>
        mapRequiredIdentificationNo(
            "1234567890123",
            "Applicant identification number"
        )
    ).toThrow(
        "Applicant identification number must not exceed 12 characters"
    );
  });
});
