import { useRef } from "react";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useTranslation } from "react-i18next";
import { HomeStackParamList } from "../../navigation/HomeStackNavigation";
import { useEligibilityContext } from "../../contexts/EligibilityContext";

import EligibilityQuestionnaire, {
  type EligibilityQuestionnaireHandle,
} from "../../components/eligibility/EligibilityQuestionnaire";

import Screen from "../../components/layout/Screen";
import ScreenHeader from "../../components/layout/ScreenHeader";

type Props = NativeStackScreenProps<
    HomeStackParamList,
    "EligibilityQuestionnaire"
>;

export default function EligibilityQuestionnaireScreen({
    route,
    navigation
}: Props) {
  const { t } = useTranslation();
  const { programCode } = route.params;

  const { invalidateEligibility } =
      useEligibilityContext();

  const questionnaireRef =
      useRef<EligibilityQuestionnaireHandle>(null);

  const handleSaved = () => {
    // Invalidate the affected program assessment
    invalidateEligibility(programCode);

    navigation.popTo("HomeScreen", {
      refreshEligibility: true
    });
  };

  const handleCancel = () => {
    navigation.goBack();
  };

  const handleBack = () => {
    if (questionnaireRef.current) {
      questionnaireRef.current.goBack();
    } else {
      handleCancel();
    }
  };

  return (
      <Screen scroll={false}>
        <ScreenHeader
            title={t("eligibility.questionnaire.title", {
              programCode
            })}
            onBack={handleBack}
            className="mb-6"
        />

        <EligibilityQuestionnaire
            ref={questionnaireRef}
            programCode={programCode}
            onSaved={handleSaved}
            onCancel={handleCancel}
        />
      </Screen>
  );
}
