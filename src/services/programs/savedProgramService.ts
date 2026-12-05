import { supabase } from "../../lib/supabase";
import { getCurrentProfileId } from "../profile/profileService";
import type { SavedProgram } from "../../types/programs";

// Database saved program record
interface SavedProgramRow {
  id: string;
  profile_id: string;
  program_id: string;
  created_at: string;
}

// Map database record to saved program
const mapSavedProgram = (
    row: SavedProgramRow
): SavedProgram => ({
  id: row.id,
  profileId: row.profile_id,
  programId: row.program_id,
  createdAt: row.created_at,
});

// Retrieve the applicant's saved programs
export const getSavedPrograms =
    async (): Promise<SavedProgram[]> => {
      const profileId = await getCurrentProfileId();

      const { data, error } = await supabase
          .from("saved_programs")
          .select("id, profile_id, program_id, created_at")
          .eq("profile_id", profileId)
          .order("created_at", { ascending: false });

      if (error) {
        throw error;
      }

      return (data ?? []).map(mapSavedProgram);
    };

// Save a program
export const saveProgram =
    async (programId: string): Promise<SavedProgram> => {
      const profileId = await getCurrentProfileId();

      const { data, error } = await supabase
          .from("saved_programs")
          .insert({
            profile_id: profileId,
            program_id: programId,
          })
          .select("id, profile_id, program_id, created_at")
          .single();

      // Retrieve the existing bookmark if already saved
      if (error?.code === "23505") {
        const {
          data: existingProgram,
          error: existingError,
        } = await supabase
            .from("saved_programs")
            .select("id, profile_id, program_id, created_at")
            .eq("profile_id", profileId)
            .eq("program_id", programId)
            .single();

        if (existingError) {
          throw existingError;
        }

        if (!existingProgram) {
          throw new Error("Saved program not found.");
        }

        return mapSavedProgram(existingProgram);
      }

      if (error) {
        throw error;
      }

      if (!data) {
        throw new Error("Unable to save program.");
      }

      return mapSavedProgram(data);
    };

// Remove a saved program
export const removeSavedProgram =
    async (programId: string): Promise<void> => {
      const profileId = await getCurrentProfileId();

      const { error } = await supabase
          .from("saved_programs")
          .delete()
          .eq("profile_id", profileId)
          .eq("program_id", programId);

      if (error) {
        throw error;
      }
    };
