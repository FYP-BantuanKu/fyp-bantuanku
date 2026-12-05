import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
} from "react-native";
import {
  Bookmark,
  Building2,
  Wallet,
} from "lucide-react-native";
import { useTranslation } from "react-i18next";

export type ProgramDetailsHeaderProps = {
  name: string;
  provider: string;
  category: string;
  benefitSummary: string;
  isSaved?: boolean;
  bookmarkLoading?: boolean;
  bookmarkDisabled?: boolean;
  onBookmarkPress?: () => void;
};

export default function ProgramDetailsHeader({
    name,
    provider,
    category,
    benefitSummary,
    isSaved = false,
    bookmarkLoading = false,
    bookmarkDisabled = false,
    onBookmarkPress
}: ProgramDetailsHeaderProps) {
  const { t } = useTranslation();

  const bookmarkLabel = t(
      isSaved
          ? "programs.bookmarks.remove"
          : "programs.bookmarks.save"
  );

  return (
      <View className="gap-4">

        {/* Program information */}
        <View className="gap-2">
          <View className="flex-row items-start gap-3">
            <Text className="flex-1 text-2xl font-bold leading-8 text-foreground">
              {name}
            </Text>

            {onBookmarkPress && (
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={bookmarkLabel}
                    accessibilityState={{
                      selected: isSaved,
                      disabled: bookmarkLoading || bookmarkDisabled,
                      busy: bookmarkLoading,
                    }}
                    onPress={onBookmarkPress}
                    disabled={bookmarkLoading || bookmarkDisabled}
                    hitSlop={8}
                    className={`
                      h-11
                      w-11
                      items-center
                      justify-center
                      rounded-full
                      ${isSaved ? "bg-secondary" : "bg-muted"}
                      ${bookmarkLoading || bookmarkDisabled ? "opacity-50" : "active:opacity-70"}
                    `}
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
                          strokeWidth={1.8}
                      />
                  )}
                </Pressable>
            )}
          </View>

          <View className="flex-row items-start gap-2">
            <Building2
                size={16}
                color="#626775"
                strokeWidth={1.8}
            />

            <Text className="flex-1 text-sm leading-5 text-muted-foreground">
              {provider}
            </Text>
          </View>

          <Text className="text-xs text-muted-foreground">
            {category}
          </Text>
        </View>

        {/* Assistance amount */}
        <View className="gap-2 rounded-xl bg-secondary p-4">
          <View className="flex-row items-center gap-2">
            <Wallet
                size={20}
                color="#0352CE"
                strokeWidth={1.8}
            />

            <Text className="flex-1 text-sm font-medium text-primary">
              {t("programs.details.assistanceAmount")}
            </Text>
          </View>

          <Text className="text-lg font-semibold leading-7 text-primary">
            {benefitSummary.trim() ||
                t("programs.details.informationUnavailable")}
          </Text>
        </View>
      </View>
  );
}
