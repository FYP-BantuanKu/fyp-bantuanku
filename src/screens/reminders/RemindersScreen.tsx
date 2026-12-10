import {
  useCallback,
  useMemo,
} from "react";
import { Text, View } from "react-native";
import { Bell } from "lucide-react-native";
import { useTranslation } from "react-i18next";

import type { SupportedProgramCode } from "../../services/eligibility/eligibility";

import { getAidPrograms } from "../../services/programs/programService";

import { useRemindersContext } from "../../contexts/RemindersContext";
import { useAsyncCollection } from "../../hooks/common/useAsyncCollection";
import { useReminderCancellation } from "../../hooks/reminders/useReminderCancellation";

import Screen from "../../components/layout/Screen";
import ScreenHeader from "../../components/layout/ScreenHeader";
import LoadingState from "../../components/feedback/LoadingState";
import ErrorState from "../../components/feedback/ErrorState";
import EmptyState from "../../components/feedback/EmptyState";
import ReminderCard from "../../components/reminders/ReminderCard";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";

type RemindersScreenProps = {
  onBack: () => void;
  onBrowsePrograms: () => void;
  onProgramPress: (
      programCode: SupportedProgramCode
  ) => void;
};

export default function RemindersScreen({
    onBack,
    onBrowsePrograms,
    onProgramPress
 }: RemindersScreenProps) {
  const { t } = useTranslation();

  const {
    reminders,
    loading: remindersLoading,
    refreshing: remindersRefreshing,
    error: remindersError,
    notificationError,
    hasLoaded: remindersLoaded,
    isReminderLoading,
    refreshReminders,
  } = useRemindersContext();

  const { confirmCancelReminder } = useReminderCancellation();

  const {
    items: programs,
    loading: programsLoading,
    refreshing: programsRefreshing,
    error: programsError,
    refreshItems: refreshPrograms,
  } = useAsyncCollection({
    fetchItems: getAidPrograms,
    errorMessage: "Unable to load aid programs.",
  });

  // Match reminders with active programs
  const programsById = useMemo(() => {
    return new Map(
        programs.map((program) => [
          program.id,
          program,
        ])
    );
  }, [programs]);

  // Retrieve upcoming reminders in chronological order
  const visibleReminders = reminders
      .filter((reminder) =>
          Date.parse(reminder.reminderAt) > Date.now()
      )
      .sort((first, second) =>
          Date.parse(first.reminderAt) -
          Date.parse(second.reminderAt)
      );

  // Refresh reminders and program information
  const handleRefresh = useCallback(async () => {
    await Promise.all([
      refreshReminders(),
      refreshPrograms(),
    ]);
  }, [refreshReminders, refreshPrograms]);

  // Retry failed requests
  const handleRetry = useCallback(async () => {
    await Promise.all([
      remindersError || notificationError
          ? refreshReminders()
          : Promise.resolve(),

      programsError
          ? refreshPrograms()
          : Promise.resolve(),
    ]);
  }, [
    remindersError,
    notificationError,
    programsError,
    refreshReminders,
    refreshPrograms,
  ]);

  const initialLoading =
      !remindersLoaded &&
      (remindersLoading || remindersRefreshing);

  const initialError =
      !remindersLoaded && Boolean(remindersError);

  const hasRefreshError =
      Boolean(remindersError) ||
      Boolean(programsError) ||
      notificationError;

  const hasPendingMutation = reminders.some(
      (reminder) => isReminderLoading(reminder.programId)
  );

  const reminderActionsDisabled =
      !remindersLoaded ||
      remindersLoading ||
      remindersRefreshing ||
      hasPendingMutation;

  const retryDisabled =
      remindersLoading ||
      remindersRefreshing ||
      programsLoading ||
      programsRefreshing ||
      hasPendingMutation;

  return (
      <Screen
          refreshing={
              remindersRefreshing ||
              programsRefreshing
          }
          onRefresh={() => void handleRefresh()}
          header={
            <ScreenHeader
                title={t("reminders.title")}
                onBack={onBack}
            />
          }
      >

        {initialLoading ? (
            <LoadingState
                description={t("reminders.loading")}
            />
        ) : initialError ? (
            <ErrorState
                title={t("reminders.errors.loadTitle")}
                description={t("reminders.errors.loadDescription")}
                onRetry={() => void refreshReminders()}
            />
        ) : (
            <View className="gap-4">
              {hasRefreshError && (
                  <Card>
                    <View className="gap-2">
                      {remindersError && (
                          <Text
                              accessibilityRole="alert"
                              className="text-sm leading-5 text-accent-red"
                          >
                            {t("reminders.errors.loadDescription")}
                          </Text>
                      )}

                      {programsError && (
                          <Text
                              accessibilityRole="alert"
                              className="text-sm leading-5 text-accent-red"
                          >
                            {t("programs.errors.loadDescription")}
                          </Text>
                      )}

                      {notificationError && (
                          <Text
                              accessibilityRole="alert"
                              className="text-sm leading-5 text-accent-red"
                          >
                            {t("reminders.errors.sync")}
                          </Text>
                      )}
                    </View>

                    <Button
                        variant="outline"
                        size="sm"
                        className="mt-3"
                        disabled={retryDisabled}
                        onPress={() => void handleRetry()}
                    >
                      {t("common.retry")}
                    </Button>
                  </Card>
              )}

              {visibleReminders.length === 0 ? (
                  <View className="gap-4">
                    <EmptyState
                        icon={Bell}
                        title={t("reminders.empty.title")}
                        description={t("reminders.empty.description")}
                    />

                    <Button
                        fullWidth
                        onPress={onBrowsePrograms}
                    >
                      {t("reminders.empty.browsePrograms")}
                    </Button>
                  </View>
              ) : (
                  visibleReminders.map((reminder) => {
                    const program = programsById.get(
                        reminder.programId
                    );

                    return (
                        <ReminderCard
                            key={reminder.id}
                            reminder={reminder}
                            loading={
                              isReminderLoading(reminder.programId)
                            }
                            disabled={reminderActionsDisabled}
                            onPress={
                              program
                                  ? () => onProgramPress(program.code)
                                  : undefined
                            }
                            onCancel={() =>
                                confirmCancelReminder(reminder)
                            }
                        />
                    );
                  })
              )}
            </View>
        )}
      </Screen>
  );
}
