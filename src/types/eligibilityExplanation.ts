import type { EligibilityStatus } from "./eligibility";

import type {
  SupportedProgramCode,
} from "../services/eligibility/eligibility";

import type { SupportedLanguage } from "../i18n/types";

export interface EligibilityExplanationRequest {
  programCode: SupportedProgramCode;
  status: EligibilityStatus;
  language: SupportedLanguage;
  matchedRules: string[];
  matchedConditions: string[];
  unmetConditions: string[];
  missingInformation: string[];
  manualVerification: string[];
}

export interface EligibilityExplanation {
  explanation: string;
  nextSteps: string[];
  source: "ai" | "fallback";
}

export interface EligibilityExplanationResponse {
  success: boolean;
  message: string;
  data?: EligibilityExplanation;
}

export interface EligibilityExplanationResult {
  explanation: EligibilityExplanation;
  attempts: number;
  remainingAttempts: number;
  retryAvailableAt: number | null;
}

export interface EligibilityExplanationCacheEntry {
  explanation: EligibilityExplanation | null;
  attempts: number;
  retryAvailableAt: number | null;
  pending: Promise<EligibilityExplanationResult> | null;
}
