import type { SupportedLanguage } from "../../i18n/types";
import type { SupportedProgramCode } from "../eligibility/eligibility";
import type { ProgramDetails } from "../../types/programs";

import {
  getJkmProgramDetails,
  getStrProgramDetails,
} from "../api";

import {
  getOrFetchProgramDetails,
} from "./programDetailsCache";

export interface ProgramDetailsOptions {
  forceRefresh?: boolean;
}

// Retrieve localized details from the corresponding government portal
export function getProgramDetails(
    programCode: SupportedProgramCode,
    language: SupportedLanguage,
    options: ProgramDetailsOptions = {}
): Promise<ProgramDetails> {
  return getOrFetchProgramDetails(
      programCode,
      language,
      () => {
        if (programCode === "STR") {
          return getStrProgramDetails(language);
        }

        return getJkmProgramDetails(
            programCode,
            language
        );
      },
      options.forceRefresh ?? false
  );
}
