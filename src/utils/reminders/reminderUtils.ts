import {
  MAX_REMINDER_DAYS,
  REMINDER_TIMEZONE_OFFSET_MS,
} from "../../constants/reminders/reminders";
import { isValidDate } from "../dateUtils";

// Get the beginning of a date
export function getStartOfDay(
    date: Date
): Date {
  const startOfDay = new Date(date);

  startOfDay.setHours(0, 0, 0, 0);

  return startOfDay;
}

// Compare calendar dates
export function isSameDay(
    first: Date,
    second: Date
): boolean {
  return getStartOfDay(first).getTime() ===
      getStartOfDay(second).getTime();
}

// Get the next selectable minute
export function getNextMinute(
    now: Date = new Date()
): Date {
  const nextMinute = new Date(now);

  nextMinute.setSeconds(0, 0);
  nextMinute.setMinutes(nextMinute.getMinutes() + 1);

  return nextMinute;
}

// Get the earliest selectable reminder date
export function getMinimumReminderDate(
    now: Date = new Date()
): Date {
  return getStartOfDay(getNextMinute(now));
}

// Get the latest reminder timestamp in Malaysia time
export function getMaximumReminderDate(
    now: Date = new Date()
): Date {
  const malaysiaDate = new Date(
      now.getTime() + REMINDER_TIMEZONE_OFFSET_MS
  );

  malaysiaDate.setUTCDate(
      malaysiaDate.getUTCDate() + MAX_REMINDER_DAYS
  );

  malaysiaDate.setUTCHours(23, 59, 59, 999);

  return new Date(
      malaysiaDate.getTime() - REMINDER_TIMEZONE_OFFSET_MS
  );
}

// Get the earliest selectable reminder time
export function getMinimumReminderTime(
    date: Date | undefined,
    now: Date = new Date()
): Date | undefined {
  if (!date || !isValidDate(date) || !isSameDay(date, now)) {
    return undefined;
  }

  const nextMinute = getNextMinute(now);

  return isSameDay(date, nextMinute)
      ? nextMinute
      : undefined;
}

// Combine the selected date and time
export function combineDateTime(
    date: Date,
    time: Date
): Date {
  const reminderDateTime = new Date(date);

  reminderDateTime.setHours(
      time.getHours(),
      time.getMinutes(),
      0,
      0
  );

  return reminderDateTime;
}

// Validate the selectable reminder date
export function isReminderDateAvailable(
    date: Date,
    now: Date = new Date()
): boolean {
  if (!isValidDate(date) || !isValidDate(now)) {
    return false;
  }

  const selectedDate = getStartOfDay(date).getTime();
  const minimumDate = getMinimumReminderDate(now).getTime();
  const maximumDate = getStartOfDay(
      getMaximumReminderDate(now)
  ).getTime();

  return selectedDate >= minimumDate &&
      selectedDate <= maximumDate;
}

// Validate the reminder date and time
export function isValidReminderDateTime(
    reminderDateTime: Date,
    now: Date = new Date()
): boolean {
  if (!isValidDate(reminderDateTime) || !isValidDate(now)) {
    return false;
  }

  const reminderTime = reminderDateTime.getTime();

  return reminderTime > now.getTime() && reminderTime <= getMaximumReminderDate(now).getTime();
}
