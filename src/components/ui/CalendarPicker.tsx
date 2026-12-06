import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
} from "lucide-react-native";
import { useTranslation } from "react-i18next";

import {
  formatDate,
  getDateLocale,
  isValidDate,
  toDateOnlyString,
} from "../../utils/dateUtils";

type CalendarPickerProps = {
  label?: string;
  value?: Date;
  onChange?: (date: Date) => void;
  placeholder?: string;
  minimumDate?: Date;
  maximumDate?: Date;
  error?: string;
  disabled?: boolean;
  expanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
};

// Get the beginning of a day
const getDayStart = (
    date: Date
): Date => {
  return new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate()
  );
};

// Get the beginning of a month
const getMonthStart = (
    date: Date
): Date => {
  return new Date(
      date.getFullYear(),
      date.getMonth(),
      1
  );
};

// Shift the displayed month
const shiftMonth = (
    date: Date,
    offset: number
): Date => {
  return new Date(
      date.getFullYear(),
      date.getMonth() + offset,
      1
  );
};

// Generate calendar cells starting on Monday
const getCalendarDays = (
    month: Date
): (Date | null)[] => {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();

  const firstDay = new Date(year, monthIndex, 1);
  const daysInMonth = new Date(
      year,
      monthIndex + 1,
      0
  ).getDate();

  const leadingDays = (firstDay.getDay() + 6) % 7;
  const totalCells = Math.ceil(
      (leadingDays + daysInMonth) / 7
  ) * 7;

  return Array.from(
      { length: totalCells },
      (_, index) => {
        const day = index - leadingDays + 1;

        return day >= 1 && day <= daysInMonth
            ? new Date(year, monthIndex, day)
            : null;
      }
  );
};

// Check whether a date is selectable
const isDateAvailable = (
    date: Date,
    minimumDate?: Date,
    maximumDate?: Date
): boolean => {
  const timestamp = getDayStart(date).getTime();

  if (
      minimumDate &&
      timestamp < getDayStart(minimumDate).getTime()
  ) {
    return false;
  }

  if (
      maximumDate &&
      timestamp > getDayStart(maximumDate).getTime()
  ) {
    return false;
  }

  return true;
};

export default function CalendarPicker({
    label,
    value,
    onChange,
    placeholder,
    minimumDate,
    maximumDate,
    error,
    disabled = false,
    expanded,
    onExpandedChange
}: CalendarPickerProps) {
  const { t, i18n } = useTranslation();

  const language = i18n.resolvedLanguage ?? i18n.language;
  const locale = getDateLocale(language);

  const [internalExpanded, setInternalExpanded] = useState(false);
  const [displayedMonth, setDisplayedMonth] = useState(() =>
      getMonthStart(value ?? minimumDate ?? new Date())
  );

  const showCalendar = expanded ?? internalExpanded;

  const calendarDays = getCalendarDays(displayedMonth);

  const selectedDateKey = toDateOnlyString(value);
  const todayKey = toDateOnlyString(new Date());

  const previousMonth = shiftMonth(displayedMonth, -1);
  const nextMonth = shiftMonth(displayedMonth, 1);

  const canGoPrevious = !minimumDate ||
      previousMonth.getTime() >=
      getMonthStart(minimumDate).getTime();

  const canGoNext = !maximumDate ||
      nextMonth.getTime() <=
      getMonthStart(maximumDate).getTime();

  const monthLabel = displayedMonth.toLocaleDateString(
      locale,
      {
        month: "long",
        year: "numeric",
      }
  );

  const displayValue = value && isValidDate(value)
      ? formatDate(value, language)
      : placeholder ?? t("common.selectDate");

  // Generate localized weekday labels
  const weekdays = Array.from(
      { length: 7 },
      (_, index) => {
        const weekday = new Date(2026, 0, 5 + index);

        return weekday.toLocaleDateString(
            locale,
            { weekday: "short" }
        );
      }
  );

  // Support controlled and standalone expansion
  const updateExpanded = (
      nextExpanded: boolean
  ) => {
    if (expanded === undefined) {
      setInternalExpanded(nextExpanded);
    }

    onExpandedChange?.(nextExpanded);
  };

  // Open the selected or earliest available month
  const handleOpen = () => {
    if (showCalendar) {
      updateExpanded(false);
      return;
    }

    let initialDate = new Date(
        value ?? minimumDate ?? new Date()
    );

    if (
        minimumDate &&
        getDayStart(initialDate) < getDayStart(minimumDate)
    ) {
      initialDate = new Date(minimumDate);
    }

    if (
        maximumDate &&
        getDayStart(initialDate) > getDayStart(maximumDate)
    ) {
      initialDate = new Date(maximumDate);
    }

    setDisplayedMonth(getMonthStart(initialDate));
    updateExpanded(true);
  };

  // Select an available date
  const handleDatePress = (
      date: Date
  ) => {
    if (
        disabled ||
        !isDateAvailable(date, minimumDate, maximumDate)
    ) {
      return;
    }

    onChange?.(date);
  };

  return (
      <View>
        <Pressable
            disabled={disabled}
            onPress={handleOpen}
            accessibilityRole="button"
            accessibilityLabel={label ?? t("common.selectDate")}
            accessibilityState={{
              disabled,
              expanded: showCalendar,
            }}
            accessibilityValue={{
              text: displayValue,
            }}
            className={`
              min-h-16
              flex-row
              items-center
              gap-3
              px-4
              py-3
              ${disabled ? "opacity-50" : "active:opacity-70"}
            `}
        >
          <CalendarDays
              size={22}
              color={disabled ? "#9CA3AF" : "#0352CE"}
          />

          <View className="flex-1 gap-0.5">
            {label && (
                <Text className="text-sm text-muted-foreground">
                  {label}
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

          {showCalendar ? (
              <ChevronUp size={18} color="#626775" />
          ) : (
              <ChevronDown size={18} color="#626775" />
          )}
        </Pressable>

        {error && (
            <Text
                accessibilityRole="alert"
                className="px-4 pb-3 text-sm text-red-600"
            >
              {error}
            </Text>
        )}

        {showCalendar && !disabled && (
            <View className="gap-3 border-t border-border px-3 pb-3 pt-2">
              {/* Month navigation */}
              <View className="flex-row items-center justify-between">
                <Pressable
                    disabled={!canGoPrevious}
                    onPress={() => setDisplayedMonth(previousMonth)}
                    accessibilityRole="button"
                    accessibilityLabel={t("reminders.calendar.previousMonth")}
                    accessibilityState={{
                      disabled: !canGoPrevious,
                    }}
                    className={`
                      h-11
                      w-11
                      items-center
                      justify-center
                      rounded-lg
                      ${canGoPrevious ? "active:bg-surface" : "opacity-30"}
                    `}
                >
                  <ChevronLeft size={22} color="#626775" />
                </Pressable>

                <Text
                    accessibilityRole="header"
                    className="flex-1 text-center text-base font-semibold text-foreground"
                >
                  {monthLabel}
                </Text>

                <Pressable
                    disabled={!canGoNext}
                    onPress={() => setDisplayedMonth(nextMonth)}
                    accessibilityRole="button"
                    accessibilityLabel={t("reminders.calendar.nextMonth")}
                    accessibilityState={{
                      disabled: !canGoNext,
                    }}
                    className={`
                      h-11
                      w-11
                      items-center
                      justify-center
                      rounded-lg
                      ${canGoNext ? "active:bg-surface" : "opacity-30"}
                    `}
                >
                  <ChevronRight size={22} color="#626775" />
                </Pressable>
              </View>

              {/* Weekday labels */}
              <View className="flex-row">
                {weekdays.map((weekday, index) => (
                    <View
                        key={index}
                        className="flex-1 items-center"
                    >
                      <Text className="text-center text-xs font-medium text-muted-foreground">
                        {weekday}
                      </Text>
                    </View>
                ))}
              </View>

              {/* Calendar dates */}
              <View className="flex-row flex-wrap">
                {calendarDays.map((date, index) => {
                  if (!date) {
                    return (
                        <View
                            key={`empty-${index}`}
                            style={{ width: "14.285714%" }}
                            className="h-12"
                        />
                    );
                  }

                  const dateKey = toDateOnlyString(date);
                  const isSelected = dateKey === selectedDateKey;
                  const isToday = dateKey === todayKey;

                  const available = isDateAvailable(
                      date,
                      minimumDate,
                      maximumDate
                  );

                  return (
                      <View
                          key={dateKey ?? index}
                          style={{ width: "14.285714%" }}
                          className="p-0.5"
                      >
                        <Pressable
                            disabled={!available}
                            onPress={() => handleDatePress(date)}
                            accessibilityRole="button"
                            accessibilityLabel={date.toLocaleDateString(
                                locale,
                                {
                                  weekday: "long",
                                  day: "numeric",
                                  month: "long",
                                  year: "numeric",
                                }
                            )}
                            accessibilityState={{
                              selected: isSelected,
                              disabled: !available,
                            }}
                            className={`
                              min-h-11
                              items-center
                              justify-center
                              rounded-lg
                              ${
                                !available
                                    ? "bg-transparent"
                                    : isSelected
                                        ? "bg-primary"
                                        : "bg-info-background"
                            }
                              ${
                                isToday && available && !isSelected
                                    ? "border border-primary"
                                    : ""
                            }
                            `}
                        >
                          <Text
                              className={`
                                text-sm
                                font-medium
                                ${
                                  !available
                                      ? "text-gray-400"
                                      : isSelected
                                          ? "text-white"
                                          : "text-primary"
                              }
                              `}
                          >
                            {date.getDate()}
                          </Text>
                        </Pressable>
                      </View>
                  );
                })}
              </View>

              {/* Calendar legend */}
              <View className="flex-row flex-wrap items-center gap-x-3 gap-y-2">
                <View className="flex-row items-center gap-1.5">
                  <View className="h-2.5 w-2.5 rounded-full bg-primary" />

                  <Text className="text-xs text-muted-foreground">
                    {t("reminders.calendar.selected")}
                  </Text>
                </View>

                <View className="flex-row items-center gap-1.5">
                  <View className="h-2.5 w-2.5 rounded-full border border-primary bg-info-background" />

                  <Text className="text-xs text-muted-foreground">
                    {t("reminders.calendar.available")}
                  </Text>
                </View>

                <View className="flex-row items-center gap-1.5">
                  <View className="h-2.5 w-2.5 rounded-full bg-gray-400" />

                  <Text className="text-xs text-muted-foreground">
                    {t("reminders.calendar.unavailable")}
                  </Text>
                </View>
              </View>

              {/* Selectable date range */}
              {(minimumDate || maximumDate) && (
                  <View className="flex-row gap-3 border-t border-border pt-3">
                    {minimumDate && (
                        <View className="flex-1 gap-1">
                          <Text className="text-xs text-muted-foreground">
                            {t("reminders.calendar.earliestDate")}
                          </Text>

                          <Text className="text-sm font-medium text-foreground">
                            {formatDate(minimumDate, language)}
                          </Text>
                        </View>
                    )}

                    {maximumDate && (
                        <View className="flex-1 gap-1">
                          <Text className="text-xs text-muted-foreground">
                            {t("reminders.calendar.latestDate")}
                          </Text>

                          <Text className="text-sm font-medium text-foreground">
                            {formatDate(maximumDate, language)}
                          </Text>
                        </View>
                    )}
                  </View>
              )}

              <Pressable
                  onPress={() => updateExpanded(false)}
                  accessibilityRole="button"
                  className="min-h-11 items-center justify-center rounded-lg border border-border active:bg-surface"
              >
                <Text className="font-semibold text-primary">
                  {t("common.done")}
                </Text>
              </Pressable>
            </View>
        )}
      </View>
  );
}
