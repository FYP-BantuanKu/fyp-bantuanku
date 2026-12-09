import { Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import Svg, { Circle, Path } from "react-native-svg";

import {
  APPLICATION_STATUS_LABELS,
  EXTERNAL_PROVIDER_STATUS_LABELS
} from "../../../constants/applications/applications";

import { humanize } from "../../../utils/stringUtils";

import type {
  ApplicationSummary,
  ExternalApplicationProvider,
  ExternalProviderStatus,
  JkmSubmissionResult,
  StrSubmissionResult
} from "../../../types/applications";

export type ApplicationSummaryCardProps = {
  provider: ExternalApplicationProvider;
  application: ApplicationSummary | null;

  confirmation?:
      | JkmSubmissionResult
      | StrSubmissionResult
      | null;

  className?: string;
};

function ApplicationSummaryDecoration() {
  return (
      <View
          className="absolute -bottom-5 -right-5"
          pointerEvents="none"
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
      >
        <Svg
            width={200}
            height={200}
            viewBox="0 0 200 200"
            fill="none"
        >
          <Circle
              cx={120}
              cy={100}
              r={77}
              stroke="#FFFFFF"
              strokeWidth={1.5}
              opacity={0.1}
          />

          <Circle
              cx={120}
              cy={100}
              r={95}
              stroke="#FFFFFF"
              strokeWidth={1.5}
              opacity={0.08}
          />

          {/* Heart */}
          <Path
              d="M120 102 C83 79 97 56 120 75 C143 56 157 79 120 102Z"
              stroke="#FFFFFF"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={0.13}
          />

          {/* Helping hand */}
          <Path
              d="M57 127 L82 114 Q92 109 101 118 L116 128 L138 115 Q153 107 158 118 L127 147 Q116 157 103 152 L70 139 M54 121 L66 145"
              stroke="#FFFFFF"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={0.13}
          />

          {/* Decorative accents */}
          <Path
              d="M79 50 H87 M83 46 V54 M154 46 H164 M159 41 V51"
              stroke="#FFFFFF"
              strokeWidth={1.5}
              strokeLinecap="round"
              opacity={0.15}
          />
        </Svg>
      </View>
  );
}

export default function ApplicationSummaryCard({
    provider,
    application,
    confirmation = null,
    className = ""
}: ApplicationSummaryCardProps) {
  const { t } = useTranslation();

  if (!application) {
    return null;
  }

  const localStatusLabel = t(
      APPLICATION_STATUS_LABELS[application.status]
  );

  const providerStatus = confirmation?.providerStatus;

  const providerStatusLabel = providerStatus
      ? t(
          EXTERNAL_PROVIDER_STATUS_LABELS[
              providerStatus as ExternalProviderStatus
              ] ?? providerStatus,
          {
            defaultValue: humanize(providerStatus)
          }
      )
      : null;

  const statusLabel = providerStatusLabel ?? localStatusLabel;

  return (
      <View
          className={`relative gap-4 overflow-hidden rounded-2xl bg-primary p-4 ${className}`}
      >
        <ApplicationSummaryDecoration />

        <View className="flex-row items-start justify-between gap-3">
          <Text className="flex-1 text-sm font-semibold tracking-wide text-white/90">
            {application.programCode.toUpperCase()}
          </Text>

          <View className="max-w-[45%] shrink rounded-full bg-white/20 px-3 py-1.5">
            <Text className="text-center text-xs font-medium text-white">
              {statusLabel}
            </Text>
          </View>
        </View>

        <View className="gap-1">
          <Text className="text-xl font-bold text-white">
            {application.programName}
          </Text>

          <Text className="text-sm leading-5 text-white/90">
            {application.agency}
          </Text>
        </View>

        <View className="gap-1 border-t border-white/20 pt-3">
          <Text className="text-xs text-white/80">
            {t(`applications.${provider}.fields.applicationId`)}
          </Text>

          <Text
              className="text-xs font-medium text-white"
              selectable
          >
            {application.id}
          </Text>
        </View>
      </View>
  );
}
