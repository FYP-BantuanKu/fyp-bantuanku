import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { Bookmark, Building2, ChevronRight } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import type { ProgramEligibilityStatus} from "../../types/programs";

import Card from "../ui/Card";
import Badge, { type BadgeProps } from "../ui/Badge";

export type ProgramCardProps = {
  name: string;
  provider: string;
  description: string;
  category?: string;
  benefitSummary?: string;
  status?: ProgramEligibilityStatus;
  isSaved?: boolean;
  bookmarkLoading?: boolean;
  bookmarkDisabled?: boolean;
  onPress?: () => void;
  onBookmarkPress?: () => void;
};

// Eligibility status presentation
const statusConfig: Record<
    ProgramEligibilityStatus,
    {
      labelKey: string;
      variant: NonNullable<BadgeProps["variant"]>;
    }
> = {
  potentially_eligible: {
    labelKey: "applications.eligibility.statuses.potentially_eligible",
    variant: "success",
  },

  potentially_ineligible: {
    labelKey: "applications.eligibility.statuses.potentially_ineligible",
    variant: "error",
  },

  insufficient_information: {
    labelKey: "applications.eligibility.statuses.insufficient_information",
    variant: "warning",
  },

  manual_verification: {
    labelKey: "applications.eligibility.statuses.manual_verification",
    variant: "info",
  },

  not_assessed: {
    labelKey: "programs.status.not_assessed",
    variant: "default",
  },

  assessment_failed: {
    labelKey: "programs.status.assessment_failed",
    variant: "error",
  },
};

export default function ProgramCard({
    name,
    provider,
    description,
    category,
    benefitSummary,
    status = "not_assessed",
    isSaved = false,
    bookmarkLoading = false,
    bookmarkDisabled = false,
    onPress,
    onBookmarkPress
}: ProgramCardProps) {
  const { t } = useTranslation();

  const currentStatus = statusConfig[status];

  return (
      <Card>
        <View className="mb-3 flex-row items-center justify-between">
          <View className="flex-1 pr-3">
            <Badge variant={currentStatus.variant}>
              {t(currentStatus.labelKey)}
            </Badge>
          </View>

          {onBookmarkPress && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t(
                    isSaved ? "programs.bookmarks.remove" : "programs.bookmarks.save"
                )}
                accessibilityState={{
                  selected: isSaved,
                  disabled: bookmarkLoading || bookmarkDisabled,
                  busy: bookmarkLoading
                }}
                onPress={onBookmarkPress}
                disabled={bookmarkLoading || bookmarkDisabled}
                hitSlop={8}
                className={`h-10 w-10 items-center justify-center rounded-full ${
                  isSaved ? "bg-secondary" : ""
                } ${bookmarkLoading || bookmarkDisabled ? "opacity-50" : ""}`}
              >
                {bookmarkLoading ? (
                    <ActivityIndicator
                        size="small"
                        color="#0352CE"
                    />
                ) : (
                    <Bookmark
                        size={22}
                        color={isSaved ? "#0352CE" : "#626775"}
                        fill={isSaved ? "#0352CE" : "none"}
                        strokeWidth={2}
                    />
                )}
              </Pressable>
          )}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={name}
          accessibilityHint={t("programs.viewDetails")}
          onPress={onPress}
          disabled={!onPress}
        >
          <View className="flex-row items-start">
            <View className="flex-1 pr-3">
              <Text className="text-lg font-semibold leading-6 text-foreground">
                {name}
              </Text>

              <View className="mt-2 flex-row items-center">
                <Building2
                  size={16}
                  color="#626775"
                  strokeWidth={2}
                />

                <Text className="ml-2 flex-1 text-sm text-muted-foreground">
                  {provider}
                </Text>
              </View>

              {category && (
                  <Text className="mt-1 text-xs text-muted-foreground">
                    {category}
                  </Text>
              )}

              <Text
                className="mt-1 text-xs text-muted-foreground"
                numberOfLines={3}
              >
                {description}
              </Text>
            </View>

            {onPress && (
                <View className="pt-1">
                  <ChevronRight
                    size={22}
                    color="#626775"
                    strokeWidth={2}
                  />
                </View>
            )}
          </View>

          {benefitSummary && (
              <View className="mt-4 border-t border-border pt-3">
                <Text className="text-sm font-medium leading-5 text-primary">
                  {benefitSummary}
                </Text>
              </View>
          )}
        </Pressable>
      </Card>
  );
}
