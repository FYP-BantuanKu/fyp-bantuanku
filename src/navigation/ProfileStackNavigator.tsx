import { createNativeStackNavigator } from "@react-navigation/native-stack";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { CompositeScreenProps } from "@react-navigation/native";
import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";

import type {
  MainTabParamList,
  ProfileStackParamList,
} from "../types/tabNavigator";
import type { SupportedProgramCode } from "../services/eligibility/eligibility";

import ProfileScreen from "../screens/profile/ProfileScreen";
import PersonalInfoScreen from "../screens/profile/PersonalInfoScreen";
import HouseholdScreen from "../screens/profile/household/HouseholdScreen";
import AddHouseholdMemberScreen from "../screens/profile/household/AddHouseholdMemberScreen";
import ResidentialAddressScreen from "../screens/profile/ResidentialAddressScreen";
import HouseholdMemberScreen from "../screens/profile/household/HouseholdMemberScreen";
import EditHouseholdMemberScreen from "../screens/profile/household/EditHouseholdMemberScreen";
import SavedProgramsScreen from "../screens/programs/SavedProgramsScreen";
import RemindersScreen from "../screens/reminders/RemindersScreen";

const Stack = createNativeStackNavigator<ProfileStackParamList>();

type ProfileProgramRouteProps<
    RouteName extends "SavedPrograms" | "Reminders"
> = CompositeScreenProps<
    NativeStackScreenProps<
        ProfileStackParamList,
        RouteName
    >,
    BottomTabScreenProps<
        MainTabParamList,
        "Profile"
    >
>;

type SavedProgramsRouteProps = ProfileProgramRouteProps<"SavedPrograms">;
type RemindersRouteProps = ProfileProgramRouteProps<"Reminders">;
type ProfileProgramNavigation = ProfileProgramRouteProps<"SavedPrograms" | "Reminders">["navigation"];

// Shared navigation for program-related screens
function getProgramNavigationActions(
    navigation: ProfileProgramNavigation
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
function SavedProgramsRoute({
    navigation
}: SavedProgramsRouteProps) {
  return (
      <SavedProgramsScreen
          {...getProgramNavigationActions(navigation)}
      />
  );
}

// Connect reminders to the Programs stack
function RemindersRoute({
    navigation
}: RemindersRouteProps) {
  return (
      <RemindersScreen
          {...getProgramNavigationActions(navigation)}
      />
  );
}

export default function ProfileStackNavigator() {
  return (
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen
            name="ProfileOverview"
            component={ProfileScreen}
        />

        <Stack.Screen
            name="PersonalInformation"
            component={PersonalInfoScreen}
        />

        <Stack.Screen
            name="Household"
            component={HouseholdScreen}
        />

        <Stack.Screen
            name="HouseholdMember"
            component={HouseholdMemberScreen}
        />

        <Stack.Screen
            name="AddHouseholdMember"
            component={AddHouseholdMemberScreen}
        />

        <Stack.Screen
            name="EditHouseholdMember"
            component={EditHouseholdMemberScreen}
        />

        <Stack.Screen
            name="ResidentialAddress"
            component={ResidentialAddressScreen}
        />

        <Stack.Screen
            name="SavedPrograms"
            component={SavedProgramsRoute}
        />

        <Stack.Screen
            name="Reminders"
            component={RemindersRoute}
        />
      </Stack.Navigator>
  );
}
