import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
} from "react-native";
import {
  Bell,
  Bookmark,
  Building2,
  Wallet,
  type LucideIcon,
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
  hasReminder?: boolean;
  reminderLoading?: boolean;
  reminderDisabled?: boolean;
  onReminderPress?: () => void;
};

type HeaderActionProps = {
  icon: LucideIcon;
  label: string;
  selected?: boolean;
  loading?: boolean;
  disabled?: boolean;
  onPress: () => void;
};

// Render a program header action
function HeaderAction({
    icon: Icon,
    label,
    selected = false,
    loading = false,
    disabled = false,
    onPress
}: HeaderActionProps) {
  const isDisabled = loading || disabled;

  return (
      <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityState={{
            selected,
            disabled: isDisabled,
            busy: loading,
          }}
          onPress={onPress}
          disabled={isDisabled}
          hitSlop={8}
          className={`
            h-11
            w-11
            items-center
            justify-center
            rounded-full
            ${selected ? "bg-secondary" : "bg-surface"}
            ${isDisabled ? "opacity-50" : "active:opacity-70"}
          `}
      >
        {loading ? (
            <ActivityIndicator
                size="small"
                color="#0352CE"
            />
        ) : (
            <Icon
                size={22}
                color={selected ? "#0352CE" : "#626775"}
                fill={selected ? "#0352CE" : "none"}
                strokeWidth={1.8}
            />
        )}
      </Pressable>
  );
}

export default function ProgramDetailsHeader({
                                               name,
                                               provider,
                                               category,
                                               benefitSummary,
                                               isSaved = false,
                                               bookmarkLoading = false,
                                               bookmarkDisabled = false,
                                               onBookmarkPress,
                                               hasReminder = false,
                                               reminderLoading = false,
                                               reminderDisabled = false,
                                               onReminderPress
                                             }: ProgramDetailsHeaderProps) {
  const { t } = useTranslation();

  const bookmarkLabel = t(
      isSaved
          ? "programs.bookmarks.remove"
          : "programs.bookmarks.save"
  );

  const reminderLabel = t(
      hasReminder
          ? "reminders.actions.view"
          : "reminders.actions.set"
  );

  return (
      <View className="gap-4">

        {/* Program information */}
        <View className="gap-2">
          <View className="flex-row items-start gap-3">
            <Text
                accessibilityRole="header"
                className="flex-1 text-2xl font-bold leading-8 text-foreground"
            >
              {name}
            </Text>

            {(onReminderPress || onBookmarkPress) && (
                <View className="flex-row items-center gap-2">
                  {onReminderPress && (
                      <HeaderAction
                          icon={Bell}
                          label={reminderLabel}
                          selected={hasReminder}
                          loading={reminderLoading}
                          disabled={reminderDisabled}
                          onPress={onReminderPress}
                      />
                  )}

                  {onBookmarkPress && (
                      <HeaderAction
                          icon={Bookmark}
                          label={bookmarkLabel}
                          selected={isSaved}
                          loading={bookmarkLoading}
                          disabled={bookmarkDisabled}
                          onPress={onBookmarkPress}
                      />
                  )}
                </View>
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
