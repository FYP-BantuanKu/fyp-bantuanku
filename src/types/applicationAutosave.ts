export type ApplicationAutosaveStatus =
    | "idle"
    | "pending"
    | "saving"
    | "saved"
    | "error";

export type ApplicationAutosaveOptions<T> = {
  enabled: boolean;
  onSave: (value: T) => Promise<void>;
  isEqual: (previous: T, current: T) => boolean;
  debounceMs?: number;
};

export type ApplicationAutosaveResult<T> = {
  status: ApplicationAutosaveStatus;

  hasUnsavedChanges: boolean;
  isSaving: boolean;

  initialize: (value: T) => void;
  update: (value: T) => void;

  flush: () => Promise<boolean>;
  retry: () => Promise<boolean>;

  waitForPendingSave: () => Promise<void>;
};
