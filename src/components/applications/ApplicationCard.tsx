import {
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from "react-native";

import { useTranslation } from "react-i18next";
import { ChevronRight, FileText } from "lucide-react-native";

import Card from "../ui/Card";
import Badge from "../ui/Badge";

import {
  canOpenApplication,
  getApplicationActionLabel,
  getApplicationStatusLabel,
  getApplicationStatusVariant,
  getApplicationUpdatedAt,
} from "../../utils/applications/applicationUtils";

import { formatDate } from "../../utils/dateUtils";

import type {
  ApplicationSummary,
} from "../../types/applications";

type ApplicationCardProps = {
  application: ApplicationSummary;
  onPress: (application: ApplicationSummary) => void;
};

export default function ApplicationCard({
    application,
    onPress
}: ApplicationCardProps) {
  const { t, i18n } = useTranslation();
  const { width, fontScale } = useWindowDimensions();

  const language = i18n.resolvedLanguage ?? i18n.language;

  const useVerticalLayout = width < 360 || fontScale >= 1.3;

  const statusLabel = t(
      getApplicationStatusLabel(application)
  );

  const statusVariant =
      getApplicationStatusVariant(application);

  const actionLabel = t(
      getApplicationActionLabel(application)
  );

  const updatedAt = formatDate(
      getApplicationUpdatedAt(application),
      language,
      t("common.notProvided")
  );

  const programMetadata = [
    application.programCode.trim().toUpperCase(),
    application.agency,
  ].filter(Boolean).join(" · ");

  return (
      <Card>
        <View className="gap-3">
          <View className="flex-row items-start gap-3">
            <View
                accessible={false}
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                className="h-10 w-10 items-center justify-center rounded-lg bg-info-background"
            >
              <FileText size={20} color="#0352CE" />
            </View>

            <View className="flex-1 gap-1">
              <Text className="text-sm font-semibold text-foreground">
                {application.programName}
              </Text>

              {!!programMetadata && (
                  <Text className="text-xs text-muted-foreground">
                    {programMetadata}
                  </Text>
              )}
            </View>
          </View>

          <View
              className={`gap-2 ${
                  useVerticalLayout
                      ? "items-start"
                      : "flex-row flex-wrap items-center justify-between"
              }`}
          >
            <Badge
                variant={statusVariant}
                className="max-w-full"
            >
              {statusLabel}
            </Badge>

            <Text
                accessibilityLabel={`${t(
                    "applications.lastUpdated"
                )}: ${updatedAt}`}
                className="text-xs text-muted-foreground"
            >
              {updatedAt}
            </Text>
          </View>

          {canOpenApplication(application) && (
              <>
                <View className="h-px bg-border" />

                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${actionLabel}: ${application.programName}`}
                    onPress={() => onPress(application)}
                    className="min-h-11 flex-row items-center justify-between gap-2 active:opacity-60"
                >
                  <Text className="flex-1 text-sm font-medium text-primary">
                    {actionLabel}
                  </Text>

                  <ChevronRight
                      size={18}
                      color="#0352CE"
                  />
                </Pressable>
              </>
          )}
        </View>
      </Card>
  );
}
