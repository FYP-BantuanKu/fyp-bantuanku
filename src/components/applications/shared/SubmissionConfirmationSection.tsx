import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import {
  ChevronDown,
  ChevronUp,
  CircleCheck
} from "lucide-react-native";

import Alert from "../../ui/Alert";
import ApplicationDetailRow from "./ApplicationDetailRow";

import {
  EXTERNAL_PROVIDER_STATUS_LABELS
} from "../../../constants/applications/applications";

import { formatDateTime } from "../../../utils/dateUtils";
import { humanize } from "../../../utils/stringUtils";

import type {
  ExternalApplicationProvider,
  ExternalProviderStatus,
  JkmSubmissionResult,
  StrSubmissionResult,
} from "../../../types/applications";

export type SubmissionConfirmationSectionProps = {
  provider: ExternalApplicationProvider;

  confirmation:
      | JkmSubmissionResult
      | StrSubmissionResult
      | null;

  alreadySubmitted: boolean;

  defaultExpanded?: boolean;
  expanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
};

export default function SubmissionConfirmationSection({
    provider,
    confirmation,
    alreadySubmitted,
    defaultExpanded = false,
    expanded: controlledExpanded,
    onExpandedChange
}: SubmissionConfirmationSectionProps) {
  const { t, i18n } = useTranslation();

  const [internalExpanded, setInternalExpanded] =
      useState(defaultExpanded);

  const expanded = controlledExpanded ?? internalExpanded;

  const language =
      i18n.resolvedLanguage ?? i18n.language;

  const notAvailable = t(
      `applications.${provider}.messages.notAvailable`
  );

  const handleToggle = () => {
    const nextExpanded = !expanded;

    if (controlledExpanded === undefined) {
      setInternalExpanded(nextExpanded);
    }

    onExpandedChange?.(nextExpanded);
  };

  if (!confirmation) {
    if (!alreadySubmitted) {
      return null;
    }

    return (
        <Alert
            variant="success"
            title={t(
                `applications.${provider}.messages.alreadySubmittedTitle`
            )}
        >
          {t(
              `applications.${provider}.messages.alreadySubmittedDescription`
          )}
        </Alert>
    );
  }

  const providerStatus = confirmation.providerStatus;

  const providerStatusLabel = providerStatus
      ? t(
          EXTERNAL_PROVIDER_STATUS_LABELS[
              providerStatus as ExternalProviderStatus
              ] ?? providerStatus,
          {
            defaultValue: humanize(providerStatus)
          }
      )
      : notAvailable;

  const submittedAt = formatDateTime(
      confirmation.submittedAt,
      language,
      notAvailable
  );

  const detailsTitle = t(
      `applications.${provider}.sections.submissionConfirmation`
  );

  return (
      <View className="overflow-hidden rounded-xl border border-border bg-background">
        <View className="gap-4 p-4">
          <View className="flex-row items-center gap-3">
            <View className="h-11 w-11 items-center justify-center rounded-full bg-success-background">
              <CircleCheck
                  size={24}
                  color="#16A34A"
              />
            </View>

            <View className="flex-1 gap-1">
              <Text className="text-base font-semibold text-success-foreground">
                {t(
                    `applications.${provider}.messages.successTitle`
                )}
              </Text>

              <Text className="text-xs text-muted-foreground">
                {t(
                    `applications.${provider}.fields.submittedAt`
                )}: {submittedAt}
              </Text>
            </View>
          </View>

          <View className="gap-1 rounded-lg bg-success-background p-3">
            <Text className="text-xs font-medium text-success-foreground">
              {t(
                  `applications.${provider}.fields.referenceNo`
              )}
            </Text>

            <Text
                className="text-lg font-semibold text-success-foreground"
                selectable
            >
              {confirmation.referenceNo}
            </Text>
          </View>
        </View>

        <Pressable
            onPress={handleToggle}
            accessibilityRole="button"
            accessibilityLabel={detailsTitle}
            accessibilityState={{ expanded }}
            className="flex-row items-center justify-between gap-3 border-t border-border px-4 py-3"
        >
          <Text className="flex-1 text-sm font-medium text-foreground">
            {detailsTitle}
          </Text>

          {expanded ? (
              <ChevronUp size={20} color="#626775" />
          ) : (
              <ChevronDown size={20} color="#626775" />
          )}
        </Pressable>

        {expanded && (
            <View className="gap-2 px-4 pb-4">
              <ApplicationDetailRow
                  label={t(
                      `applications.${provider}.fields.providerApplicationId`
                  )}
                  value={confirmation.providerApplicationId}
                  fallback={notAvailable}
              />

              <ApplicationDetailRow
                  label={t(
                      `applications.${provider}.fields.providerStatus`
                  )}
                  value={providerStatusLabel}
                  fallback={notAvailable}
              />

              {confirmation.alreadySubmitted && (
                  <Alert variant="info">
                    {t(
                        `applications.${provider}.messages.existingConfirmation`
                    )}
                  </Alert>
              )}
            </View>
        )}
      </View>
  );
}
