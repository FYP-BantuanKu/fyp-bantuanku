import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
} from "react-native";
import {
  Bell,
  ChevronRight,
} from "lucide-react-native";
import { useTranslation } from "react-i18next";

import type { ProgramReminder } from "../../types/reminders";
import { formatDateTime } from "../../utils/dateUtils";

import Card from "../ui/Card";

export type ReminderCardProps = {
  reminder: ProgramReminder;
  loading?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  onCancel: () => void;
};

export default function ReminderCard({
    reminder,
    loading = false,
    disabled = false,
    onPress,
    onCancel
}: ReminderCardProps) {
  const { t, i18n } = useTranslation();

  const language = i18n.resolvedLanguage ?? i18n.language;

  const scheduledDateTime = formatDateTime(
      reminder.reminderAt,
      language,
      t("common.notProvided")
  );

  const scheduledLabel = t(
      "reminders.status.scheduledFor",
      {
        dateTime: scheduledDateTime,
      }
  );

  const isDisabled = loading || disabled;

  return (
      <Card>
        {/* Reminder information */}
        <Pressable
            accessibilityRole={onPress ? "button" : undefined}
            accessibilityLabel={`${reminder.title}. ${scheduledLabel}`}
            accessibilityHint={
              onPress
                  ? t("programs.viewDetails")
                  : undefined
            }
            onPress={onPress}
            disabled={!onPress || loading}
        >
          <View className="flex-row items-start gap-3">
            <View className="h-10 w-10 items-center justify-center rounded-full bg-secondary">
              <Bell
                  size={20}
                  color="#0352CE"
                  strokeWidth={1.8}
              />
            </View>

            <View className="flex-1 gap-1">
              <Text className="text-base font-semibold leading-6 text-foreground">
                {reminder.title}
              </Text>

              <Text className="text-sm leading-5 text-muted-foreground">
                {scheduledLabel}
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
        </Pressable>

        {/* Cancellation action */}
        <View className="mt-3 items-end border-t border-border pt-2">
          <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                `${t("reminders.actions.cancel")}: ${reminder.title}`
              }
              accessibilityState={{
                disabled: isDisabled,
                busy: loading,
              }}
              disabled={isDisabled}
              onPress={onCancel}
              className={`
                min-h-11
                flex-row
                items-center
                justify-center
                gap-2
                rounded-lg
                px-3
                py-2
                ${isDisabled ? "opacity-50" : "active:opacity-70"}
              `}
          >
            {loading && (
                <ActivityIndicator
                    size="small"
                    color="#F5222D"
                />
            )}

            <Text className="shrink text-sm font-medium text-accent-red">
              {t("reminders.actions.cancel")}
            </Text>
          </Pressable>
        </View>
      </Card>
  );
}
