import { useRef } from "react";
import { useTranslation } from "react-i18next";

import type { EligibilityProgramCode } from "../../types/eligibilityQuestions";

import { useEligibilityContext } from "../../contexts/EligibilityContext";

import EligibilityQuestionnaire, {
  type EligibilityQuestionnaireHandle,
} from "../../components/eligibility/EligibilityQuestionnaire";

import Screen from "../../components/layout/Screen";
import ScreenHeader from "../../components/layout/ScreenHeader";

export type EligibilityQuestionnaireContentProps = {
  programCode: EligibilityProgramCode;
  onSaved: () => void;
  onCancel: () => void;
};

// Shared questionnaire screen
export function EligibilityQuestionnaireContent({
    programCode,
    onSaved,
    onCancel
}: EligibilityQuestionnaireContentProps) {
  const { t } = useTranslation();

  const { invalidateEligibility } =
      useEligibilityContext();

  const questionnaireRef =
      useRef<EligibilityQuestionnaireHandle>(null);

  // Invalidate the affected program after saving
  const handleSaved = () => {
    invalidateEligibility(programCode);
    onSaved();
  };

  // Handle questionnaire back navigation
  const handleBack = () => {
    if (questionnaireRef.current) {
      questionnaireRef.current.goBack();
    } else {
      onCancel();
    }
  };

  return (
      <Screen
          scroll={false}
          header={
            <ScreenHeader
                title={t("eligibility.questionnaire.title", {
                  programCode,
                })}
                onBack={handleBack}
            />
          }
      >
        <EligibilityQuestionnaire
            ref={questionnaireRef}
            programCode={programCode}
            onSaved={handleSaved}
            onCancel={onCancel}
        />
      </Screen>
  );
}
