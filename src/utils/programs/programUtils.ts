import type {
  AidProgram,
  ProgramEligibilityStatus,
  ProgramSortOption
} from "../../types/programs";

import type { ProgramEligibilityCheck } from "../../services/eligibility/eligibility";

// Program information prepared for display
export type ProgramDisplayItem = {
  program: AidProgram;
  description: string;
  category: string;
  benefitSummary: string;
  status: ProgramEligibilityStatus;
  searchKeywords: string[];
};

// Eligibility relevance priority
const relevancePriority: Record<ProgramEligibilityStatus, number> = {
  potentially_eligible: 0,
  insufficient_information: 1,
  manual_verification: 2,
  not_assessed: 3,
  assessment_failed: 4,
  potentially_ineligible: 5,
};

// Normalize searchable text
const normalizeSearchText = (value: string): string => {
  return value
      .normalize("NFKC")
      .toLowerCase()
      .replace(/(\d),(?=\d{3}\b)/g, "$1")
      .replace(/\brm\s+(?=\d)/g, "rm")
      .trim()
      .replace(/\s+/g, " ");
};

// Resolve program eligibility status
export const getProgramEligibilityStatus = (
    check: ProgramEligibilityCheck | null | undefined
): ProgramEligibilityStatus => {
  if (!check) {
    return "not_assessed";
  }

  if (check.error || !check.assessment) {
    return "assessment_failed";
  }

  return check.assessment.result.status;
};

// Filter programs by search query
// Can search by:
// - Program code
// - Program name
// - Government agency
// - Original DB category
// - Original DB description
// - Original DB benefits
// - Localized description
// - Localized category
// - Localized benefit summary
export const filterPrograms = (
    programs: ProgramDisplayItem[],
    query: string
): ProgramDisplayItem[] => {
  const normalizedQuery = normalizeSearchText(query);

  if (!normalizedQuery) {
    return [...programs];
  }

  const searchTerms = normalizedQuery.split(" ");

  return programs.filter((item) => {
    const searchableText = normalizeSearchText(
        [
          item.program.code,
          item.program.name,
          item.program.agency,
          item.program.category,
          item.program.description,
          item.program.benefits,
          item.description,
          item.category,
          item.benefitSummary,
          ...item.searchKeywords,
        ]
            .filter(Boolean)
            .join(" ")
    );

    return searchTerms.every(
        (term) => searchableText.includes(term)
    );
  });
};

// Sort programs without modifying the original list
export const sortPrograms = (
    programs: ProgramDisplayItem[],
    sortOption: ProgramSortOption,
    locale: string = "en"
): ProgramDisplayItem[] => {
  return [...programs].sort((first, second) => {
    const nameComparison = first.program.name.localeCompare(
        second.program.name,
        locale,
        { sensitivity: "base" }
    );

    switch (sortOption) {
      case "name_asc":
        return nameComparison;

      case "name_desc":
        return -nameComparison;

      case "relevance":
      default:
        return (
            relevancePriority[first.status] -
            relevancePriority[second.status]
        ) || nameComparison;
    }
  });
};

// Apply search and sorting
export const getVisiblePrograms = (
    programs: ProgramDisplayItem[],
    query: string,
    sortOption: ProgramSortOption,
    locale: string = "en"
): ProgramDisplayItem[] => {
  return sortPrograms(
      filterPrograms(programs, query),
      sortOption,
      locale
  );
};
