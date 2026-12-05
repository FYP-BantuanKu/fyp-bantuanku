import { supabase } from "../../lib/supabase";
import { SUPPORTED_DATABASE_PROGRAM_CODES } from "../../constants/programs/programs";
import {
  ELIGIBILITY_PROGRAM_CODES,
  type SupportedProgramCode
} from "../eligibility/eligibility";
import type { AidProgram } from "../../types/programs";

// Database program record
interface AidProgramRow {
  id: string;
  code: string;
  name: string;
  agency: string;
  category: string | null;
  description: string | null;
  benefits: string | null;
  application_method: string | null;
  official_url: string | null;
  is_active: boolean;
  last_reviewed_at: string | null;
}

// Check whether a program is supported
const isSupportedProgramCode = (
    code: string
): code is SupportedProgramCode => {
  return ELIGIBILITY_PROGRAM_CODES.some(
      (programCode) => programCode === code
  );
};

// Map database record to program information
const mapAidProgram = (
    row: AidProgramRow
): AidProgram => {
  const code = row.code.toUpperCase();

  if (!isSupportedProgramCode(code)) {
    throw new Error("Unsupported aid program.");
  }

  return {
    id: row.id,
    code,
    name: row.name,
    agency: row.agency,
    category: row.category,
    description: row.description,
    benefits: row.benefits,
    applicationMethod: row.application_method,
    officialUrl: row.official_url,
    isActive: row.is_active,
    lastReviewedAt: row.last_reviewed_at
  };
};

// Retrieve active supported programs
export const getAidPrograms = async (): Promise<AidProgram[]> => {
  const { data, error } = await supabase
      .from("aid_programs")
      .select(`
        id,
        code,
        name,
        agency,
        category,
        description,
        benefits,
        application_method,
        official_url,
        is_active,
        last_reviewed_at
      `)
      .eq("is_active", true)
      .in("code", SUPPORTED_DATABASE_PROGRAM_CODES)
      .order("name", { ascending: true });

  if (error) {
    throw error;
  }

  return (data ?? []).map(mapAidProgram);
};

// Retrieve an active program by code
export const getAidProgramByCode = async (
    programCode: SupportedProgramCode
): Promise<AidProgram | null> => {
  const { data, error } = await supabase
      .from("aid_programs")
      .select(`
        id,
        code,
        name,
        agency,
        category,
        description,
        benefits,
        application_method,
        official_url,
        is_active,
        last_reviewed_at
      `)
      .eq("code", programCode.toLowerCase())
      .eq("is_active", true)
      .maybeSingle();

  if (error) {
    throw error;
  }

  return data ? mapAidProgram(data) : null;
};
