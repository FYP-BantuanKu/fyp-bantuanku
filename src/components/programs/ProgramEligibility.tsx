import { Text, View } from "react-native";
import { Info } from "lucide-react-native";
import { useTranslation } from "react-i18next";

import type {
  ProgramEligibilityCheck,
} from "../../services/eligibility/eligibility";

import type {
  ProgramEligibilityStatus,
} from "../../types/programs";

import {
  getProgramEligibilityStatus,
} from "../../utils/programs/programUtils";

import { formatDateTime } from "../../utils/dateUtils";

import Card from "../ui/Card";
import Badge from "../ui/Badge";
import Button from "../ui/Button";

import EligibilityExplanation from "../eligibility/EligibilityExplanation";

export type ProgramEligibilityProps = {
  check: ProgramEligibilityCheck | null;
  loading: boolean;
  onCheckEligibility: () => void;
  onQuestionnairePress?: () => void;
};

const statusVariants = {
  potentially_eligible: "success",
  potentially_ineligible: "error",
  insufficient_information: "warning",
  manual_verification: "info",
  not_assessed: "default",
  assessment_failed: "error",
} as const;

export default function ProgramEligibility({
    check,
    loading,
    onCheckEligibility,
    onQuestionnairePress
}: ProgramEligibilityProps) {
  const { t, i18n } = useTranslation();

  const language = i18n.resolvedLanguage ?? i18n.language;

  const status: ProgramEligibilityStatus = getProgramEligibilityStatus(check);

  const assessment =
      check && !check.error
          ? check.assessment
          : null;

  // Resolve the eligibility status label
  const statusLabel =
      status === "not_assessed" ||
      status === "assessment_failed"
          ? t(`programs.status.${status}`)
          : t(`applications.eligibility.statuses.${status}`);

  const statusDescription =
      status === "not_assessed"
          ? t("programs.eligibility.notAssessedDescription")
          : status === "assessment_failed"
              ? t("programs.eligibility.assessmentFailedDescription")
              : null;

  // Resolve the assessment action
  const actionLabel = loading
      ? t("programs.eligibility.checking")
      : status === "not_assessed"
          ? t("programs.eligibility.checkEligibility")
          : status === "assessment_failed"
              ? t("common.retry")
              : t("programs.eligibility.recheckEligibility");

  // Resolve the questionnaire action
  const questionnaireLabel =
      !assessment || status === "insufficient_information"
          ? t("programs.eligibility.completeQuestionnaire")
          : t("programs.eligibility.updateQuestionnaire");

  return (
      <View className="gap-4">

        {/* Preliminary eligibility */}
        <Card className="gap-4">
          <Text className="text-lg font-semibold text-foreground">
            {t("programs.eligibility.title")}
          </Text>

          <Badge variant={statusVariants[status]}>
            {statusLabel}
          </Badge>

          {statusDescription && (
              <Text className="text-sm leading-5 text-muted-foreground">
                {statusDescription}
              </Text>
          )}

          {assessment && (
              <View className="gap-1">
                <Text className="text-xs text-muted-foreground">
                  {t("applications.eligibility.assessedAt")}
                </Text>

                <Text className="text-sm font-medium text-foreground">
                  {formatDateTime(
                      assessment.assessedAt,
                      language,
                      t("programs.details.informationUnavailable")
                  )}
                </Text>
              </View>
          )}

          <Button
              loading={loading}
              disabled={loading}
              fullWidth
              onPress={onCheckEligibility}
          >
            {actionLabel}
          </Button>

          {onQuestionnairePress && (
              <Button
                  variant="outline"
                  disabled={loading}
                  fullWidth
                  onPress={onQuestionnairePress}
              >
                {questionnaireLabel}
              </Button>
          )}

          {/* AI eligibility explanation */}
          {assessment && !loading && (
              <View className="gap-3">
                <View className="rounded-lg bg-muted p-3">
                  <Text className="text-xs font-semibold text-foreground">
                    {t("eligibilityExplanation.privacyTitle")}
                  </Text>

                  <Text className="mt-1 text-xs leading-5 text-muted-foreground">
                    {t("eligibilityExplanation.privacyNotice")}
                  </Text>
                </View>

                <EligibilityExplanation
                    assessment={assessment}
                />
              </View>
          )}
        </Card>

        {/* Eligibility disclaimer */}
        <View className="flex-row items-start gap-2">
          <Info
              size={16}
              color="#626775"
              strokeWidth={1.8}
          />

          <Text className="flex-1 text-xs leading-5 text-muted-foreground">
            {t("programs.eligibility.disclaimer")}
          </Text>
        </View>

      </View>
  );
}
