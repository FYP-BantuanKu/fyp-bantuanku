import en from "../../src/i18n/locales/en";
import ms from "../../src/i18n/locales/ms";
import zh from "../../src/i18n/locales/zh";

// Supported program translations
const translations = [
  { language: "en", programs: en.translation.programs },
  { language: "ms", programs: ms.translation.programs },
  { language: "zh", programs: zh.translation.programs },
];

// Retrieve nested translation keys
const getTranslationKeys = (
    value: unknown,
    prefix = ""
): string[] => {
  if (
      value === null ||
      typeof value !== "object" ||
      Array.isArray(value)
  ) {
    return [prefix];
  }

  return Object.entries(value)
      .flatMap(([key, item]) =>
          getTranslationKeys(
              item,
              prefix ? `${prefix}.${key}` : key
          )
      )
      .sort();
};

// Check whether translation values are populated
const hasValidTranslations = (
    value: unknown
): boolean => {
  if (typeof value === "string") {
    return value.trim().length > 0;
  }

  if (Array.isArray(value)) {
    return (
        value.length > 0 &&
        value.every(hasValidTranslations)
    );
  }

  if (value !== null && typeof value === "object") {
    return (
        Object.keys(value).length > 0 &&
        Object.values(value).every(hasValidTranslations)
    );
  }

  return false;
};

describe("Program translations", () => {
  const englishPrograms = en.translation.programs;

  describe.each(translations)(
      "$language translations",
      ({ programs }) => {
        it("contains all required translation keys", () => {
          expect(
              getTranslationKeys(programs)
          ).toEqual(
              getTranslationKeys(englishPrograms)
          );
        });

        it("contains no empty translation values", () => {
          expect(
              hasValidTranslations(programs)
          ).toBe(true);
        });

        it("does not contain hardcoded program content", () => {
          expect(programs).not.toHaveProperty("content");
        });
      }
  );
});
