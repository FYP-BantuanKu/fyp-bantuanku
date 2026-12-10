import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { Alert, Text, View } from "react-native";
import { Bookmark } from "lucide-react-native";
import { useTranslation } from "react-i18next";

import type { AidProgram } from "../../types/programs";
import type { SupportedProgramCode } from "../../services/eligibility/eligibility";

import { getAidPrograms } from "../../services/programs/programService";
import { getProgramEligibilityStatus } from "../../utils/programs/programUtils";

import { useSavedProgramsContext } from "../../contexts/SavedProgramsContext";
import { useEligibilityContext } from "../../contexts/EligibilityContext";

import { useProgramDetails } from "../../hooks/programs/useProgramDetails";

import Screen from "../../components/layout/Screen";
import ScreenHeader from "../../components/layout/ScreenHeader";
import LoadingState from "../../components/feedback/LoadingState";
import ErrorState from "../../components/feedback/ErrorState";
import EmptyState from "../../components/feedback/EmptyState";
import ProgramCard from "../../components/programs/ProgramCard";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";

type SavedProgramsScreenProps = {
  onBack: () => void;
  onBrowsePrograms: () => void;
  onProgramPress: (
      programCode: SupportedProgramCode
  ) => void;
};

export default function SavedProgramsScreen({
    onBack,
    onBrowsePrograms,
    onProgramPress
}: SavedProgramsScreenProps) {
  const { t } = useTranslation();

  const {
    savedPrograms,
    loading: bookmarksLoading,
    refreshing: bookmarksRefreshing,
    error: bookmarksError,
    hasLoaded: bookmarksLoaded,
    isBookmarkLoading,
    refreshSavedPrograms,
    toggleSavedProgram,
  } = useSavedProgramsContext();

  const { getProgramCheck } = useEligibilityContext();

  const [programs, setPrograms] = useState<AidProgram[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [programsLoaded, setProgramsLoaded] = useState(false);

  const requestIdRef = useRef(0);

  // Retrieve active supported programs
  const loadPrograms = useCallback(async (
      refresh = false
  ): Promise<void> => {
    const requestId = ++requestIdRef.current;

    setLoadError(false);

    if (refresh) {
      setRefreshing(true);
      setLoading(false);
    } else {
      setLoading(true);
      setRefreshing(false);
    }

    try {
      const result = await getAidPrograms();

      if (requestId !== requestIdRef.current) {
        return;
      }

      setPrograms(result);
      setProgramsLoaded(true);
    } catch (error) {
      if (requestId !== requestIdRef.current) {
        return;
      }

      setLoadError(true);

      if (__DEV__) {
        console.error(
            "Failed to load saved program details:",
            error
        );
      }
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  // Load program information
  useEffect(() => {
    void loadPrograms();

    return () => {
      requestIdRef.current += 1;
    };
  }, [loadPrograms]);

  // Match bookmarks with active programs
  const visiblePrograms = useMemo(() => {
    const programsById = new Map(
        programs.map((program) => [
          program.id,
          program,
        ])
    );

    return [...savedPrograms]
        .sort((first, second) =>
            Date.parse(second.createdAt) -
            Date.parse(first.createdAt)
        )
        .flatMap((savedProgram) => {
          const program = programsById.get(
              savedProgram.programId
          );

          return program ? [program] : [];
        });
  }, [programs, savedPrograms]);

  const {
    details: programDetails,
    loading: detailsLoading,
    refreshing: detailsRefreshing,
    error: detailsError,
    refreshDetails,
  } = useProgramDetails(
      visiblePrograms.map((program) => program.code)
  );

  // Refresh program information and bookmarks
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

  // Retry failed program or bookmark requests
  const handleRetry = useCallback(async () => {
    await Promise.all([
      loadError
          ? loadPrograms(programsLoaded)
          : Promise.resolve(),

      bookmarksError
          ? refreshSavedPrograms()
          : Promise.resolve(),
    ]);
  }, [
    loadError,
    programsLoaded,
    bookmarksError,
    loadPrograms,
    refreshSavedPrograms,
  ]);

  // Remove a saved program
  const handleRemoveBookmark = useCallback(async (
      programId: string
  ) => {
    const result = await toggleSavedProgram(programId);

    if (result === "failed") {
      Alert.alert(
          t("common.error"),
          t("programs.errors.removeBookmark")
      );
    }
  }, [toggleSavedProgram, t]);

  const initialLoading =
      (!programsLoaded && (loading || refreshing)) ||
      (!bookmarksLoaded && bookmarksLoading);

  const initialError =
      (!programsLoaded && loadError) ||
      (!bookmarksLoaded && Boolean(bookmarksError));

  const hasRefreshError =
      loadError || Boolean(bookmarksError);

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
                title={t("programs.bookmarks.title")}
                onBack={onBack}
            />
          }
      >

        {initialLoading ? (
            <LoadingState
                description={t("programs.loading")}
            />
        ) : initialError ? (
            <ErrorState
                title={t("programs.errors.loadTitle")}
                description={t(
                    bookmarksError
                        ? "programs.errors.loadBookmarks"
                        : "programs.errors.loadDescription"
                )}
                onRetry={() => void handleRetry()}
            />
        ) : (
            <View className="gap-4">
              {hasRefreshError && (
                  <Card>
                    <Text
                        accessibilityRole="alert"
                        className="text-sm leading-5 text-accent-red"
                    >
                      {t(
                          bookmarksError
                              ? "programs.errors.loadBookmarks"
                              : "programs.errors.loadDescription"
                      )}
                    </Text>

                    <Button
                        variant="outline"
                        size="sm"
                        className="mt-3"
                        disabled={
                            loading ||
                            refreshing ||
                            bookmarksLoading ||
                            bookmarksRefreshing
                        }
                        onPress={() => void handleRetry()}
                    >
                      {t("common.retry")}
                    </Button>
                  </Card>
              )}

              {detailsError && (
                  <Card>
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

              {visiblePrograms.length === 0 ? (
                  <View className="gap-4">
                    <EmptyState
                        icon={Bookmark}
                        title={t("programs.bookmarks.emptyTitle")}
                        description={t(
                            "programs.bookmarks.emptyDescription"
                        )}
                    />

                    <Button
                        fullWidth
                        onPress={onBrowsePrograms}
                    >
                      {t("programs.bookmarks.browsePrograms")}
                    </Button>
                  </View>
              ) : (
                  visiblePrograms.map((program) => {
                    const content = programDetails[program.code]?.content;

                    const description =
                        content?.description ??
                        t(
                            detailsLoading
                                ? "programs.loading"
                                : "programs.details.informationUnavailable"
                        );

                    const benefitSummary = content?.benefitSummary ?? "";

                    const category = program.category
                        ? t(
                            `programs.category.${program.category}`,
                            {
                              defaultValue: program.category,
                            }
                        )
                        : t("programs.category.other");

                    const status =
                        getProgramEligibilityStatus(
                            getProgramCheck(program.code)
                        );

                    return (
                        <ProgramCard
                            key={program.id}
                            name={program.name}
                            provider={program.agency}
                            description={description}
                            category={category}
                            benefitSummary={benefitSummary}
                            status={status}
                            isSaved={true}
                            bookmarkLoading={
                              isBookmarkLoading(program.id)
                            }
                            bookmarkDisabled={
                                !bookmarksLoaded ||
                                bookmarksLoading ||
                                bookmarksRefreshing
                            }
                            onBookmarkPress={() =>
                                void handleRemoveBookmark(
                                    program.id
                                )
                            }
                            onPress={() =>
                                onProgramPress(program.code)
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
