import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
} from "react-native";

import {
  CircleAlert,
  CircleCheck,
  Clock,
} from "lucide-react-native";

import { useTranslation } from "react-i18next";

import type {
  ApplicationAutosaveStatus,
} from "../../../types/applicationAutosave";

type ApplicationAutosaveIndicatorProps = {
  status: ApplicationAutosaveStatus;
  onRetry: () => void | Promise<void>;
  disabled?: boolean;
};

export default function ApplicationAutosaveIndicator({
    status,
    onRetry,
    disabled = false
}: ApplicationAutosaveIndicatorProps) {
  const { t } = useTranslation();

  if (status === "idle") {
    return null;
  }

  const hasError = status === "error";

  const renderIcon = () => {
    switch (status) {
      case "saving":
        return (
            <ActivityIndicator
                size="small"
                color="#626775"
            />
        );

      case "saved":
        return (
            <CircleCheck
                size={16}
                color="#16A34A"
            />
        );

      case "error":
        return (
            <CircleAlert
                size={16}
                color="#F5222D"
            />
        );

      default:
        return (
            <Clock
                size={16}
                color="#626775"
            />
        );
    }
  };

  return (
      <View
          className="flex-row flex-wrap items-center justify-center gap-2"
          accessibilityLiveRegion="polite"
      >
        {renderIcon()}

        <Text
            className={`
              shrink text-center text-xs
              ${hasError
                ? "text-error-foreground"
                : "text-muted-foreground"}
            `}
        >
          {t(`applications.autosave.${status}`)}
        </Text>

        {hasError && (
            <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled }}
                disabled={disabled}
                hitSlop={8}
                onPress={() => void onRetry()}
                className={disabled ? "opacity-50" : ""}
            >
              <Text className="text-xs font-semibold text-primary">
                {t("applications.autosave.retry")}
              </Text>
            </Pressable>
        )}
      </View>
  );
}
