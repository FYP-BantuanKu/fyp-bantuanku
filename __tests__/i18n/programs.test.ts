import en from "../../src/i18n/locales/en";
import ms from "../../src/i18n/locales/ms";
import zh from "../../src/i18n/locales/zh";
import { PROGRAM_SOURCES } from "../../src/constants/programs/programSource";
import type { ProgramContentMap } from "../../src/types/programs";

// Supported program codes
const programCodes = [
  "BA",
  "BAT",
  "BPT",
  "BWE",
  "STR"
] as const;

// Supported program translations
const translations = [
  { language: "en", programs: en.translation.programs },
  { language: "ms", programs: ms.translation.programs },
  { language: "zh", programs: zh.translation.programs }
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
        it("contains all supported programs", () => {
          expect(
              Object.keys(programs.content).sort()
          ).toEqual([...programCodes].sort());
        });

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

        it.each(programCodes)(
            "contains complete content for %s",
            (programCode) => {
              const content: ProgramContentMap =
                  programs.content;

              const program = content[programCode];
              const englishProgram =
                  englishPrograms.content[programCode];

              expect(program.description.trim())
                  .not.toBe("");

              expect(program.benefitSummary.trim())
                  .not.toBe("");

              expect(program.applicationPeriod.trim())
                  .not.toBe("");

              expect(program.eligibilityRequirements)
                  .toHaveLength(
                      englishProgram.eligibilityRequirements.length
                  );

              expect(program.benefits)
                  .toHaveLength(
                      englishProgram.benefits.length
                  );

              expect(program.requiredDocuments)
                  .toHaveLength(
                      englishProgram.requiredDocuments.length
                  );

              expect(program.applicationProcedures)
                  .toHaveLength(
                      englishProgram.applicationProcedures.length
                  );

              expect(program.notes)
                  .toHaveLength(
                      englishProgram.notes.length
                  );
            }
        );
      }
  );
});

describe("Program reference sources", () => {
  it("contains sources for all supported programs", () => {
    expect(
        Object.keys(PROGRAM_SOURCES).sort()
    ).toEqual([...programCodes].sort());
  });

  it.each(programCodes)(
      "contains valid reference sources for %s",
      (programCode) => {
        const sources = PROGRAM_SOURCES[programCode];

        expect(sources.length).toBeGreaterThan(0);

        sources.forEach((source) => {
          expect(source.name.trim()).not.toBe("");

          expect(source.url).toMatch(/^https:\/\//);
        });
      }
  );
});
