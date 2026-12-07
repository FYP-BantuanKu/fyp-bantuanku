import {
  useCallback,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  ActivityIndicator,
  Text,
  View,
} from "react-native";

import {
  useFocusEffect,
  useNavigation,
} from "@react-navigation/native";

import type {
  CompositeNavigationProp,
} from "@react-navigation/native";

import type {
  NativeStackNavigationProp,
} from "@react-navigation/native-stack";

import type {
  BottomTabNavigationProp,
} from "@react-navigation/bottom-tabs";

import { useTranslation } from "react-i18next";
import { FileText } from "lucide-react-native";

import Screen from "../../components/layout/Screen";
import ScreenHeader from "../../components/layout/ScreenHeader";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";

import ApplicationCard from "../../components/applications/ApplicationCard";
import ApplicationFilters from "../../components/applications/ApplicationFilters";

import {
  JKM_PROGRAM_CODES,
} from "../../constants/eligibility/eligibility";

import {
  getMyApplications,
} from "../../services/applications/applicationServices";

import {
  filterApplications,
  getApplicationFilterCategory,
} from "../../utils/applications/applicationUtils";

import type {
  ApplicationFilter,
} from "../../utils/applications/applicationUtils";

import type {
  ApplicationSummary,
  JkmProgramCode,
} from "../../types/applications";

import type {
  ApplicationsStackParamList,
  MainTabParamList,
} from "../../types/tabNavigator";

type ApplicationsNavigationProp = CompositeNavigationProp<
    NativeStackNavigationProp<
        ApplicationsStackParamList,
        "ApplicationsScreen"
    >,
    BottomTabNavigationProp<MainTabParamList, "Applications">
>;

function isJkmProgramCode(
    programCode: string
): programCode is JkmProgramCode {
  return JKM_PROGRAM_CODES.some(
      code => code === programCode
  );
}

export default function ApplicationsScreen() {
  const { t } = useTranslation();

  const navigation = useNavigation<ApplicationsNavigationProp>();
  const [applications, setApplications] = useState<ApplicationSummary[]>([]);
  const [selectedFilter, setSelectedFilter] = useState<ApplicationFilter>("all");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);

  const requestIdRef = useRef(0);
  const hasLoadedRef = useRef(false);
  const requestPendingRef = useRef(false);

  const loadApplications = useCallback(async (
      isRefresh = false
  ) => {
    if (requestPendingRef.current) {
      return;
    }

    requestPendingRef.current = true;

    const requestId = ++requestIdRef.current;

    try {
      if (isRefresh) {
        setRefreshing(true);
      } else if (!hasLoadedRef.current) {
        setLoading(true);
      }

      setError(false);

      const result = await getMyApplications();

      if (requestId !== requestIdRef.current) {
        return;
      }

      setApplications(result);

      hasLoadedRef.current = true;
      setHasLoaded(true);
    } catch (loadError) {
      if (requestId !== requestIdRef.current) {
        return;
      }

      if (__DEV__) {
        console.error(
            "[APPLICATIONS] Failed to load applications:",
            loadError,
        );
      }

      setError(true);
    } finally {
      if (requestId === requestIdRef.current) {
        requestPendingRef.current = false;

        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useFocusEffect(
      useCallback(() => {
        void loadApplications();

        return () => {
          requestIdRef.current += 1;
          requestPendingRef.current = false;
        };
      }, [loadApplications]),
  );

  const applicationCounts = useMemo<
      Record<ApplicationFilter, number>
  >(() => {
    const counts = {
      all: applications.length,
      in_progress: 0,
      submitted: 0,
    };

    applications.forEach(application => {
      const category =
          getApplicationFilterCategory(application);

      counts[category] += 1;
    });

    return counts;
  }, [applications]);

  const visibleApplications = useMemo(
      () => filterApplications(
          applications,
          selectedFilter
      ),
      [applications, selectedFilter],
  );

  const handleRefresh = () => {
    void loadApplications(true);
  };

  const handleBrowsePrograms = () => {
    navigation.navigate("Programs", {
      screen: "ProgramsScreen",
      params: {
        autoAssess: false,
      },
    });
  };

  const handleOpenApplication = (
      application: ApplicationSummary
  ) => {
    const programCode = application.programCode
        .trim()
        .toUpperCase();

    if (programCode === "STR") {
      navigation.navigate("StrApplication", {
        applicationId: application.id,
      });

      return;
    }

    if (isJkmProgramCode(programCode)) {
      navigation.navigate("JkmApplication", {
        programCode,
        applicationId: application.id,
      });
    }
  };

  if (loading && !hasLoaded) {
    return (
        <Screen
            scroll={false}
            header={
              <ScreenHeader
                  title={t("applications.title")}
                  description={t("applications.description")}
              />
            }
        >
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator
                size="large"
                color="#0352CE"
            />
          </View>
        </Screen>
    );
  }

  if (error && !hasLoaded) {
    return (
        <Screen
            scroll={false}
            header={
              <ScreenHeader
                  title={t("applications.title")}
                  description={t("applications.description")}
              />
            }
        >

          <View className="flex-1 items-center justify-center">
            <Text className="text-center text-base font-semibold text-foreground">
              {t("applications.errors.loadTitle")}
            </Text>

            <Text className="mt-2 text-center text-sm leading-5 text-muted-foreground">
              {t("applications.errors.loadDescription")}
            </Text>

            <View className="mt-5">
              <Button
                  onPress={() => void loadApplications()}
              >
                {t("common.retry")}
              </Button>
            </View>
          </View>
        </Screen>
    );
  }

  return (
      <Screen
          refreshing={refreshing}
          onRefresh={handleRefresh}
          header={
            <ScreenHeader
                title={t("applications.title")}
                description={t("applications.description")}
            />
          }
      >
        <View className="gap-4">
          {error && (
              <View
                  accessibilityLiveRegion="polite"
                  className="gap-3 rounded-xl border border-border bg-warning-background p-3"
              >
                <Text className="text-sm leading-5 text-warning-foreground">
                  {t("applications.errors.refreshDescription")}
                </Text>

                <View className="self-start">
                  <Button
                      variant="outline"
                      size="sm"
                      onPress={handleRefresh}
                  >
                    {t("common.retry")}
                  </Button>
                </View>
              </View>
          )}

          {applications.length > 0 && (
              <ApplicationFilters
                  selectedFilter={selectedFilter}
                  counts={applicationCounts}
                  onFilterChange={setSelectedFilter}
              />
          )}

          {applications.length === 0 ? (
              <Card>
                <View className="items-center py-6">
                  <View className="h-12 w-12 items-center justify-center rounded-full bg-info-background">
                    <FileText size={24} color="#0352CE" />
                  </View>

                  <Text className="mt-3 text-center text-base font-semibold text-foreground">
                    {t("applications.empty.title")}
                  </Text>

                  <Text className="mt-2 text-center text-sm leading-5 text-muted-foreground">
                    {t("applications.empty.description")}
                  </Text>

                  <View className="mt-4">
                    <Button
                        variant="outline"
                        onPress={handleBrowsePrograms}
                    >
                      {t("applications.actions.browsePrograms")}
                    </Button>
                  </View>
                </View>
              </Card>
          ) : visibleApplications.length === 0 ? (
              <View className="items-center px-3 py-10">
                <Text className="text-center text-base font-semibold text-foreground">
                  {t("applications.empty.filteredTitle")}
                </Text>

                <Text className="mt-2 text-center text-sm leading-5 text-muted-foreground">
                  {t(
                      selectedFilter === "in_progress"
                          ? "applications.empty.noInProgress"
                          : "applications.empty.noSubmitted"
                  )}
                </Text>

                <View className="mt-4">
                  <Button
                      variant="outline"
                      size="sm"
                      onPress={() => setSelectedFilter("all")}
                  >
                    {t("applications.actions.viewAll")}
                  </Button>
                </View>
              </View>
          ) : (
              <View className="gap-3">
                {visibleApplications.map(application => (
                    <ApplicationCard
                        key={application.id}
                        application={application}
                        onPress={handleOpenApplication}
                    />
                ))}
              </View>
          )}
        </View>
      </Screen>
  );
}
