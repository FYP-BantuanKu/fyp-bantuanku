import type { EligibilityStatus } from "./eligibility";

import type {
  SupportedProgramCode,
} from "../services/eligibility/eligibility";

import type { SupportedLanguage } from "../i18n/types";

export type EligibilityExplanationRateLimitReason =
    | "global_minute_limit"
    | "global_daily_limit"
    | "user_minute_limit"
    | "user_hourly_limit"
    | "user_daily_limit"
    | "rate_limiter_unavailable";

export interface EligibilityExplanationRateLimit {
  reason: EligibilityExplanationRateLimitReason;
  retryAfterSeconds: number;
  retryAvailableAt: string;
}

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
  rateLimit?: EligibilityExplanationRateLimit;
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
