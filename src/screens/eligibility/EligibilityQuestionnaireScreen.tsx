import { useRef } from "react";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useTranslation } from "react-i18next";

import type { HomeStackParamList } from "../../navigation/HomeStackNavigation";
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

type Props = NativeStackScreenProps<
    HomeStackParamList,
    "EligibilityQuestionnaire"
>;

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
      <Screen scroll={false}>
        <ScreenHeader
            title={t("eligibility.questionnaire.title", {
              programCode,
            })}
            onBack={handleBack}
            className="mb-6"
        />

        <EligibilityQuestionnaire
            ref={questionnaireRef}
            programCode={programCode}
            onSaved={handleSaved}
            onCancel={onCancel}
        />
      </Screen>
  );
}

// Temporary HomeStack compatibility wrapper
export default function EligibilityQuestionnaireScreen({
    route,
    navigation
}: Props) {
  return (
      <EligibilityQuestionnaireContent
          programCode={route.params.programCode}
          onSaved={() => {
            navigation.popTo("HomeScreen", {
              refreshEligibility: true,
            });
          }}
          onCancel={() => navigation.goBack()}
      />
  );
}
