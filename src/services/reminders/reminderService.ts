import { supabase } from "../../lib/supabase";
import { getCurrentProfileId } from "../profile/profileService";
import type {
  CreateProgramReminderInput,
  ProgramReminder
} from "../../types/reminders";
import { MAX_REMINDER_DAYS } from "../../constants/reminders/reminders";
import { isValidReminderDateTime } from "../../utils/reminders/reminderUtils";

// Database reminder record
interface ProgramReminderRow {
  id: string;
  profile_id: string;
  program_id: string;
  title: string;
  reminder_at: string;
  created_at: string;
}

// Duplicate program reminder error
export class DuplicateProgramReminderError extends Error {
  constructor() {
    super("An upcoming reminder already exists for this program.");
    this.name = "DuplicateProgramReminderError";
  }
}

// Validate the reminder date and time
const validateReminderDateTime = (
    reminderDateTime: Date
): void => {
  if (!isValidReminderDateTime(reminderDateTime)) {
    throw new Error(
        `Reminder date and time must be in the future and within ${MAX_REMINDER_DAYS} calendar days.`
    );
  }
};

// Map database record to program reminder
const mapProgramReminder = (
    row: ProgramReminderRow
): ProgramReminder => {
  return {
    id: row.id,
    profileId: row.profile_id,
    programId: row.program_id,
    title: row.title,
    reminderAt: row.reminder_at,
    createdAt: row.created_at
  };
};

// Retrieve upcoming personal program reminders
export const getProgramReminders = async (
    userId: string
): Promise<ProgramReminder[]> => {
  const profileId = await getCurrentProfileId(userId);

  const { data, error } = await supabase
      .from("reminders")
      .select(`
        id,
        profile_id,
        program_id,
        title,
        reminder_at,
        created_at
      `)
      .eq("profile_id", profileId)
      .not("program_id", "is", null)
      .is("application_id", null)
      .eq("is_completed", false)
      .gt("reminder_at", new Date().toISOString())
      .order("reminder_at", { ascending: true });

  if (error) {
    throw error;
  }

  return (data ?? []).map(mapProgramReminder);
};

// Create a personal program reminder
export const createProgramReminder = async (
    input: CreateProgramReminderInput,
    userId: string
): Promise<ProgramReminder> => {
  const programName = input.programName.trim();
  const reminderDateTime = new Date(input.reminderAt);

  if (!input.programId.trim() || !programName) {
    throw new Error("Program information is required.");
  }

  validateReminderDateTime(reminderDateTime);

  const profileId = await getCurrentProfileId(userId);

  // Remove expired reminders for the selected program
  const { error: cleanupError } = await supabase
      .from("reminders")
      .delete()
      .eq("profile_id", profileId)
      .eq("program_id", input.programId)
      .is("application_id", null)
      .eq("is_completed", false)
      .lte("reminder_at", new Date().toISOString());

  if (cleanupError) {
    throw cleanupError;
  }

  // Revalidate before insertion
  validateReminderDateTime(reminderDateTime);

  // Insert the program reminder
  const { data, error } = await supabase
      .from("reminders")
      .insert({
        profile_id: profileId,
        program_id: input.programId,
        application_id: null,
        title: programName,
        reminder_at: reminderDateTime.toISOString(),
        is_completed: false
      })
      .select(`
        id,
        profile_id,
        program_id,
        title,
        reminder_at,
        created_at
      `)
      .single();

  if (error?.code === "23505") {
    throw new DuplicateProgramReminderError();
  }

  if (error) {
    throw error;
  }

  if (!data) {
    throw new Error("Unable to create program reminder.");
  }

  return mapProgramReminder(data);
};

// Delete a personal program reminder
export const deleteProgramReminder = async (
    reminderId: string,
    userId: string
): Promise<void> => {
  const profileId = await getCurrentProfileId(userId);

  const { error } = await supabase
      .from("reminders")
      .delete()
      .eq("id", reminderId)
      .eq("profile_id", profileId)
      .not("program_id", "is", null)
      .is("application_id", null);

  if (error) {
    throw error;
  }
};
