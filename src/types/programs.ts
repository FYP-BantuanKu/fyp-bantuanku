import type { SupportedProgramCode } from "../services/eligibility/eligibility";
import type { EligibilityStatus } from "./eligibility";

// Government assistance program
export interface AidProgram {
  id: string;
  code: SupportedProgramCode;
  name: string;
  agency: string;
  category: string | null;
  description: string | null;
  benefits: string | null;
  applicationMethod: string | null;
  officialUrl: string | null;
  isActive: boolean;
  lastReviewedAt: string | null;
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

// Localized content for supported programs
export type ProgramContentMap = Record<SupportedProgramCode, ProgramContent>;
