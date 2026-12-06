export type ProgramReminder = {
  id: string;
  profileId: string;
  programId: string;
  title: string;
  reminderAt: string;
  createdAt: string
};

export type CreateProgramReminderInput = {
  programId: string;
  programName: string;
  reminderAt: string;
};
