import { useEffect, useRef, useState } from "react";
import { ScrollView, Text, View, useWindowDimensions } from "react-native";
import { Info } from "lucide-react-native";
import { useTranslation } from "react-i18next";

import type { CreateProgramReminderInput } from "../../types/reminders";
import { MAX_REMINDER_DAYS } from "../../constants/reminders/reminders";
import { isValidDate } from "../../utils/dateUtils";
import {
  combineDateTime,
  getMinimumReminderDate,
  getMaximumReminderDate,
  getMinimumReminderTime,
  isReminderDateAvailable,
  isValidReminderDateTime,
} from "../../utils/reminders/reminderUtils";

import Modal from "../ui/Modal";
import CalendarPicker from "../ui/CalendarPicker";
import TimePicker from "../ui/TimePicker";
import Button from "../ui/Button";

type SetReminderModalProps = {
  visible: boolean;
  programId: string;
  programName: string;
  loading?: boolean;
  onClose: () => void;
  onSubmit: (input: CreateProgramReminderInput) => Promise<void>;
};

type ReminderFormErrors = {
  date?: string;
  time?: string;
};

type ReminderPicker = "date" | "time";

export default function SetReminderModal({
    visible,
    programId,
    programName,
    loading = false,
    onClose,
    onSubmit
}: SetReminderModalProps) {
  const { t } = useTranslation();
  const { height } = useWindowDimensions();

  const [date, setDate] = useState<Date>();
  const [time, setTime] = useState<Date>();
  const [errors, setErrors] = useState<ReminderFormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [activePicker, setActivePicker] = useState<ReminderPicker | null>(null);
  const [now, setNow] = useState(() => new Date());

  const submittingRef = useRef(false);

  const isSubmitting = loading || submitting;
  const formMaxHeight = Math.min(540, height * 0.6);

  const minimumDate = getMinimumReminderDate(now);
  const maximumDate = getMaximumReminderDate(now);
  const minimumTime = getMinimumReminderTime(date, now);

  const isDateUnavailable = date !== undefined &&
      !isReminderDateAvailable(date, now);

  const isTimeUnavailable = date !== undefined &&
      time !== undefined &&
      !isValidReminderDateTime(
          combineDateTime(date, time),
          now
      );

  // Reset the form when the modal opens
  useEffect(() => {
    if (visible) {
      const currentTime = new Date();

      setNow(currentTime);
      setDate(getMinimumReminderDate(currentTime));
      setTime(undefined);
      setErrors({});
    }

    setActivePicker(null);
  }, [visible, programId]);

  // Refresh the current time while visible
  useEffect(() => {
    if (!visible) {
      return;
    }

    const interval = setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => clearInterval(interval);
  }, [visible]);

  // Reset an unavailable date
  useEffect(() => {
    if (!visible || isSubmitting || !isDateUnavailable) {
      return;
    }

    setDate(getMinimumReminderDate());
    setTime(undefined);
    setActivePicker(null);

    setErrors({
      date: t("reminders.validation.dateRange", {
        days: MAX_REMINDER_DAYS,
      }),
    });
  }, [visible, isSubmitting, isDateUnavailable, t]);

  // Clear an expired time
  useEffect(() => {
    if (
        !visible ||
        isSubmitting ||
        isDateUnavailable ||
        !isTimeUnavailable
    ) {
      return;
    }

    setTime(undefined);

    setErrors((previous) => ({
      ...previous,
      time: t("reminders.validation.futureDateTime"),
    }));
  }, [
    visible,
    isSubmitting,
    isDateUnavailable,
    isTimeUnavailable,
    t,
  ]);

  // Keep only one picker expanded
  const handlePickerExpansion = (
      picker: ReminderPicker,
      expanded: boolean
  ) => {
    setNow(new Date());

    setActivePicker((previous) => {
      if (expanded) {
        return picker;
      }

      return previous === picker
          ? null
          : previous;
    });
  };

  const handleDateChange = (
      selectedDate: Date
  ) => {
    const currentTime = new Date();

    setNow(currentTime);

    if (!isReminderDateAvailable(selectedDate, currentTime)) {
      setErrors((previous) => ({
        ...previous,
        date: t("reminders.validation.dateRange", {
          days: MAX_REMINDER_DAYS,
        }),
      }));

      return;
    }

    setDate(selectedDate);
    setErrors({});

    // Clear a time that is invalid for the new date
    if (
        time &&
        !isValidReminderDateTime(
            combineDateTime(selectedDate, time),
            currentTime
        )
    ) {
      setTime(undefined);
    }
  };

  const handleInvalidTime = () => {
    setTime(undefined);

    setErrors((previous) => ({
      ...previous,
      time: t("reminders.validation.futureDateTime"),
    }));
  };

  const handleTimeChange = (
      selectedTime: Date
  ) => {
    const currentTime = new Date();

    setNow(currentTime);

    if (
        !date ||
        !isValidReminderDateTime(
            combineDateTime(date, selectedTime),
            currentTime
        )
    ) {
      handleInvalidTime();
      return;
    }

    setTime(selectedTime);
    setErrors({});
  };

  // Prevent dismissal during submission
  const handleClose = () => {
    if (isSubmitting || submittingRef.current) {
      return;
    }

    setActivePicker(null);
    onClose();
  };

  // Validate and submit the reminder
  const handleSubmit = async () => {
    if (isSubmitting || submittingRef.current) {
      return;
    }

    setActivePicker(null);

    const currentTime = new Date();
    const nextErrors: ReminderFormErrors = {};

    if (!date || !isValidDate(date)) {
      nextErrors.date = t("reminders.validation.dateRequired");
    } else if (!isReminderDateAvailable(date, currentTime)) {
      nextErrors.date = t("reminders.validation.dateRange", {
        days: MAX_REMINDER_DAYS,
      });
    }

    if (!time || !isValidDate(time)) {
      nextErrors.time = t("reminders.validation.timeRequired");
    }

    if (
        nextErrors.date ||
        nextErrors.time ||
        !date ||
        !time
    ) {
      setErrors(nextErrors);
      return;
    }

    const reminderDateTime = combineDateTime(date, time);

    if (!isValidReminderDateTime(reminderDateTime, currentTime)) {
      handleInvalidTime();
      return;
    }

    setErrors({});

    submittingRef.current = true;
    setSubmitting(true);

    try {
      await onSubmit({
        programId,
        programName,
        reminderAt: reminderDateTime.toISOString(),
      });
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
      <Modal
          visible={visible}
          title={t("reminders.form.title")}
          description={programName}
          onClose={handleClose}
          showCloseButton={!isSubmitting}
      >
        <ScrollView
            style={{
              maxHeight: formMaxHeight,
            }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator
            nestedScrollEnabled
        >
          <View className="gap-3">
            <View className="rounded-xl border border-border bg-background">
              <CalendarPicker
                  label={t("reminders.form.date")}
                  value={date}
                  onChange={handleDateChange}
                  minimumDate={minimumDate}
                  maximumDate={maximumDate}
                  error={errors.date}
                  disabled={isSubmitting}
                  expanded={activePicker === "date"}
                  onExpandedChange={(expanded) =>
                      handlePickerExpansion("date", expanded)
                  }
              />

              <View className="mx-4 h-px bg-border" />

              <TimePicker
                  label={t("reminders.form.time")}
                  value={time}
                  onChange={handleTimeChange}
                  minimumTime={minimumTime}
                  onInvalidTime={handleInvalidTime}
                  error={errors.time}
                  disabled={
                      isSubmitting ||
                      !date ||
                      isDateUnavailable
                  }
                  expanded={activePicker === "time"}
                  onExpandedChange={(expanded) =>
                      handlePickerExpansion("time", expanded)
                  }
                  compact
              />
            </View>

            <View className="flex-row items-start gap-2 px-1">
              <Info
                  size={16}
                  color="#626775"
              />

              <Text className="flex-1 text-xs leading-5 text-muted-foreground">
                {t("reminders.form.disclaimer", {
                  days: MAX_REMINDER_DAYS,
                })}
              </Text>
            </View>
          </View>
        </ScrollView>

        <View className="mt-4">
          <Button
              fullWidth
              loading={isSubmitting}
              onPress={() => void handleSubmit()}
          >
            {t("reminders.actions.set")}
          </Button>
        </View>
      </Modal>
  );
}
