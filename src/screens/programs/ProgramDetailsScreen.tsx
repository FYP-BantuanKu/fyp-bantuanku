import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useIsFocused } from "@react-navigation/native";
import { Alert, Linking, Platform, RefreshControl, ScrollView, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useTranslation } from "react-i18next";
import { FileSearch } from "lucide-react-native";

import type { ProgramsStackParamList } from "../../types/tabNavigator";
import type { AidProgram } from "../../types/programs";
import type { CreateProgramReminderInput } from "../../types/reminders";

import { getAidProgramByCode } from "../../services/programs/programService";
import { formatDateTime } from "../../utils/dateUtils";
import { useReminderCancellation } from "../../hooks/reminders/useReminderCancellation";
import { useProgramDetails } from "../../hooks/programs/useProgramDetails";

import Screen from "../../components/layout/Screen";
import ScreenHeader from "../../components/layout/ScreenHeader";
import LoadingState from "../../components/feedback/LoadingState";
import ErrorState from "../../components/feedback/ErrorState";
import EmptyState from "../../components/feedback/EmptyState";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import ProgramDetailsHeader from "../../components/programs/ProgramDetailsHeader";
import ProgramDetailsTabs, {
  type ProgramDetailsTab,
} from "../../components/programs/ProgramDetailsTabs";
import ProgramOverview from "../../components/programs/ProgramOverview";
import ProgramApplicationAction from "../../components/programs/ProgramApplicationAction";
import SetReminderModal from "../../components/reminders/SetReminderModal";

import { useEligibilityContext } from "../../contexts/EligibilityContext";
import { useSavedProgramsContext } from "../../contexts/SavedProgramsContext";
import { useRemindersContext } from "../../contexts/RemindersContext";
import ProgramEligibility from "../../components/programs/ProgramEligibility";
import type { EligibilityProgramCode } from "../../types/eligibilityQuestions";

import type {
  ApplicationSummary,
} from "../../types/applications";

import {
  getMyApplications,
} from "../../services/applications/applicationServices";

import {
  getProgramApplicationActionLabel,
} from "../../utils/applications/applicationUtils";

type ProgramDetailsScreenProps = NativeStackScreenProps<
    ProgramsStackParamList,
    "ProgramDetails"
>;

// Check whether the program supports a questionnaire
function supportsQuestionnaire(
    programCode: AidProgram["code"]
): programCode is EligibilityProgramCode {
  return (
      programCode === "BAT" ||
      programCode === "BPT" ||
      programCode === "BWE"
  );
}

export default function ProgramDetailsScreen({
    navigation,
    route
}: ProgramDetailsScreenProps) {
  const { t, i18n } = useTranslation();
  const { programCode } = route.params;

  const {
    details: programDetails,
    loading: detailsLoading,
    refreshing: detailsRefreshing,
    error: detailsError,
    refreshDetails,
  } = useProgramDetails([programCode]);

  const currentDetails = programDetails[programCode];

  const isFocused = useIsFocused();

  const refreshEligibilityHandledRef = useRef(false);

  const {
    loading: eligibilityLoading,
    assessEligibility,
    getProgramCheck,
  } = useEligibilityContext();

  const {
    loading: bookmarksLoading,
    refreshing: bookmarksRefreshing,
    error: bookmarksError,
    hasLoaded: bookmarksLoaded,
    isSaved,
    isBookmarkLoading,
    refreshSavedPrograms,
    toggleSavedProgram,
  } = useSavedProgramsContext();

  const {
    loading: remindersLoading,
    refreshing: remindersRefreshing,
    error: remindersError,
    notificationError,
    hasLoaded: remindersLoaded,
    getProgramReminder,
    isReminderLoading,
    refreshReminders,
    setReminder,
  } = useRemindersContext();

  const { confirmCancelReminder } = useReminderCancellation();

  const programCheck = getProgramCheck(programCode);

  const [program, setProgram] = useState<AidProgram | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [applications, setApplications] = useState<ApplicationSummary[]>([]);
  const [applicationsLoading, setApplicationsLoading] = useState(true);
  const [applicationsError, setApplicationsError] = useState(false);

  const applicationRequestIdRef = useRef(0);
  const requestIdRef = useRef(0);

  const [selectedTab, setSelectedTab] = useState<ProgramDetailsTab>("eligibility");
  const [showReminderModal, setShowReminderModal] = useState(false);

  // Retrieve program details
  const loadProgram = useCallback(async (
      refresh = false
  ) => {
    const requestId = ++requestIdRef.current;

    setLoadError(false);

    if (refresh) {
      setRefreshing(true);
      setLoading(false);
    } else {
      setLoading(true);
      setRefreshing(false);
      setProgram(null);
    }

    try {
      const result = await getAidProgramByCode(programCode);

      if (requestId !== requestIdRef.current) {
        return;
      }

      setProgram(result);
    } catch (error) {
      if (requestId !== requestIdRef.current) {
        return;
      }

      setLoadError(true);

      if (__DEV__) {
        console.error(
            "Failed to load aid program details:",
            error
        );
      }
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [programCode]);

  // Retrieve the applicant's existing applications
  const loadApplications = useCallback(async () => {
    const requestId = ++applicationRequestIdRef.current;

    setApplicationsLoading(true);
    setApplicationsError(false);

    try {
      const result = await getMyApplications();

      if (requestId !== applicationRequestIdRef.current) {
        return;
      }

      setApplications(result);
    } catch (error) {
      if (requestId !== applicationRequestIdRef.current) {
        return;
      }

      setApplicationsError(true);

      if (__DEV__) {
        console.error(
            "Failed to load existing applications:",
            error
        );
      }
    } finally {
      if (requestId === applicationRequestIdRef.current) {
        setApplicationsLoading(false);
      }
    }
  }, []);

  // Save or remove a program bookmark
  const handleToggleBookmark = useCallback(async (
      programId: string
  ) => {
    const alreadySaved = isSaved(programId);

    const result = await toggleSavedProgram(programId);

    if (result === "failed") {
      Alert.alert(
          t("common.error"),
          t(
              alreadySaved
                  ? "programs.errors.removeBookmark"
                  : "programs.errors.saveBookmark"
          )
      );
    }
  }, [isSaved, toggleSavedProgram, t]);

  // Open device notification settings
  const handleOpenNotificationSettings = useCallback(async () => {
    try {
      await Linking.openSettings();
    } catch (error) {
      if (__DEV__) {
        console.error(
            "Failed to open device settings:",
            error
        );
      }

      Alert.alert(
          t("common.error"),
          t("reminders.permission.description")
      );
    }
  }, [t]);

  // Create a program reminder
  const handleSetReminder = useCallback(async (
      input: CreateProgramReminderInput
  ) => {
    try {
      const result = await setReminder(input);

      switch (result) {
        case "created":
          setShowReminderModal(false);

          Alert.alert(
              t("reminders.status.scheduled"),
              t("reminders.status.scheduledDescription")
          );
          break;

        case "duplicate":
          setShowReminderModal(false);

          Alert.alert(
              t("reminders.status.existing"),
              t("reminders.errors.duplicate")
          );

          await refreshReminders();
          break;

        case "permission_denied":
          Alert.alert(
              t("reminders.permission.title"),
              t("reminders.permission.description"),
              [
                {
                  text: t("common.cancel"),
                  style: "cancel",
                },
                {
                  text: t("reminders.permission.openSettings"),
                  onPress: () => void handleOpenNotificationSettings(),
                },
              ]
          );
          break;

        case "unsupported":
          setShowReminderModal(false);

          Alert.alert(
              t("common.error"),
              t("reminders.errors.unsupported")
          );
          break;

        case "notification_failed":
          setShowReminderModal(false);

          Alert.alert(
              t("common.error"),
              t("reminders.errors.sync")
          );
          break;

        case "failed":
          Alert.alert(
              t("common.error"),
              t("reminders.errors.create")
          );
          break;

        case "ignored":
          break;
      }
    } catch (error) {
      if (__DEV__) {
        console.error(
            "Failed to set program reminder:",
            error
        );
      }

      Alert.alert(
          t("common.error"),
          t("reminders.errors.create")
      );
    }
  }, [
    setReminder,
    refreshReminders,
    handleOpenNotificationSettings,
    t,
  ]);

  // Open reminder creation or existing reminder details
  const handleReminderPress = useCallback((
      programId: string
  ) => {
    if (
        !remindersLoaded ||
        remindersLoading ||
        remindersRefreshing ||
        isReminderLoading(programId)
    ) {
      return;
    }

    const reminder = getProgramReminder(programId);

    if (!reminder) {
      setShowReminderModal(true);
      return;
    }

    const language = i18n.resolvedLanguage ?? i18n.language;

    const scheduledDateTime = formatDateTime(
        reminder.reminderAt,
        language
    );

    Alert.alert(
        t("reminders.status.existing"),
        t("reminders.status.scheduledFor", {
          dateTime: scheduledDateTime,
        }),
        [
          {
            text: t("common.close"),
            style: "cancel",
          },
          {
            text: t("reminders.actions.cancel"),
            style: "destructive",
            onPress: () => confirmCancelReminder(reminder),
          },
        ]
    );
  }, [
    remindersLoaded,
    remindersLoading,
    remindersRefreshing,
    isReminderLoading,
    getProgramReminder,
    confirmCancelReminder,
    i18n,
    t,
  ]);

  // Refresh program information, bookmarks, reminders and applications
  const handleRefresh = useCallback(async () => {
    await Promise.all([
      loadProgram(true),
      refreshDetails(),
      refreshSavedPrograms(),
      refreshReminders(),
      loadApplications(),
    ]);
  }, [
    loadProgram,
    refreshDetails,
    refreshSavedPrograms,
    refreshReminders,
    loadApplications,
  ]);

  // Assess the selected program
  const handleCheckEligibility = useCallback(async () => {
    if (eligibilityLoading) {
      return;
    }

    await assessEligibility(programCode);
  }, [
    eligibilityLoading,
    assessEligibility,
    programCode,
  ]);

  // Handle one-time reassessment requests after saving questionnaire answers
  useEffect(() => {
    if (!route.params.refreshEligibility) {
      refreshEligibilityHandledRef.current = false;
      return;
    }

    if (
        !isFocused ||
        loading ||
        refreshing ||
        loadError ||
        !program ||
        program.code !== programCode ||
        eligibilityLoading ||
        refreshEligibilityHandledRef.current
    ) {
      return;
    }

    refreshEligibilityHandledRef.current = true;

    // Consume the navigation request
    navigation.setParams({
      refreshEligibility: false,
    });

    void handleCheckEligibility();
  }, [
    route.params.refreshEligibility,
    isFocused,
    loading,
    refreshing,
    loadError,
    program,
    programCode,
    eligibilityLoading,
    navigation,
    handleCheckEligibility,
  ]);

  // Open the eligibility questionnaire
  const handleOpenQuestionnaire = useCallback(() => {
    if (
        eligibilityLoading ||
        !supportsQuestionnaire(programCode)
    ) {
      return;
    }

    navigation.navigate("EligibilityQuestionnaire", {
      programCode,
    });
  }, [
    eligibilityLoading,
    navigation,
    programCode,
  ]);

  // Open the corresponding application form
  const handlePrepareApplication = useCallback(() => {
    if (
        !isFocused ||
        applicationsLoading ||
        applicationsError
    ) {
      return;
    }

    if (programCode === "STR") {
      navigation.navigate("StrApplication");
      return;
    }

    navigation.navigate("JkmApplication", {
      programCode,
    });
  }, [
    isFocused,
    applicationsLoading,
    applicationsError,
    navigation,
    programCode,
  ]);

  // Load program when the route changes
  useEffect(() => {
    void loadProgram();

    return () => {
      requestIdRef.current += 1;
    };
  }, [loadProgram]);

  // Reset the interface when the program changes
  useEffect(() => {
    setSelectedTab("eligibility");
    setShowReminderModal(false);
  }, [programCode]);

  // Refresh application availability when returning to program details
  useEffect(() => {
    if (!isFocused) {
      return;
    }

    void loadApplications();

    return () => {
      applicationRequestIdRef.current += 1;
    };
  }, [
    isFocused,
    programCode,
    loadApplications,
  ]);

  const currentProgram =
      program?.code === programCode
          ? program
          : null;

  const applicationActionLabel = currentProgram
      ? getProgramApplicationActionLabel(
          applications,
          currentProgram.id
      )
      : "programs.details.prepareApplication";

  const currentReminder = currentProgram
      ? getProgramReminder(currentProgram.id)
      : undefined;

  const category = currentProgram?.category
      ? t(`programs.category.${currentProgram.category}`, {
        defaultValue: currentProgram.category,
      })
      : t("programs.category.other");

  const benefitSummary =
      currentDetails?.content.benefitSummary ??
      (
          detailsLoading
              ? t("programs.loading")
              : t("programs.details.informationUnavailable")
      );

  return (
      <Screen
          scroll={false}
          header={
            <ScreenHeader
                title={t("programs.details.title")}
                onBack={() => navigation.goBack()}
            />
          }
      >
        <ScrollView
            className="flex-1"
            contentContainerClassName="pb-6"
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={
              Platform.OS === "ios"
                  ? "interactive"
                  : "on-drag"
            }
            automaticallyAdjustKeyboardInsets={
                Platform.OS === "ios"
            }
            contentInsetAdjustmentBehavior="never"
            bounces={Platform.OS === "ios"}
            alwaysBounceVertical={Platform.OS === "ios"}
            refreshControl={
              <RefreshControl
                  refreshing={
                      !loading &&
                      (
                          refreshing ||
                          detailsRefreshing ||
                          bookmarksRefreshing ||
                          remindersRefreshing
                      )
                  }
                  onRefresh={() => void handleRefresh()}
                  colors={["#0352CE"]}
                  tintColor="#0352CE"
              />
            }
        >

        {loading ? (
            <LoadingState
                description={t("programs.loading")}
            />
        ) : loadError && !currentProgram ? (
            <ErrorState
                title={t("programs.errors.loadTitle")}
                description={t("programs.errors.loadDescription")}
                onRetry={() => void loadProgram()}
            />
        ) : !currentProgram ? (
            <EmptyState
                icon={FileSearch}
                title={t("programs.errors.programNotFound")}
            />
        ) : (
            <View className="gap-4">
              {loadError && (
                  <Text
                      accessibilityRole="alert"
                      className="text-sm leading-5 text-accent-red"
                  >
                    {t("programs.errors.loadDescription")}
                  </Text>
              )}

              <ProgramDetailsHeader
                  name={currentProgram.name}
                  provider={currentProgram.agency}
                  category={category}
                  benefitSummary={benefitSummary}
                  isSaved={isSaved(currentProgram.id)}
                  bookmarkLoading={
                    isBookmarkLoading(currentProgram.id)
                  }
                  bookmarkDisabled={
                      !bookmarksLoaded ||
                      bookmarksLoading ||
                      bookmarksRefreshing
                  }
                  onBookmarkPress={() =>
                      void handleToggleBookmark(currentProgram.id)
                  }
                  hasReminder={Boolean(currentReminder)}
                  reminderLoading={
                    isReminderLoading(currentProgram.id)
                  }
                  reminderDisabled={
                      !remindersLoaded ||
                      remindersLoading ||
                      remindersRefreshing
                  }
                  onReminderPress={() =>
                      handleReminderPress(currentProgram.id)
                  }
              />

              {detailsError && (
                  <Card>
                    <Text
                        accessibilityRole="alert"
                        className="text-sm leading-5 text-accent-red"
                    >
                      {t(
                          currentDetails
                              ? "programs.errors.refreshProgramDetails"
                              : "programs.errors.loadProgramDetails"
                      )}
                    </Text>

                    <Button
                        variant="outline"
                        size="sm"
                        className="mt-3"
                        disabled={detailsLoading || detailsRefreshing}
                        onPress={() => void refreshDetails()}
                    >
                      {t("common.retry")}
                    </Button>
                  </Card>
              )}

              {bookmarksError && (
                  <Card>
                    <Text
                        accessibilityRole="alert"
                        className="text-sm leading-5 text-accent-red"
                    >
                      {t("programs.errors.loadBookmarks")}
                    </Text>

                    <Button
                        variant="outline"
                        size="sm"
                        className="mt-3"
                        disabled={bookmarksLoading || bookmarksRefreshing}
                        onPress={() => void refreshSavedPrograms()}
                    >
                      {t("common.retry")}
                    </Button>
                  </Card>
              )}

              {(remindersError || notificationError) && (
                  <Card>
                    <Text
                        accessibilityRole="alert"
                        className="text-sm leading-5 text-accent-red"
                    >
                      {t(
                          remindersError
                              ? "reminders.errors.loadDescription"
                              : "reminders.errors.sync"
                      )}
                    </Text>

                    <Button
                        variant="outline"
                        size="sm"
                        className="mt-3"
                        disabled={
                            remindersLoading ||
                            remindersRefreshing
                        }
                        onPress={() => void refreshReminders()}
                    >
                      {t("common.retry")}
                    </Button>
                  </Card>
              )}

              <ProgramDetailsTabs
                  value={selectedTab}
                  onChange={setSelectedTab}
              />

              {/* Tab content */}
              {selectedTab === "eligibility" ? (
                  <View className="gap-4">
                    <ProgramEligibility
                        check={programCheck}
                        loading={eligibilityLoading}
                        onCheckEligibility={handleCheckEligibility}
                        onQuestionnairePress={
                          supportsQuestionnaire(programCode)
                              ? handleOpenQuestionnaire
                              : undefined
                        }
                    />

                    {applicationsError && (
                        <Card>
                          <Text
                              accessibilityRole="alert"
                              className="text-sm leading-5 text-accent-red"
                          >
                            {t("programs.errors.loadApplications")}
                          </Text>

                          <Button
                              variant="outline"
                              size="sm"
                              className="mt-3"
                              disabled={applicationsLoading}
                              onPress={() => void loadApplications()}
                          >
                            {t("common.retry")}
                          </Button>
                        </Card>
                    )}
                  </View>
              ) : currentDetails ? (
                  <ProgramOverview
                      key={`${currentProgram.code}-${currentDetails.language}`}
                      details={currentDetails}
                  />
              ) : detailsLoading ? (
                  <LoadingState
                      description={t("programs.loading")}
                  />
              ) : detailsRefreshing ? null : (
                  <Text className="text-sm leading-5 text-muted-foreground">
                    {t("programs.details.informationUnavailable")}
                  </Text>
              )}

              <SetReminderModal
                  visible={showReminderModal}
                  programId={currentProgram.id}
                  programName={currentProgram.name}
                  loading={isReminderLoading(currentProgram.id)}
                  onClose={() => setShowReminderModal(false)}
                  onSubmit={handleSetReminder}
              />
            </View>
        )}
        </ScrollView>

        {/* Fixed application action */}
        {selectedTab === "eligibility" &&
            currentProgram &&
            !loading &&
            !applicationsError && (
                <View className="gap-2 border-t border-border bg-background pb-4 pt-3">
                  <ProgramApplicationAction
                      label={
                        applicationsLoading
                            ? "programs.details.checkingApplications"
                            : applicationActionLabel
                      }
                      disabled={
                          applicationsLoading ||
                          !isFocused
                      }
                      onPress={handlePrepareApplication}
                  />
                </View>
            )}

      </Screen>
  );
}
