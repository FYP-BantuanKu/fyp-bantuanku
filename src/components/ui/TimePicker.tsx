import { useState } from "react";
import DateTimePicker, { DateTimePickerChangeEvent } from "@react-native-community/datetimepicker";
import { Platform, Pressable, Text, View } from "react-native";
import { ChevronRight, Clock } from "lucide-react-native";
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
  minimumTime?: Date;
  onInvalidTime?: () => void;
  disabled?: boolean;
  expanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  compact?: boolean;
};

// Compare time values without their dates
const getMinutesOfDay = (
    time: Date
): number => {
  return time.getHours() * 60 + time.getMinutes();
};

// Check the minimum selectable time
const isBeforeMinimumTime = (
    time: Date,
    minimumTime?: Date
): boolean => {
  return minimumTime !== undefined &&
      getMinutesOfDay(time) < getMinutesOfDay(minimumTime);
};

// Align the time with the minimum time date
const alignTimeDate = (
    time: Date,
    referenceDate?: Date
): Date => {
  const alignedTime = new Date(referenceDate ?? time);

  alignedTime.setHours(
      time.getHours(),
      time.getMinutes(),
      0,
      0
  );

  return alignedTime;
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
    disabled = false,
    minimumTime,
    onInvalidTime,
    expanded,
    onExpandedChange,
    compact = false
}: TimeInputProps) {
  const { t, i18n } = useTranslation();

  const [internalExpanded, setInternalExpanded] = useState(false);
  const [pickerTime, setPickerTime] = useState<Date>();

  const showPicker = expanded ?? internalExpanded;

  // Support controlled and standalone expansion
  const updateExpanded = (
      nextExpanded: boolean
  ) => {
    if (expanded === undefined) {
      setInternalExpanded(nextExpanded);
    }

    onExpandedChange?.(nextExpanded);
  };

  // Keep the initial picker value stable
  const handleOpen = () => {
    if (showPicker) {
      updateExpanded(false);
      return;
    }

    let initialTime = alignTimeDate(
        value ?? defaultPickerTime ?? new Date(),
        minimumTime
    );

    if (
        minimumTime &&
        isBeforeMinimumTime(initialTime, minimumTime)
    ) {
      initialTime = new Date(minimumTime);
    }

    setPickerTime(initialTime);
    updateExpanded(true);
  };

  // Validate the selected time
  const commitTime = (
      selectedTime: Date
  ): boolean => {
    const normalizedTime = alignTimeDate(
        selectedTime,
        minimumTime
    );

    if (isBeforeMinimumTime(normalizedTime, minimumTime)) {
      onInvalidTime?.();
      return false;
    }

    setPickerTime(normalizedTime);
    onChange?.(normalizedTime);

    return true;
  };

  const handleValueChange = (
      _event: DateTimePickerChangeEvent,
      selectedTime: Date
  ) => {
    if (Platform.OS === "android") {
      updateExpanded(false);
    }

    commitTime(selectedTime);
  };

  const handleDismiss = () => {
    updateExpanded(false);
  };

  const handleDone = () => {
    if (pickerTime && !commitTime(pickerTime)) {
      return;
    }

    updateExpanded(false);
  };

  const formatTime = (
      time: Date
  ) => {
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
        {!compact && label && (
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
            onPress={handleOpen}
            accessibilityRole="button"
            accessibilityLabel={label ?? t("reminders.form.selectTime")}
            accessibilityState={{
              disabled,
              expanded: showPicker,
            }}
            accessibilityValue={{
              text: displayValue,
            }}
            className={
              compact
                  ? `
                    min-h-16
                    flex-row
                    items-center
                    gap-3
                    px-4
                    py-3
                    ${disabled ? "opacity-50" : "active:opacity-70"}
                  `
                  : `
                    min-h-12
                    flex-row
                    items-center
                    justify-between
                    rounded-xl
                    border
                    px-4
                    ${error ? "border-red-600" : "border-border"}
                    ${disabled ? "bg-surface" : "bg-background"}
                  `
            }
        >
          {compact ? (
              <>
                <Clock
                    size={22}
                    color={
                      disabled
                          ? "#9CA3AF"
                          : "#0352CE"
                    }
                />

                <View className="flex-1 gap-0.5">
                  {label && (
                      <Text className="text-sm text-muted-foreground">
                        {label}

                        {required && (
                            <Text className="text-red-600">
                              {" *"}
                            </Text>
                        )}
                      </Text>
                  )}

                  <Text
                      className={
                        value
                            ? "text-base font-medium text-foreground"
                            : "text-base text-muted-foreground"
                      }
                  >
                    {displayValue}
                  </Text>
                </View>

                <ChevronRight
                    size={18}
                    color="#626775"
                />
              </>
          ) : (
              <>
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
              </>
          )}
        </Pressable>

        {error ? (
            <Text
                className={`
                  text-sm
                  text-red-600
                  ${compact ? "px-4 pb-3" : "mt-1.5"}
                `}
                accessibilityRole="alert"
            >
              {error}
            </Text>
        ) : helperText ? (
            <Text
                className={`
                  text-sm
                  text-muted-foreground
                  ${compact ? "px-4 pb-3" : "mt-1.5"}
                `}
            >
              {helperText}
            </Text>
        ) : null}

        {showPicker && !disabled && pickerTime && (
            <DateTimePicker
                value={pickerTime}
                mode="time"
                display={
                  Platform.OS === "ios" ? "spinner" : "default"
                }
                minimumDate={
                  Platform.OS === "ios"
                      ? minimumTime
                      : undefined
                }
                themeVariant={
                  Platform.OS === "ios" ? "light" : undefined
                }
                textColor={
                  Platform.OS === "ios" ? "#1E1E2E" : undefined
                }
                onValueChange={handleValueChange}
                onDismiss={handleDismiss}
            />
        )}

        {Platform.OS === "ios" && showPicker && !disabled && (
            <Pressable
                onPress={handleDone}
                accessibilityRole="button"
                accessibilityLabel={t("common.done")}
                className={`
                  mt-2
                  self-end
                  px-2
                  py-2
                  ${compact ? "mr-2 mb-2" : ""}
                `}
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
