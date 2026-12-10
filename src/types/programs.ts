import type { SupportedProgramCode } from "../services/eligibility/eligibility";
import type { EligibilityStatus } from "./eligibility";
import type { SupportedLanguage } from "../i18n/types";

// Government assistance program catalogue entry
export interface AidProgram {
  id: string;
  code: SupportedProgramCode;
  name: string;
  agency: string;
  category: string | null;
  isActive: boolean;
}

// Eligibility status displayed on program cards
export type ProgramEligibilityStatus =
    | EligibilityStatus
    | "not_assessed"
    | "assessment_failed";

// Available program sorting options
export type ProgramSortOption =
    | "relevance"
    | "name_asc"
    | "name_desc";

// User's saved program
export interface SavedProgram {
  id: string;
  profileId: string;
  programId: string;
  createdAt: string;
}

// User-facing program information
export interface ProgramContent {
  description: string;
  benefitSummary: string;
  eligibilityRequirements: string[];
  benefits: string[];
  requiredDocuments: string[];
  applicationProcedures: string[];
  applicationPeriod: string;
  notes: string[];
}

// Official program reference
export interface ProgramSource {
  name: string;
  url: string;
}

// Localized program information retrieved from a government portal
export interface ProgramDetails {
  programCode: SupportedProgramCode;
  language: SupportedLanguage;
  schemeYear?: number;
  officialUrl: string;
  lastReviewedAt: string | null;
  updatedAt: string;
  content: ProgramContent;
  sources: ProgramSource[];
}
