import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useIsFocused } from "@react-navigation/native";
import { Alert, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useTranslation } from "react-i18next";
import { FileSearch } from "lucide-react-native";

import type { ProgramsStackParamList } from "../../types/tabNavigator";
import type { AidProgram } from "../../types/programs";

import { getAidProgramByCode } from "../../services/programs/programService";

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

import { useEligibilityContext } from "../../contexts/EligibilityContext";
import { useSavedProgramsContext } from "../../contexts/SavedProgramsContext";
import ProgramEligibility from "../../components/programs/ProgramEligibility";
import type { EligibilityProgramCode } from "../../types/eligibilityQuestions";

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
  const { t } = useTranslation();
  const { programCode } = route.params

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

  const programCheck = getProgramCheck(programCode);

  const [program, setProgram] = useState<AidProgram | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const requestIdRef = useRef(0);

  const [selectedTab, setSelectedTab] = useState<ProgramDetailsTab>("overview");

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

  // Refresh program details and bookmarks
  const handleRefresh = useCallback(async () => {
    await Promise.all([
      loadProgram(true),
      refreshSavedPrograms(),
    ]);
  }, [loadProgram, refreshSavedPrograms]);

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
    if (programCode === "STR") {
      navigation.navigate("StrApplication");
      return;
    }

    navigation.navigate("JkmApplication", {
      programCode,
    });
  }, [navigation, programCode]);

  // Reassess after successful questionnaire completion
  useEffect(() => {
    if (!route.params.refreshEligibility) {
      refreshEligibilityHandledRef.current = false;
      return;
    }

    if (
        !isFocused ||
        loading ||
        refreshing ||
        eligibilityLoading ||
        !program ||
        program.code !== programCode ||
        refreshEligibilityHandledRef.current
    ) {
      return;
    }

    refreshEligibilityHandledRef.current = true;

    navigation.setParams({
      refreshEligibility: false,
    });

    setSelectedTab("eligibility");

    void handleCheckEligibility();
  }, [
    route.params.refreshEligibility,
    isFocused,
    loading,
    refreshing,
    eligibilityLoading,
    program,
    programCode,
    navigation,
    handleCheckEligibility,
  ]);

  // Load program when the route changes
  useEffect(() => {
    void loadProgram();

    return () => {
      requestIdRef.current += 1;
    };
  }, [loadProgram]);

  // Reset tab when the program changes
  useEffect(() => {
    setSelectedTab("overview");
  }, [programCode]);

  const currentProgram =
      program?.code === programCode
          ? program
          : null;

  // Resolve localized program information
  const contentKey = `programs.content.${programCode}`;

  const category = currentProgram?.category
      ? t(`programs.category.${currentProgram.category}`, {
        defaultValue: currentProgram.category,
      })
      : t("programs.category.other");

  const benefitSummary = t(`${contentKey}.benefitSummary`, {
    defaultValue: currentProgram?.benefits ?? "",
  });

  return (
      <Screen
          refreshing={refreshing || bookmarksRefreshing}
          onRefresh={() => void handleRefresh()}
      >
        <ScreenHeader
            title={t("programs.details.title")}
            onBack={() => navigation.goBack()}
            className="mb-6"
        />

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
              />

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

              <ProgramDetailsTabs
                  value={selectedTab}
                  onChange={setSelectedTab}
              />

              {/* Tab content */}
              {selectedTab === "overview" ? (
                  <ProgramOverview
                      key={currentProgram.code}
                      program={currentProgram}
                  />
              ) : (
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
              )}

              <ProgramApplicationAction
                  onPress={handlePrepareApplication}
              />
            </View>
        )}
      </Screen>
  );
}
