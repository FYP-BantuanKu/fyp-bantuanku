import { Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { CircleCheck } from "lucide-react-native";

import Button from "../../ui/Button";

import {
  confirmApplicationSubmission,
} from "../../../utils/applications/confirmApplicationSubmission";

import type {
  ApplicationSubmissionActionMode,
} from "../../../utils/applications/applicationUtils";

import type {
  ExternalApplicationProvider,
} from "../../../types/applications";

export type {
  ApplicationSubmissionActionMode,
} from "../../../utils/applications/applicationUtils";

export type ApplicationSubmissionActionsProps = {
  provider: ExternalApplicationProvider;
  mode: ApplicationSubmissionActionMode;

  canSubmit: boolean;

  submitting?: boolean;
  refreshing?: boolean;
  saving?: boolean;

  onSubmit: () => void | Promise<void>;

  className?: string;
};

export default function ApplicationSubmissionActions({
    provider,
    mode,
    canSubmit,
    submitting = false,
    refreshing = false,
    saving = false,
    onSubmit,
    className = ""
}: ApplicationSubmissionActionsProps) {
  const { t } = useTranslation();

  const isSubmitted = mode === "submitted";
  const requiresRecovery = mode === "recover";

  const isBusy = submitting || refreshing || saving;

  const submissionDisabled = isSubmitted || !canSubmit || isBusy;

  const recoveryLabel =
      provider === "jkm"
          ? t("applications.jkm.buttons.checkSubmission")
          : t("applications.buttons.retrieveConfirmation", {
            defaultValue: "Retrieve Submission Confirmation",
          });

  const submissionLabel =
      requiresRecovery
          ? recoveryLabel
          : t(`applications.${provider}.buttons.submit`);

  const handleSubmit = () => {
    if (submissionDisabled) {
      return;
    }

    confirmApplicationSubmission({
      canSubmit: !submissionDisabled,
      requiresRecovery,

      title: t(
          `applications.${provider}.messages.confirmTitle`
      ),

      description: t(
          `applications.${provider}.messages.confirmDescription`
      ),

      cancelLabel:
          provider === "jkm"
              ? t("common.cancel")
              : t("applications.str.buttons.cancel"),

      confirmLabel: t(
          `applications.${provider}.buttons.confirm`
      ),

      onSubmit,
    });
  };

  if (isSubmitted) {
    return (
        <View
            className={`
              min-h-12 flex-row items-center justify-center
              gap-2 py-2 ${className}
            `}
        >
          <CircleCheck size={20} color="#16A34A" />

          <Text className="shrink text-center text-sm font-medium text-success-foreground">
            {t(`applications.${provider}.buttons.alreadySubmitted`)}
          </Text>
        </View>
    );
  }

  return (
      <View className={`w-full ${className}`}>
        <Button
            size="md"
            className="w-full"
            loading={submitting}
            disabled={submissionDisabled}
            onPress={handleSubmit}
        >
          {submissionLabel}
        </Button>
      </View>
  );
}
