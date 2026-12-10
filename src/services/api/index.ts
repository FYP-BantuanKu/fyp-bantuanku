// Mock JKM API
export {
  getJkmEligibilityCriteria,
  getAllJkmEligibilityCriteria,
  getJkmProgramDetails,
} from "./jkmApi";

export type {
  JkmProgramCode,
  JkmEligibilityResponse,
  JkmAllEligibilityResponse,
} from "./jkmApi";

// Mock STR API
export {
  getStrEligibilityCriteria,
  getStrProgramDetails,
} from "./strApi";

export type {
  StrEligibilityApiResponse,
} from "./strApi";
