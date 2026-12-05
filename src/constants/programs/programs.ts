import { ELIGIBILITY_PROGRAM_CODES } from "../../services/eligibility/eligibility";

// Supported program codes stored in the database
export const SUPPORTED_DATABASE_PROGRAM_CODES =
    ELIGIBILITY_PROGRAM_CODES.map(
        (code) => code.toLowerCase()
    );
