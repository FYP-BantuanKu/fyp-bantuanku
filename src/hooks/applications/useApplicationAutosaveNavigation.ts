import { useEffect, useRef, useState } from "react";

import {
  useNavigation,
  usePreventRemove,
} from "@react-navigation/native";

import type {
  NavigationAction,
} from "@react-navigation/native";

import type { RefObject } from "react";

import { Alert } from "react-native";
import { useTranslation } from "react-i18next";

type ApplicationAutosaveNavigationOptions = {
  hasUnsavedChanges: boolean;
  isSaving: boolean;
  busy: boolean;

  operationRef: RefObject<boolean>;

  flush: () => Promise<boolean>;
};

export function useApplicationAutosaveNavigation({
    hasUnsavedChanges,
    isSaving,
    busy,
    operationRef,
    flush
}: ApplicationAutosaveNavigationOptions) {
  const { t } = useTranslation();
  const navigation = useNavigation();

  const [leaving, setLeaving] = useState(false);
  const [allowNavigation, setAllowNavigation] = useState(false);

  const pendingActionRef = useRef<NavigationAction | null>(null);

  const navigationInProgressRef = useRef(false);

  const shouldPreventNavigation =
      !allowNavigation &&
      (
          hasUnsavedChanges ||
          isSaving ||
          busy ||
          leaving
      );

  usePreventRemove(
      shouldPreventNavigation,
      ({ data }) => {
        if (
            busy ||
            operationRef.current ||
            navigationInProgressRef.current
        ) {
          return;
        }

        navigationInProgressRef.current = true;
        operationRef.current = true;

        pendingActionRef.current = data.action;

        setLeaving(true);

        const saveBeforeLeaving = async () => {
          let saved = false;

          try {
            saved = await flush();
          } catch {
            saved = false;
          }

          if (saved) {
            setAllowNavigation(true);
            return;
          }

          Alert.alert(
              t("applications.autosave.leaveTitle"),
              t("applications.autosave.leaveDescription"),
              [
                {
                  text: t("common.keepEditing"),
                  style: "cancel",
                  onPress: () => {
                    pendingActionRef.current = null;

                    navigationInProgressRef.current = false;
                    operationRef.current = false;

                    setLeaving(false);
                  },
                },
                {
                  text: t("applications.autosave.leaveWithoutSaving"),
                  style: "destructive",
                  onPress: () => {
                    setAllowNavigation(true);
                  },
                },
              ],
              {
                cancelable: false,
              }
          );
        };

        void saveBeforeLeaving();
      }
  );

  // Continue the original navigation action
  useEffect(() => {
    if (
        !allowNavigation ||
        !pendingActionRef.current
    ) {
      return;
    }

    const action = pendingActionRef.current;

    pendingActionRef.current = null;

    navigation.dispatch(action);

    navigationInProgressRef.current = false;
    operationRef.current = false;

    setLeaving(false);
    setAllowNavigation(false);
  }, [
    allowNavigation,
    navigation,
    operationRef,
  ]);

  return {
    leaving,
  };
}
