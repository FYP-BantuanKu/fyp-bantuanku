import { createNativeStackNavigator } from "@react-navigation/native-stack";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import type { ProgramsStackParamList } from "../types/tabNavigator";

import ProgramsScreen from "../screens/programs/ProgramsScreen";
import ProgramDetailsScreen from "../screens/programs/ProgramDetailsScreen";

import {
  EligibilityQuestionnaireContent,
} from "../screens/eligibility/EligibilityQuestionnaireScreen";

import StrApplicationScreen from "../screens/applications/str/StrApplicationScreen";
import JkmApplicationScreen from "../screens/applications/jkm/JkmApplicationScreen";

type EligibilityQuestionnaireRouteProps = NativeStackScreenProps<ProgramsStackParamList, "EligibilityQuestionnaire">;
type JkmApplicationRouteProps = NativeStackScreenProps<ProgramsStackParamList, "JkmApplication">;

// Questionnaire route wrapper
function EligibilityQuestionnaireRoute({
    route,
    navigation
}: EligibilityQuestionnaireRouteProps) {
  const { programCode } = route.params;

  // Return to the program and request reassessment
  const handleSaved = () => {
    navigation.popTo("ProgramDetails", {
      programCode,
      refreshEligibility: true,
    });
  };

  return (
      <EligibilityQuestionnaireContent
          programCode={programCode}
          onSaved={handleSaved}
          onCancel={() => navigation.goBack()}
      />
  );
}

// JKM application route wrapper
function JkmApplicationRoute({
    route
}: JkmApplicationRouteProps) {
  return (
      <JkmApplicationScreen
          programCode={route.params.programCode}
          applicationId={route.params.applicationId}
      />
  );
}

const Stack = createNativeStackNavigator<ProgramsStackParamList>();

export default function ProgramsStackNavigator() {
  return (
      <Stack.Navigator
          initialRouteName="ProgramsScreen"
          screenOptions={{
            headerShown: false,
          }}
      >
        <Stack.Screen
            name="ProgramsScreen"
            component={ProgramsScreen}
        />

        <Stack.Screen
            name="ProgramDetails"
            component={ProgramDetailsScreen}
        />

        <Stack.Screen
            name="EligibilityQuestionnaire"
            component={EligibilityQuestionnaireRoute}
        />

        <Stack.Screen
            name="StrApplication"
            component={StrApplicationScreen}
        />

        <Stack.Screen
            name="JkmApplication"
            component={JkmApplicationRoute}
        />
      </Stack.Navigator>
  );
}
