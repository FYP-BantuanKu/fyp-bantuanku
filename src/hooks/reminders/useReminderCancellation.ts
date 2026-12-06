import { useCallback } from "react";
import { Alert } from "react-native";
import { useTranslation } from "react-i18next";

import type { ProgramReminder } from "../../types/reminders";
import { useRemindersContext } from "../../contexts/RemindersContext";

export type UseReminderCancellationReturn = {
  confirmCancelReminder: (reminder: ProgramReminder) => void;
};

export function useReminderCancellation(): UseReminderCancellationReturn {
  const { t } = useTranslation();
  const { cancelReminder } = useRemindersContext();

  // Cancel an existing reminder
  const handleCancelReminder = useCallback(async (
      reminderId: string
  ) => {
    try {
      const result = await cancelReminder(reminderId);

      switch (result) {
        case "cancelled":
          Alert.alert(
              t("reminders.status.cancelled"),
              t("reminders.status.cancelledDescription")
          );
          break;

        case "notification_failed":
          Alert.alert(
              t("reminders.status.cancelled"),
              t("reminders.errors.sync")
          );
          break;

        case "failed":
          Alert.alert(
              t("common.error"),
              t("reminders.errors.cancel")
          );
          break;

        case "ignored":
          break;
      }
    } catch (error) {
      if (__DEV__) {
        console.error(
            "Failed to cancel program reminder:",
            error
        );
      }

      Alert.alert(
          t("common.error"),
          t("reminders.errors.cancel")
      );
    }
  }, [cancelReminder, t]);

  // Confirm reminder cancellation
  const confirmCancelReminder = useCallback((
      reminder: ProgramReminder
  ) => {
    Alert.alert(
        t("reminders.cancelConfirmation.title"),
        t("reminders.cancelConfirmation.description", {
          programName: reminder.title,
        }),
        [
          {
            text: t("common.cancel"),
            style: "cancel",
          },
          {
            text: t("reminders.actions.cancel"),
            style: "destructive",
            onPress: () => void handleCancelReminder(reminder.id),
          },
        ]
    );
  }, [handleCancelReminder, t]);

  return {
    confirmCancelReminder,
  };
}
