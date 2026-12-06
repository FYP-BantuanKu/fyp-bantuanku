import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import i18n from "i18next";

import type { ProgramReminder } from "../../types/reminders";
import {
  REMINDER_CHANNEL_ID,
  REMINDER_NOTIFICATION_TYPE
} from "../../constants/reminders/reminders";

let activeReminderUserId: string | null = null;
let notificationLifecycleId = 0;
let notificationOperationQueue: Promise<void> = Promise.resolve();

// Serialize notification operations
const enqueueNotificationOperation = <T>(
    operation: () => Promise<T>
): Promise<T> => {
  const result = notificationOperationQueue.then(operation);

  notificationOperationQueue = result.then(
      () => undefined,
      () => undefined
  );

  return result;
};

// Check whether the notification lifecycle is current
const isCurrentLifecycle = (
    userId: string,
    lifecycleId: number
): boolean => {
  return (
      activeReminderUserId === userId &&
      notificationLifecycleId === lifecycleId
  );
};

// Verify the active reminder user
const assertCurrentLifecycle = (
    userId: string,
    lifecycleId: number
): void => {
  if (!isCurrentLifecycle(userId, lifecycleId)) {
    throw new Error("Reminder notification session has changed.");
  }
};

// Check whether reminder notifications are supported
export const isReminderNotificationSupported = (): boolean => {
  return Platform.OS === "ios" || Platform.OS === "android";
};

// Check whether a notification is a program reminder
const isReminderNotification = (
    notification: Notifications.NotificationRequest
): boolean => {
  return notification.content.data?.type === REMINDER_NOTIFICATION_TYPE;
};

// Check whether a notification belongs to a user
const isUserReminderNotification = (
    notification: Notifications.NotificationRequest,
    userId: string
): boolean => {
  return (
      isReminderNotification(notification) &&
      notification.content.data?.userId === userId
  );
};

// Configure foreground notification behavior
export const configureReminderNotifications = (): void => {
  if (!isReminderNotificationSupported()) {
    return;
  }

  Notifications.setNotificationHandler({
    handleNotification: async (notification) => {
      const request = notification.request;

      const shouldShow =
          !isReminderNotification(request) ||
          (
              activeReminderUserId !== null &&
              isUserReminderNotification(
                  request,
                  activeReminderUserId
              )
          );

      return {
        shouldShowBanner: shouldShow,
        shouldShowList: shouldShow,
        shouldPlaySound: shouldShow,
        shouldSetBadge: false
      };
    }
  });
};

// Configure the Android notification channel
const configureReminderChannel = async (): Promise<void> => {
  if (Platform.OS !== "android") {
    return;
  }

  await Notifications.setNotificationChannelAsync(
      REMINDER_CHANNEL_ID,
      {
        name: i18n.t("reminders.notification.channelName"),
        importance: Notifications.AndroidImportance.HIGH
      }
  );
};

// Check whether notification permission is granted
const isPermissionGranted = (
    permissions: Notifications.NotificationPermissionsStatus
): boolean => {
  return (
      permissions.granted ||
      permissions.ios?.status ===
      Notifications.IosAuthorizationStatus.PROVISIONAL
  );
};

// Check existing notification permissions
export const hasReminderPermissions = async (): Promise<boolean> => {
  if (!isReminderNotificationSupported()) {
    return false;
  }

  const permissions = await Notifications.getPermissionsAsync();

  return isPermissionGranted(permissions);
};

// Request notification permissions
export const requestReminderPermissions = async (): Promise<boolean> => {
  if (!isReminderNotificationSupported()) {
    return false;
  }

  await configureReminderChannel();

  const permissions = await Notifications.getPermissionsAsync();

  if (isPermissionGranted(permissions)) {
    return true;
  }

  if (!permissions.canAskAgain) {
    return false;
  }

  const requestedPermissions =
      await Notifications.requestPermissionsAsync();

  return isPermissionGranted(requestedPermissions);
};

// Retrieve scheduled program reminder notifications
const getReminderNotifications = async (
): Promise<Notifications.NotificationRequest[]> => {
  if (!isReminderNotificationSupported()) {
    return [];
  }

  const notifications =
      await Notifications.getAllScheduledNotificationsAsync();

  return notifications.filter(isReminderNotification);
};

// Retrieve scheduled reminder notifications belonging to a user
const getUserReminderNotifications = async (
    userId: string
): Promise<Notifications.NotificationRequest[]> => {
  const notifications = await getReminderNotifications();

  return notifications.filter(
      (notification) =>
          isUserReminderNotification(notification, userId)
  );
};

// Cancel scheduled reminder notifications
const cancelReminderNotifications = async (
    notifications: Notifications.NotificationRequest[]
): Promise<void> => {
  const results = await Promise.allSettled(
      notifications.map(
          (notification) =>
              Notifications.cancelScheduledNotificationAsync(
                  notification.identifier
              )
      )
  );

  const failed = results.find(
      (result) => result.status === "rejected"
  );

  if (failed?.status === "rejected") {
    throw failed.reason;
  }
};

// Update the active reminder user
export const setActiveReminderUser = (
    userId: string | null
): Promise<void> => {
  if (activeReminderUserId !== userId) {
    activeReminderUserId = userId;
    notificationLifecycleId += 1;
  }

  const lifecycleId = notificationLifecycleId;

  return enqueueNotificationOperation(async () => {
    if (lifecycleId !== notificationLifecycleId) {
      return;
    }

    const notifications = await getReminderNotifications();

    if (lifecycleId !== notificationLifecycleId) {
      return;
    }

    const outdatedNotifications = notifications.filter(
        (notification) =>
            userId === null ||
            !isUserReminderNotification(notification, userId)
    );

    await cancelReminderNotifications(outdatedNotifications);
  });
};

// Schedule a reminder within the notification queue
const scheduleNotification = async (
    reminder: ProgramReminder,
    userId: string,
    lifecycleId: number
): Promise<string> => {
  assertCurrentLifecycle(userId, lifecycleId);

  if (!isReminderNotificationSupported()) {
    throw new Error("Reminder notifications are not supported.");
  }

  if (!userId.trim()) {
    throw new Error("User information is required.");
  }

  const reminderTime = Date.parse(reminder.reminderAt);

  if (!Number.isFinite(reminderTime) || reminderTime <= Date.now()) {
    throw new Error("Reminder date and time must be in the future.");
  }

  if (!(await hasReminderPermissions())) {
    throw new Error("Notification permission is required.");
  }

  assertCurrentLifecycle(userId, lifecycleId);

  await configureReminderChannel();

  assertCurrentLifecycle(userId, lifecycleId);

  if (reminderTime <= Date.now()) {
    throw new Error("Reminder date and time must be in the future.");
  }

  const identifier = await Notifications.scheduleNotificationAsync({
    identifier: reminder.id,
    content: {
      title: i18n.t("reminders.notification.title"),
      body: i18n.t("reminders.notification.body", {
        programName: reminder.title
      }),
      sound: "default",
      data: {
        type: REMINDER_NOTIFICATION_TYPE,
        userId,
        reminderId: reminder.id,
        programId: reminder.programId,
        reminderAt: reminder.reminderAt,
        language: i18n.resolvedLanguage ?? i18n.language
      }
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: new Date(reminderTime),
      ...(Platform.OS === "android"
          ? { channelId: REMINDER_CHANNEL_ID }
          : {})
    }
  });

  // Remove notifications scheduled during an account change
  if (!isCurrentLifecycle(userId, lifecycleId)) {
    await Notifications.cancelScheduledNotificationAsync(identifier);

    throw new Error("Reminder notification session has changed.");
  }

  return identifier;
};

// Schedule a program reminder notification
export const scheduleReminderNotification = (
    reminder: ProgramReminder,
    userId: string
): Promise<string> => {
  const lifecycleId = notificationLifecycleId;

  return enqueueNotificationOperation(
      () => scheduleNotification(
          reminder,
          userId,
          lifecycleId
      )
  );
};

// Cancel an individual reminder notification
export const cancelReminderNotification = (
    reminderId: string,
    userId: string
): Promise<void> => {
  return enqueueNotificationOperation(async () => {
    const notifications = await getUserReminderNotifications(userId);

    const matchingNotifications = notifications.filter(
        (notification) => notification.identifier === reminderId
    );

    await cancelReminderNotifications(matchingNotifications);
  });
};

// Cancel all reminder notifications belonging to a user
export const cancelUserReminderNotifications = (
    userId: string
): Promise<void> => {
  return enqueueNotificationOperation(async () => {
    const notifications = await getUserReminderNotifications(userId);

    await cancelReminderNotifications(notifications);
  });
};

// Synchronize upcoming reminder notifications
export const syncReminderNotifications = (
    reminders: ProgramReminder[],
    userId: string
): Promise<void> => {
  const lifecycleId = notificationLifecycleId;

  return enqueueNotificationOperation(async () => {
    if (!isReminderNotificationSupported()) {
      return;
    }

    assertCurrentLifecycle(userId, lifecycleId);

    const upcomingReminders = reminders.filter(
        (reminder) => Date.parse(reminder.reminderAt) > Date.now()
    );

    const upcomingReminderIds = new Set(
        upcomingReminders.map((reminder) => reminder.id)
    );

    const notifications = await getUserReminderNotifications(userId);

    assertCurrentLifecycle(userId, lifecycleId);

    // Remove outdated reminder notifications
    const outdatedNotifications = notifications.filter(
        (notification) =>
            !upcomingReminderIds.has(notification.identifier)
    );

    await cancelReminderNotifications(outdatedNotifications);

    assertCurrentLifecycle(userId, lifecycleId);

    if (upcomingReminders.length === 0) {
      return;
    }

    if (!(await hasReminderPermissions())) {
      throw new Error("Notification permission is required.");
    }

    assertCurrentLifecycle(userId, lifecycleId);

    const scheduledReminderIds = new Set(
        notifications
            .filter(
                (notification) =>
                    upcomingReminderIds.has(notification.identifier)
            )
            .map((notification) => notification.identifier)
    );

    // Restore missing reminder notifications
    for (const reminder of upcomingReminders) {
      assertCurrentLifecycle(userId, lifecycleId);

      if (
          !scheduledReminderIds.has(reminder.id) &&
          Date.parse(reminder.reminderAt) > Date.now()
      ) {
        await scheduleNotification(
            reminder,
            userId,
            lifecycleId
        );
      }
    }
  });
};
