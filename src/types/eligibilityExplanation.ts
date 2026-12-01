import type { EligibilityStatus } from "./eligibility";
import type { SupportedProgramCode } from "../services/eligibility/eligibility";

// Information required to generate an eligibility explanation
export interface EligibilityExplanationRequest {
  programCode: SupportedProgramCode;
  status: EligibilityStatus;
  matchedRules: string[];
  matchedConditions: string[];
  unmetConditions: string[];
  missingInformation: string[];
  manualVerification: string[];
}

// Human-readable eligibility explanation
export interface EligibilityExplanation {
  explanation: string;
  nextSteps: string[];
  source: "ai" | "fallback";
}

// Edge Function response
export interface EligibilityExplanationResponse {
  success: boolean;
  message: string;
  data?: EligibilityExplanation;
}
