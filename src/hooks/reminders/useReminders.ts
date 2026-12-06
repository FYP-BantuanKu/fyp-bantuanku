import {
  useCallback,
  useState,
} from "react";

import type {
  CreateProgramReminderInput,
  ProgramReminder,
} from "../../types/reminders";

import {
  createProgramReminder,
  deleteProgramReminder,
  DuplicateProgramReminderError,
  getProgramReminders,
} from "../../services/reminders/reminderService";

import {
  cancelReminderNotification,
  isReminderNotificationSupported,
  requestReminderPermissions,
  scheduleReminderNotification,
  syncReminderNotifications,
} from "../../services/reminders/reminderNotificationService";

import { useAsyncCollection } from "../common/useAsyncCollection";

export type ReminderMutationResult =
    | "created"
    | "cancelled"
    | "duplicate"
    | "permission_denied"
    | "unsupported"
    | "notification_failed"
    | "failed"
    | "ignored";

export type UseRemindersReturn = {
  reminders: ProgramReminder[];
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  notificationError: boolean;
  hasLoaded: boolean;
  getProgramReminder: (programId: string) => ProgramReminder | undefined;
  isReminderLoading: (programId: string) => boolean;
  refreshReminders: () => Promise<void>;
  setReminder: (
      input: CreateProgramReminderInput
  ) => Promise<ReminderMutationResult>;
  cancelReminder: (
      reminderId: string
  ) => Promise<ReminderMutationResult>;
};

// Check whether a reminder is upcoming
const isUpcomingReminder = (
    reminder: ProgramReminder
): boolean => {
  return Date.parse(reminder.reminderAt) > Date.now();
};

// Filter and sort upcoming reminders
const normalizeReminders = (
    reminders: ProgramReminder[]
): ProgramReminder[] => {
  return reminders
      .filter(isUpcomingReminder)
      .sort(
          (a, b) =>
              Date.parse(a.reminderAt) - Date.parse(b.reminderAt)
      );
};

// Retrieve an upcoming reminder for a program
const findProgramReminder = (
    reminders: ProgramReminder[],
    programId: string
): ProgramReminder | undefined => {
  return reminders.find(
      (reminder) =>
          reminder.programId === programId &&
          isUpcomingReminder(reminder)
  );
};

export function useReminders(
    userId: string
): UseRemindersReturn {
  const [notificationError, setNotificationError] = useState(false);

  // Retrieve reminders belonging to the authenticated user
  const fetchReminders = useCallback(
      async (): Promise<ProgramReminder[]> => {
        return await getProgramReminders(userId);
      },
      [userId]
  );

  // Synchronize reminder notifications
  const handleRemindersLoaded = useCallback(async (
      reminders: ProgramReminder[],
      isCurrentRequest: () => boolean
  ): Promise<void> => {
    if (!isCurrentRequest()) {
      return;
    }

    try {
      await syncReminderNotifications(reminders, userId);

      if (isCurrentRequest()) {
        setNotificationError(false);
      }
    } catch (error) {
      if (!isCurrentRequest()) {
        return;
      }

      setNotificationError(true);

      if (__DEV__) {
        console.error(
            "[REMINDERS] Notification sync failed:",
            error
        );
      }
    }
  }, [userId]);

  const {
    items: reminders,
    loading,
    refreshing,
    error,
    hasLoaded,
    getItems,
    updateItems,
    isItemLoading: isReminderLoading,
    canMutate,
    beginMutation,
    refreshItems: refreshReminders,
  } = useAsyncCollection<ProgramReminder>({
    fetchItems: fetchReminders,
    errorMessage: "Unable to load reminders.",
    allowConcurrentMutations: false,
    normalizeItems: normalizeReminders,
    onLoaded: handleRemindersLoaded,
  });

  // Retrieve an upcoming reminder for a program
  const getProgramReminder = useCallback((
      programId: string
  ): ProgramReminder | undefined => {
    return findProgramReminder(reminders, programId);
  }, [reminders]);

  // Create a program reminder
  const setReminder = useCallback(async (
      input: CreateProgramReminderInput
  ): Promise<ReminderMutationResult> => {
    const programId = input.programId;

    if (!canMutate(programId)) {
      return "ignored";
    }

    if (findProgramReminder(getItems(), programId)) {
      return "duplicate";
    }

    if (!isReminderNotificationSupported()) {
      return "unsupported";
    }

    const mutation = beginMutation(programId);

    if (!mutation) {
      return "ignored";
    }

    try {
      const permissionGranted = await requestReminderPermissions();

      if (!mutation.isCurrentLifecycle()) {
        return "ignored";
      }

      if (!permissionGranted) {
        return "permission_denied";
      }

      const reminder = await createProgramReminder(input, userId);

      if (!mutation.isCurrentLifecycle()) {
        return "ignored";
      }

      updateItems((previous) => [
        ...previous.filter(
            (item) => item.programId !== programId
        ),
        reminder,
      ]);

      try {
        await scheduleReminderNotification(reminder, userId);

        if (!mutation.isCurrentLifecycle()) {
          return "ignored";
        }
      } catch (error) {
        if (!mutation.isCurrentLifecycle()) {
          return "ignored";
        }

        setNotificationError(true);

        if (__DEV__) {
          console.error(
              "[REMINDERS] Failed to schedule notification:",
              error
          );
        }

        return "notification_failed";
      }

      return "created";
    } catch (error) {
      if (!mutation.isCurrentLifecycle()) {
        return "ignored";
      }

      if (error instanceof DuplicateProgramReminderError) {
        return "duplicate";
      }

      if (__DEV__) {
        console.error(
            "[REMINDERS] Failed to create reminder:",
            error
        );
      }

      return "failed";
    } finally {
      mutation.finish();
    }
  }, [
    canMutate,
    beginMutation,
    getItems,
    updateItems,
    userId,
  ]);

  // Cancel a program reminder
  const cancelReminder = useCallback(async (
      reminderId: string
  ): Promise<ReminderMutationResult> => {
    const reminder = getItems().find(
        (item) => item.id === reminderId
    );

    if (!reminder) {
      return "ignored";
    }

    const mutation = beginMutation(reminder.programId);

    if (!mutation) {
      return "ignored";
    }

    try {
      await deleteProgramReminder(reminderId, userId);

      if (mutation.isCurrentLifecycle()) {
        updateItems((previous) =>
            previous.filter(
                (item) => item.id !== reminderId
            )
        );
      }

      try {
        await cancelReminderNotification(reminderId, userId);
      } catch (error) {
        if (!mutation.isCurrentLifecycle()) {
          return "ignored";
        }

        setNotificationError(true);

        if (__DEV__) {
          console.error(
              "[REMINDERS] Failed to cancel notification:",
              error
          );
        }

        return "notification_failed";
      }

      return mutation.isCurrentLifecycle()
          ? "cancelled"
          : "ignored";
    } catch (error) {
      if (!mutation.isCurrentLifecycle()) {
        return "ignored";
      }

      if (__DEV__) {
        console.error(
            "[REMINDERS] Failed to delete reminder:",
            error
        );
      }

      return "failed";
    } finally {
      mutation.finish();
    }
  }, [
    beginMutation,
    getItems,
    updateItems,
    userId,
  ]);

  return {
    reminders,
    loading,
    refreshing,
    error,
    notificationError,
    hasLoaded,
    getProgramReminder,
    isReminderLoading,
    refreshReminders,
    setReminder,
    cancelReminder,
  };
}
