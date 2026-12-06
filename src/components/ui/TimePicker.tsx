import { useState } from "react";
import DateTimePicker, { DateTimePickerChangeEvent } from "@react-native-community/datetimepicker";
import { Platform, Pressable, Text, View } from "react-native";
import { Clock } from "lucide-react-native";
import { useTranslation } from "react-i18next";

import { getDateLocale } from "../../utils/dateUtils";

type TimeInputProps = {
  label?: string;
  value?: Date;
  onChange?: (time: Date) => void;
  placeholder?: string;
  error?: string;
  helperText?: string;
  required?: boolean;
  defaultPickerTime?: Date;
  disabled?: boolean;
};

export default function TimeInput({
    label,
    value,
    onChange,
    placeholder,
    error,
    helperText,
    required = false,
    defaultPickerTime,
    disabled = false
}: TimeInputProps) {
  const { t, i18n } = useTranslation();
  const [showPicker, setShowPicker] = useState(false);

  const handleValueChange = (
      _event: DateTimePickerChangeEvent,
      selectedTime: Date
  ) => {
    if (Platform.OS === "android") {
      setShowPicker(false);
    }

    onChange?.(selectedTime);
  };

  const handleDismiss = () => {
    setShowPicker(false);
  };

  const formatTime = (time: Date) => {
    const language = i18n.resolvedLanguage ?? i18n.language;

    return time.toLocaleTimeString(
        getDateLocale(language),
        {
          hour: "2-digit",
          minute: "2-digit",
        }
    );
  };

  const displayValue = value
      ? formatTime(value)
      : placeholder ?? t("reminders.form.selectTime");

  return (
      <View>
        {label && (
            <Text className="mb-2 text-sm font-medium text-foreground">
              {label}

              {required && (
                  <Text className="text-red-600">
                    {" *"}
                  </Text>
              )}
            </Text>
        )}

        <Pressable
            disabled={disabled}
            onPress={() => setShowPicker((previous) => !previous)}
            accessibilityRole="button"
            accessibilityLabel={label ?? t("reminders.form.selectTime")}
            accessibilityState={{
              disabled,
              expanded: showPicker,
            }}
            accessibilityValue={{
              text: displayValue,
            }}
            className={`
              min-h-12
              flex-row
              items-center
              justify-between
              rounded-xl
              border
              px-4
              ${
                error
                    ? "border-red-600"
                    : "border-border"
            }
              ${
                disabled
                    ? "bg-surface"
                    : "bg-background"
            }
            `}
        >
          <Text
              className={
                value
                    ? "text-base text-foreground"
                    : "text-base text-muted-foreground"
              }
          >
            {displayValue}
          </Text>

          <Clock
              size={20}
              color={
                disabled
                    ? "#9CA3AF"
                    : "#626775"
              }
          />
        </Pressable>

        {error ? (
            <Text className="mt-1.5 text-sm text-red-600">
              {error}
            </Text>
        ) : helperText ? (
            <Text className="mt-1.5 text-sm text-muted-foreground">
              {helperText}
            </Text>
        ) : null}

        {showPicker && !disabled && (
            <DateTimePicker
                value={value ?? defaultPickerTime ?? new Date()}
                mode="time"
                display={
                  Platform.OS === "ios" ? "spinner" : "default"
                }
                onValueChange={handleValueChange}
                onDismiss={handleDismiss}
            />
        )}

        {Platform.OS === "ios" && showPicker && !disabled && (
            <Pressable
                onPress={() => {
                  if (!value) {
                    onChange?.(defaultPickerTime ?? new Date());
                  }

                  setShowPicker(false);
                }}
                accessibilityRole="button"
                accessibilityLabel={t("common.done")}
                className="mt-2 self-end px-2 py-2"
                hitSlop={8}
            >
              <Text className="font-semibold text-primary">
                {t("common.done")}
              </Text>
            </Pressable>
        )}
      </View>
  );
}
