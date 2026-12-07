import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import {
  ChevronRight,
  ExternalLink,
  Info,
  RefreshCw,
} from "lucide-react-native";
import { useTranslation } from "react-i18next";

import type {
  UseMalaysiaStatisticsResult,
} from "../../hooks/home/useMalaysiaStatistics";

import {
  STATISTICS_SOURCE_URLS,
} from "../../constants/statistics/statistics";

import MalaysiaSkylineIllustration from "./MalaysiaSkylineIllustration";
import Modal from "../ui/Modal";
import Button from "../ui/Button";

type MalaysiaStatisticsCardProps = {
  statistics: UseMalaysiaStatisticsResult;
};

type StatisticItemProps = {
  label: string;
  value: string;
  year?: string;
  featured?: boolean;
};

type StatisticDetailRowProps = {
  label: string;
  value: string;
};

type StatisticsSourceLinkProps = {
  label: string;
  onPress: () => void;
};

// Format national household income in Malaysian Ringgit
const formatIncome = (value: number): string => {
  return `RM ${value.toLocaleString("en-MY", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
};

// DOSM poverty values are already expressed as percentages
const formatPercentage = (value: number): string => {
  return `${value.toLocaleString("en-MY", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}%`;
};

function StatisticItem({
    label,
    value,
    year,
    featured = false
}: StatisticItemProps) {
  return (
      <View className="flex-1">
        <Text className="text-sm leading-5 text-muted-foreground">
          {label}
        </Text>

        <Text
            className={
              featured
                  ? "mt-1 text-3xl font-bold text-primary"
                  : "mt-1 text-xl font-semibold text-foreground"
            }
        >
          {value}
        </Text>

        {year && (
            <Text className="mt-1 text-xs text-muted-foreground">
              {year}
            </Text>
        )}
      </View>
  );
}

function StatisticDetailRow({
                              label,
                              value
                            }: StatisticDetailRowProps) {
  return (
      <View className="flex-row items-start gap-3 py-2">
        <Text className="flex-1 text-sm leading-5 text-muted-foreground">
          {label}
        </Text>

        <Text className="shrink text-right text-base font-semibold text-foreground">
          {value}
        </Text>
      </View>
  );
}

function StatisticsSourceLink({
                                label,
                                onPress
                              }: StatisticsSourceLinkProps) {
  return (
      <Pressable
          onPress={onPress}
          accessibilityRole="link"
          accessibilityLabel={label}
          className="min-h-11 flex-row items-center gap-2 py-2 active:opacity-70"
      >
        <Text className="flex-1 text-sm font-medium text-primary">
          {label}
        </Text>

        <ExternalLink size={16} color="#0352CE" />
      </Pressable>
  );
}

export default function MalaysiaStatisticsCard({
                                                 statistics
                                               }: MalaysiaStatisticsCardProps) {
  const { t } = useTranslation();
  const { width, height, fontScale } = useWindowDimensions();

  const [detailsVisible, setDetailsVisible] = useState(false);

  const {
    householdIncome,
    poverty,
    loading,
    refreshing,
    hasData,
    hasError,
    isStale,
    refresh,
  } = statistics;

  const incomeData = householdIncome?.data;
  const povertyData = poverty?.data;

  const unavailable = t("home.statistics.unavailable");

  const useVerticalLayout =
      width < 360 || fontScale >= 1.3;

  const showIllustration = !useVerticalLayout;

  const modalContentHeight = Math.min(
      520,
      height * 0.55
  );

  const medianIncome = incomeData
      ? formatIncome(incomeData.medianIncome)
      : unavailable;

  const meanIncome = incomeData
      ? formatIncome(incomeData.meanIncome)
      : unavailable;

  const absolutePoverty = povertyData
      ? formatPercentage(povertyData.absolutePovertyRate)
      : unavailable;

  const hardcorePoverty = povertyData
      ? formatPercentage(povertyData.hardcorePovertyRate)
      : unavailable;

  const relativePoverty = povertyData
      ? formatPercentage(povertyData.relativePovertyRate)
      : unavailable;

  const incomeYear = incomeData
      ? t("home.statistics.reportingYear", {
        year: incomeData.year,
      })
      : undefined;

  const povertyYear = povertyData
      ? t("home.statistics.reportingYear", {
        year: povertyData.year,
      })
      : undefined;

  const notice = hasError
      ? t("home.statistics.partialError")
      : isStale
          ? t("home.statistics.staleNotice")
          : null;

  const handleRefresh = () => {
    if (!loading && !refreshing) {
      void refresh();
    }
  };

  const handleOpenSource = async (
      url: string
  ): Promise<void> => {
    try {
      await Linking.openURL(url);
    } catch (error) {
      if (__DEV__) {
        console.error(
            "Failed to open statistics source:",
            error
        );
      }

      Alert.alert(
          t("common.error"),
          t("home.statistics.sourceError")
      );
    }
  };

  return (
      <View>
        <Text
            accessibilityRole="header"
            className="text-lg font-semibold text-foreground"
        >
          {t("home.statistics.title")}
        </Text>

        <View className="mt-3 rounded-2xl border border-border bg-[#F8FAFD] p-4">
          {loading && !hasData ? (
              <View
                  accessibilityLiveRegion="polite"
                  className="items-center gap-3 py-6"
              >
                <ActivityIndicator
                    size="small"
                    color="#0352CE"
                />

                <Text className="text-center text-sm text-muted-foreground">
                  {t("home.statistics.loading")}
                </Text>
              </View>
          ) : !hasData ? (
              <View className="items-center gap-3 py-4">
                <Info size={24} color="#626775" />

                <Text className="text-center text-sm leading-5 text-muted-foreground">
                  {t("home.statistics.loadError")}
                </Text>

                <Button
                    variant="outline"
                    size="sm"
                    loading={refreshing}
                    onPress={handleRefresh}
                >
                  {t("common.retry")}
                </Button>
              </View>
          ) : (
              <>
                {/* Featured statistic */}
                <View className="flex-row items-center gap-2">
                  <StatisticItem
                      label={t("home.statistics.medianIncome")}
                      value={medianIncome}
                      year={incomeYear}
                      featured
                  />

                  {showIllustration && (
                      <View
                          accessible={false}
                          accessibilityElementsHidden
                          importantForAccessibility="no-hide-descendants"
                      >
                        <MalaysiaSkylineIllustration />
                      </View>
                  )}
                </View>

                <View className="my-4 h-px bg-border" />

                {/* Additional summary statistics */}
                <View
                    className={
                      useVerticalLayout
                          ? "gap-4"
                          : "flex-row items-start gap-3"
                    }
                >
                  <StatisticItem
                      label={t("home.statistics.meanIncome")}
                      value={meanIncome}
                      year={incomeYear}
                  />

                  <View
                      className={
                        useVerticalLayout
                            ? "h-px bg-border"
                            : "w-px self-stretch bg-border"
                      }
                  />

                  <StatisticItem
                      label={t("home.statistics.absolutePoverty")}
                      value={absolutePoverty}
                      year={povertyYear}
                  />
                </View>

                {/* Cache or partial-data notice */}
                {notice && (
                    <View className="mt-4 gap-2 rounded-lg bg-info-background p-3">
                      <View className="flex-row items-start gap-2">
                        <Info size={16} color="#0352CE" />

                        <Text className="flex-1 text-xs leading-5 text-muted-foreground">
                          {notice}
                        </Text>
                      </View>

                      <Pressable
                          onPress={handleRefresh}
                          disabled={refreshing}
                          accessibilityRole="button"
                          accessibilityState={{
                            disabled: refreshing,
                            busy: refreshing,
                          }}
                          className="min-h-11 flex-row items-center gap-2"
                      >
                        {refreshing ? (
                            <ActivityIndicator
                                size="small"
                                color="#0352CE"
                            />
                        ) : (
                            <RefreshCw
                                size={16}
                                color="#0352CE"
                            />
                        )}

                        <Text className="text-sm font-medium text-primary">
                          {t("common.retry")}
                        </Text>
                      </Pressable>
                    </View>
                )}

                <View className="mt-4 h-px bg-border" />

                {/* Source and details */}
                <View
                    className={
                      useVerticalLayout
                          ? "mt-2 gap-1"
                          : "mt-2 flex-row flex-wrap items-center justify-between gap-2"
                    }
                >
                  <Text className="text-xs text-muted-foreground">
                    {t("home.statistics.source")}
                  </Text>

                  <Pressable
                      onPress={() => setDetailsVisible(true)}
                      accessibilityRole="button"
                      accessibilityLabel={t("home.statistics.viewStatistics")}
                      className="min-h-11 flex-row items-center gap-1 active:opacity-70"
                  >
                    <Text className="shrink text-sm font-medium text-primary">
                      {t("home.statistics.viewStatistics")}
                    </Text>

                    <ChevronRight
                        size={18}
                        color="#0352CE"
                    />
                  </Pressable>
                </View>
              </>
          )}
        </View>

        {/* Detailed national statistics */}
        <Modal
            visible={detailsVisible}
            title={t("home.statistics.detailsTitle")}
            onClose={() => setDetailsVisible(false)}
            showCloseButton={false}
        >
          <ScrollView
              style={{
                maxHeight: modalContentHeight,
              }}
              showsVerticalScrollIndicator
              nestedScrollEnabled
          >
            {/* Household income */}
            <View>
              <Text className="text-base font-semibold text-foreground">
                {t("home.statistics.householdIncome")}
              </Text>

              {incomeYear && (
                  <Text className="mt-1 text-xs text-muted-foreground">
                    {incomeYear}
                  </Text>
              )}

              <View className="mt-2">
                <StatisticDetailRow
                    label={t("home.statistics.medianIncome")}
                    value={medianIncome}
                />

                <StatisticDetailRow
                    label={t("home.statistics.meanIncome")}
                    value={meanIncome}
                />
              </View>

              <StatisticsSourceLink
                  label={t("home.statistics.incomeSource")}
                  onPress={() => {
                    void handleOpenSource(
                        STATISTICS_SOURCE_URLS.householdIncome
                    );
                  }}
              />
            </View>

            <View className="my-4 h-px bg-border" />

            {/* Poverty */}
            <View>
              <Text className="text-base font-semibold text-foreground">
                {t("home.statistics.poverty")}
              </Text>

              {povertyYear && (
                  <Text className="mt-1 text-xs text-muted-foreground">
                    {povertyYear}
                  </Text>
              )}

              <View className="mt-2">
                <StatisticDetailRow
                    label={t("home.statistics.absolutePoverty")}
                    value={absolutePoverty}
                />

                <StatisticDetailRow
                    label={t("home.statistics.hardcorePoverty")}
                    value={hardcorePoverty}
                />

                <StatisticDetailRow
                    label={t("home.statistics.relativePoverty")}
                    value={relativePoverty}
                />
              </View>

              <StatisticsSourceLink
                  label={t("home.statistics.povertySource")}
                  onPress={() => {
                    void handleOpenSource(
                        STATISTICS_SOURCE_URLS.poverty
                    );
                  }}
              />
            </View>

            <View className="my-4 h-px bg-border" />

            {/* Data source and disclaimer */}
            <View className="gap-2">
              <Text className="text-sm font-medium text-foreground">
                {t("home.statistics.sourceFull")}
              </Text>

              {isStale && (
                  <Text className="text-xs leading-5 text-muted-foreground">
                    {t("home.statistics.staleNotice")}
                  </Text>
              )}

              <Text className="text-xs leading-5 text-muted-foreground">
                {t("home.statistics.disclaimer")}
              </Text>
            </View>
          </ScrollView>

          <View className="mt-5">
            <Button
                onPress={() => setDetailsVisible(false)}
                fullWidth
            >
              {t("common.close")}
            </Button>
          </View>
        </Modal>
      </View>
  );
}
