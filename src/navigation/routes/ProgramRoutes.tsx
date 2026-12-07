import type { NavigationProp } from "@react-navigation/native";

import type { MainTabParamList } from "../../types/tabNavigator";
import type { SupportedProgramCode } from "../../services/eligibility/eligibility";

import SavedProgramsScreen from "../../screens/programs/SavedProgramsScreen";
import RemindersScreen from "../../screens/reminders/RemindersScreen";

type ProgramRouteNavigation = Pick<
    NavigationProp<MainTabParamList>,
    "navigate" | "goBack"
>;

type ProgramRouteProps = { navigation: ProgramRouteNavigation; };

// Shared navigation for program-related screens
function getProgramNavigationActions(
    navigation: ProgramRouteNavigation
) {
  return {
    onBack: () => navigation.goBack(),

    onBrowsePrograms: () =>
        navigation.navigate("Programs", {
          screen: "ProgramsScreen",
          params: {
            autoAssess: false,
          },
        }),

    onProgramPress: (
        programCode: SupportedProgramCode
    ) =>
        navigation.navigate("Programs", {
          screen: "ProgramDetails",
          params: {
            programCode,
            refreshEligibility: false,
          },
          initial: false,
        }),
  };
}

// Connect saved programs to the Programs stack
export function SavedProgramsRoute({
    navigation
}: ProgramRouteProps) {
  return (
      <SavedProgramsScreen
          {...getProgramNavigationActions(navigation)}
      />
  );
}

// Connect reminders to the Programs stack
export function RemindersRoute({
    navigation
}: ProgramRouteProps) {
  return (
      <RemindersScreen
          {...getProgramNavigationActions(navigation)}
      />
  );
}
