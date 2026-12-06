import { useState } from "react";
import DateTimePicker, { DateTimePickerChangeEvent } from "@react-native-community/datetimepicker";
import { Platform, Pressable, Text, View } from "react-native";
import { CalendarDays, ChevronRight } from "lucide-react-native";
import { useTranslation } from "react-i18next";

import { getDateLocale } from "../../utils/dateUtils";

type DateInputProps = {
  label?: string;
  value?: Date;
  onChange?: (date: Date) => void;
  placeholder?: string;
  error?: string;
  helperText?: string;
  required?: boolean;
  minimumDate?: Date;
  maximumDate?: Date;
  defaultPickerDate?: Date;
  disabled?: boolean;
  expanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  compact?: boolean;
};

export default function DateInput({
    label,
    value,
    onChange,
    placeholder,
    error,
    helperText,
    required = false,
    minimumDate,
    maximumDate,
    defaultPickerDate,
    disabled = false,
    expanded,
    onExpandedChange,
    compact = false
}: DateInputProps) {
  const { t, i18n } = useTranslation();

  const [internalExpanded, setInternalExpanded] = useState(false);
  const [pickerDate, setPickerDate] = useState<Date>();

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

    let initialDate = new Date(
        value ?? defaultPickerDate ?? new Date()
    );

    if (minimumDate && initialDate < minimumDate) {
      initialDate = new Date(minimumDate);
    }

    if (maximumDate && initialDate > maximumDate) {
      initialDate = new Date(maximumDate);
    }

    setPickerDate(initialDate);
    updateExpanded(true);
  };

  const handleValueChange = (
      _event: DateTimePickerChangeEvent,
      selectedDate: Date
  ) => {
    setPickerDate(selectedDate);

    if (Platform.OS === "android") {
      updateExpanded(false);
    }

    onChange?.(selectedDate);
  };

  const handleDismiss = () => {
    updateExpanded(false);
  };

  const handleDone = () => {
    if (pickerDate) {
      onChange?.(pickerDate);
    }

    updateExpanded(false);
  };

  const formatDate = (
      date: Date
  ) => {
    const language = i18n.resolvedLanguage ?? i18n.language;

    return date.toLocaleDateString(
        getDateLocale(language),
        {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        }
    );
  };

  const displayValue = value
      ? formatDate(value)
      : placeholder ?? t("common.selectDate");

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
            accessibilityLabel={label ?? t("common.selectDate")}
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
                <CalendarDays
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

                <CalendarDays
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

        {showPicker && !disabled && pickerDate && (
            <DateTimePicker
                value={pickerDate}
                mode="date"
                display={
                  Platform.OS === "ios" ? "spinner" : "default"
                }
                minimumDate={minimumDate}
                maximumDate={maximumDate}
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
