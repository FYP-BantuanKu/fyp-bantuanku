import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useIsFocused } from "@react-navigation/native";
import { ActivityIndicator, Alert, Text, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useTranslation } from "react-i18next";
import { SearchX } from "lucide-react-native";

import type { ProgramsStackParamList } from "../../types/tabNavigator";
import type {
  AidProgram,
  ProgramSortOption,
} from "../../types/programs";

import { ELIGIBILITY_PROGRAM_CODES } from "../../services/eligibility/eligibility";

import { getAidPrograms } from "../../services/programs/programService";
import { useEligibilityContext } from "../../contexts/EligibilityContext";
import { useSavedProgramsContext } from "../../contexts/SavedProgramsContext";
import {
  getProgramEligibilityStatus,
  getVisiblePrograms,
  type ProgramDisplayItem,
} from "../../utils/programs/programUtils";
import { useProgramDetails } from "../../hooks/programs/useProgramDetails";

import Screen from "../../components/layout/Screen";
import ScreenHeader from "../../components/layout/ScreenHeader";
import SearchBar from "../../components/ui/SearchBar";
import Select from "../../components/ui/Select";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import ProgramCard from "../../components/programs/ProgramCard";
import EligibilityAssessmentCard from "../../components/programs/EligibilityAssessmentCard";

type ProgramsScreenProps = NativeStackScreenProps<
    ProgramsStackParamList,
    "ProgramsScreen"
>;

export default function ProgramsScreen({
    navigation,
    route
}: ProgramsScreenProps) {
  const { t, i18n } = useTranslation();
  const isFocused = useIsFocused();

  const autoAssessHandledRef = useRef(false);

  const [programs, setPrograms] = useState<AidProgram[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [sortOption, setSortOption] = useState<ProgramSortOption>("relevance");

  // Retrieve localized program information
  const {
    details: programDetails,
    loading: detailsLoading,
    refreshing: detailsRefreshing,
    error: detailsError,
    refreshDetails,
  } = useProgramDetails(
      programs.map((program) => program.code)
  );

  const {
    assessments,
    loading: eligibilityLoading,
    error: eligibilityError,
    hasChecked,
    assessAllEligibility,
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

  // Check whether all supported programs have valid results
  const hasCompleteAssessments = useMemo(() => {
    return ELIGIBILITY_PROGRAM_CODES.every((programCode) =>
        assessments.some(
            (item) =>
                item.programCode === programCode &&
                item.assessment !== null &&
                item.error === null
        )
    );
  }, [assessments]);

  // Retrieve available programs
  const loadPrograms = useCallback(async (
      refresh = false
  ) => {
    if (refresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setLoadError(false);

    try {
      const result = await getAidPrograms();

      setPrograms(result);
    } catch (error) {
      setLoadError(true);

      if (__DEV__) {
        console.error("Failed to load aid programs:", error);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Load programs on mount
  useEffect(() => {
    void loadPrograms();
  }, [loadPrograms]);


  // Prepare localized program information
  const displayPrograms = useMemo<ProgramDisplayItem[]>(() => {
    return programs.map((program) => {
      const content = programDetails[program.code]?.content;

      const check = assessments.find(
          (item) => item.programCode === program.code
      );

      const description =
          content?.description ??
          t(
              detailsLoading
                  ? "programs.loading"
                  : "programs.details.informationUnavailable"
          );

      const benefitSummary =
          content?.benefitSummary ?? "";

      const category = program.category
          ? t(`programs.category.${program.category}`, {
            defaultValue: program.category,
          })
          : t("programs.category.other");

      return {
        program,
        description,
        category,
        benefitSummary,
        status: getProgramEligibilityStatus(check),

        searchKeywords: content
            ? [
              ...content.eligibilityRequirements,
              ...content.benefits,
              ...content.requiredDocuments,
              ...content.applicationProcedures,
              content.applicationPeriod,
              ...content.notes,
            ]
            : [],
      };
    });
  }, [
    programs,
    programDetails,
    assessments,
    detailsLoading,
    t,
  ]);

  // Apply search and sorting
  const visiblePrograms = useMemo(() => {
    return getVisiblePrograms(
        displayPrograms,
        searchQuery,
        sortOption,
        i18n.language
    );
  }, [
    displayPrograms,
    searchQuery,
    sortOption,
    i18n.language,
  ]);

  const sortOptions = useMemo(() => [
    {
      label: t("programs.sort.relevance"),
      value: "relevance",
    },
    {
      label: t("programs.sort.name_asc"),
      value: "name_asc",
    },
    {
      label: t("programs.sort.name_desc"),
      value: "name_desc",
    },
  ], [t]);

  // Update sorting preference
  const handleSortChange = (value: string) => {
    if (
        value === "relevance" ||
        value === "name_asc" ||
        value === "name_desc"
    ) {
      setSortOption(value);
    }
  };

  // Assess all supported programs
  const handleCheckEligibility = useCallback(async () => {
    if (eligibilityLoading) {
      return;
    }

    await assessAllEligibility();
  }, [eligibilityLoading, assessAllEligibility]);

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

  // Refresh programs, program information and bookmarks
  const handleRefresh = useCallback(async () => {
    await Promise.all([
      loadPrograms(true),
      refreshDetails(),
      refreshSavedPrograms(),
    ]);
  }, [
    loadPrograms,
    refreshDetails,
    refreshSavedPrograms,
  ]);

  // Handle one-time automatic assessment requests
  useEffect(() => {
    if (!route.params?.autoAssess) {
      autoAssessHandledRef.current = false;
      return;
    }

    if (
        !isFocused ||
        loading ||
        refreshing ||
        loadError ||
        programs.length === 0 ||
        eligibilityLoading ||
        autoAssessHandledRef.current
    ) {
      return;
    }

    autoAssessHandledRef.current = true;

    // Consume the navigation request
    navigation.setParams({
      autoAssess: false,
    });

    // Reuse complete assessment results
    if (hasCompleteAssessments && !eligibilityError) {
      return;
    }

    void handleCheckEligibility();
  }, [
    route.params?.autoAssess,
    isFocused,
    loading,
    refreshing,
    loadError,
    programs.length,
    eligibilityLoading,
    eligibilityError,
    hasCompleteAssessments,
    navigation,
    handleCheckEligibility,
  ]);

  // Calculate assessment statistics
  const totalCount = displayPrograms.length;

  const assessedCount = displayPrograms.filter(
      (item) =>
          item.status !== "not_assessed" &&
          item.status !== "assessment_failed"
  ).length;

  const eligibleCount = displayPrograms.filter(
      (item) => item.status === "potentially_eligible"
  ).length;

  const hasAssessmentError =
      Boolean(eligibilityError) ||
      displayPrograms.some(
          (item) => item.status === "assessment_failed"
      );

  const hasSearchQuery = searchQuery.trim().length > 0;

  return (
      <Screen
          refreshing={
              refreshing ||
              detailsRefreshing ||
              bookmarksRefreshing
          }
          onRefresh={() => void handleRefresh()}
          header={
            <ScreenHeader
                title={t("programs.title")}
                description={t("programs.subtitle")}
            />
          }
      >

        {loading ? (
            <View className="flex-1 items-center justify-center py-12">
              <ActivityIndicator
                  size="large"
                  color="#0352CE"
              />

              <Text className="mt-3 text-sm text-muted-foreground">
                {t("programs.loading")}
              </Text>
            </View>
        ) : (
            <>
              {loadError && (
                  <Card className="mb-4">
                    <Text className="text-base font-semibold text-foreground">
                      {t("programs.errors.loadTitle")}
                    </Text>

                    <Text className="mt-2 text-sm leading-5 text-muted-foreground">
                      {t("programs.errors.loadDescription")}
                    </Text>

                    <Button
                        variant="outline"
                        size="sm"
                        className="mt-4"
                        disabled={refreshing}
                        onPress={() => void loadPrograms()}
                    >
                      {t("common.retry")}
                    </Button>
                  </Card>
              )}

              {programs.length > 0 ? (
                  <>
                    <EligibilityAssessmentCard
                        loading={eligibilityLoading}
                        hasChecked={hasChecked}
                        assessedCount={assessedCount}
                        eligibleCount={eligibleCount}
                        totalCount={totalCount}
                        hasError={hasAssessmentError}
                        onPress={() => void handleCheckEligibility()}
                    />

                    {hasAssessmentError && assessedCount > 0 && !eligibilityLoading &&  (
                        <Text
                            accessibilityRole="alert"
                            className="mt-3 text-sm text-accent-red"
                        >
                          {t("programs.errors.assessmentFailed")}
                        </Text>
                    )}

                    {bookmarksError && (
                        <Card className="mt-4">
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

                    {detailsError && (
                        <Card className="mt-4">
                          <Text
                              accessibilityRole="alert"
                              className="text-sm leading-5 text-accent-red"
                          >
                            {t("programs.errors.partialProgramDetails")}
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

                    <View className="mt-5 gap-3">
                      <SearchBar
                          value={searchQuery}
                          onChangeText={setSearchQuery}
                          placeholder={t("programs.search.placeholder")}
                          clearLabel={t("programs.search.clear")}
                      />

                      <Select
                          title={t("programs.sort.title")}
                          value={sortOption}
                          options={sortOptions}
                          onChange={handleSortChange}
                      />
                    </View>

                    <View className="mt-5 gap-4">
                      {visiblePrograms.map((item) => (
                          <ProgramCard
                              key={item.program.id}
                              name={item.program.name}
                              provider={item.program.agency}
                              description={item.description}
                              category={item.category}
                              benefitSummary={item.benefitSummary}
                              status={item.status}
                              isSaved={isSaved(item.program.id)}
                              bookmarkLoading={
                                isBookmarkLoading(item.program.id)
                              }
                              bookmarkDisabled={
                                  !bookmarksLoaded ||
                                  bookmarksLoading ||
                                  bookmarksRefreshing
                              }
                              onBookmarkPress={() =>
                                  void handleToggleBookmark(item.program.id)
                              }
                              onPress={() =>
                                  navigation.navigate("ProgramDetails", {
                                    programCode: item.program.code,
                                  })
                              }
                          />
                      ))}

                      {visiblePrograms.length === 0 && (
                          <View className="items-center px-4 py-10">
                            <SearchX
                                size={40}
                                color="#626775"
                                strokeWidth={1.5}
                            />

                            <Text className="mt-4 text-center text-lg font-semibold text-foreground">
                              {t("programs.search.noResults")}
                            </Text>

                            <Text className="mt-2 text-center text-sm leading-5 text-muted-foreground">
                              {t("programs.search.noResultsDescription")}
                            </Text>

                            {hasSearchQuery && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="mt-4"
                                    onPress={() => setSearchQuery("")}
                                >
                                  {t("programs.search.clear")}
                                </Button>
                            )}
                          </View>
                      )}
                    </View>
                  </>
              ) : !loadError ? (
                  <View className="items-center py-12">
                    <Text className="text-lg font-semibold text-foreground">
                      {t("programs.empty.title")}
                    </Text>

                    <Text className="mt-2 text-center text-sm leading-5 text-muted-foreground">
                      {t("programs.empty.description")}
                    </Text>
                  </View>
              ) : null}
            </>
        )}
      </Screen>
  );
}
