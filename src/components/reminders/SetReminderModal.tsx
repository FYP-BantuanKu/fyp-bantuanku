import { useEffect, useRef, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { Info } from "lucide-react-native";
import { useTranslation } from "react-i18next";

import type { CreateProgramReminderInput } from "../../types/reminders";
import { isValidDate } from "../../utils/dateUtils";

import Modal from "../ui/Modal";
import DatePicker from "../ui/DatePicker";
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

// Combine the selected date and time
const combineDateTime = (
    date: Date,
    time: Date
): Date => {
  const reminderDateTime = new Date(date);

  reminderDateTime.setHours(
      time.getHours(),
      time.getMinutes(),
      0,
      0
  );

  return reminderDateTime;
};

export default function SetReminderModal({
    visible,
    programId,
    programName,
    loading = false,
    onClose,
    onSubmit
}: SetReminderModalProps) {
  const { t } = useTranslation();

  const [date, setDate] = useState<Date | undefined>();
  const [time, setTime] = useState<Date | undefined>();
  const [errors, setErrors] = useState<ReminderFormErrors>({});
  const [submitting, setSubmitting] = useState(false);

  const submittingRef = useRef(false);

  const isSubmitting = loading || submitting;

  // Reset the form when the modal opens
  useEffect(() => {
    if (visible) {
      setDate(undefined);
      setTime(undefined);
      setErrors({});
    }
  }, [visible, programId]);

  const handleDateChange = (
      selectedDate: Date
  ) => {
    setDate(selectedDate);
    setErrors({});
  };

  const handleTimeChange = (
      selectedTime: Date
  ) => {
    setTime(selectedTime);
    setErrors({});
  };

  // Prevent dismissal during submission
  const handleClose = () => {
    if (isSubmitting || submittingRef.current) {
      return;
    }

    onClose();
  };

  // Validate and submit the reminder
  const handleSubmit = async () => {
    if (isSubmitting || submittingRef.current) {
      return;
    }

    const nextErrors: ReminderFormErrors = {};

    if (!date || !isValidDate(date)) {
      nextErrors.date = t("reminders.validation.dateRequired");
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

    if (
        !isValidDate(reminderDateTime) ||
        reminderDateTime.getTime() <= Date.now()
    ) {
      setErrors({
        time: t("reminders.validation.futureDateTime"),
      });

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
          description={t("reminders.form.description")}
          onClose={handleClose}
          showCloseButton={!isSubmitting}
      >
        <ScrollView
            className="max-h-96"
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
        >
          <View className="gap-4">
            <View className="rounded-xl bg-surface p-4">
              <Text className="text-base font-semibold text-foreground">
                {programName}
              </Text>
            </View>

            <DatePicker
                label={t("reminders.form.date")}
                value={date}
                onChange={handleDateChange}
                minimumDate={new Date()}
                error={errors.date}
                required
                disabled={isSubmitting}
            />

            <TimePicker
                label={t("reminders.form.time")}
                value={time}
                onChange={handleTimeChange}
                error={errors.time}
                required
                disabled={isSubmitting}
            />

            <View className="flex-row items-start gap-3 rounded-xl bg-info-background p-3">
              <Info
                  size={18}
                  color="#0352CE"
              />

              <Text className="flex-1 text-sm leading-5 text-info-foreground">
                {t("reminders.form.disclaimer")}
              </Text>
            </View>
          </View>
        </ScrollView>

        <View className="mt-5 gap-3">
          <Button
              fullWidth
              loading={isSubmitting}
              onPress={() => void handleSubmit()}
          >
            {t("reminders.actions.set")}
          </Button>

          <Button
              variant="outline"
              fullWidth
              disabled={isSubmitting}
              onPress={handleClose}
          >
            {t("common.cancel")}
          </Button>
        </View>
      </Modal>
  );
}
