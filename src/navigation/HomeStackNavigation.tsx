import { createNativeStackNavigator } from "@react-navigation/native-stack";

import type { HomeStackParamList } from "../types/tabNavigator";

import HomeScreen from "../screens/home/HomeScreen";
import {
  SavedProgramsRoute,
  RemindersRoute,
} from "./routes/ProgramRoutes";

const Stack = createNativeStackNavigator<HomeStackParamList>();

export default function HomeStackNavigator() {
  return (
      <Stack.Navigator
          screenOptions={{
            headerShown: false,
          }}
      >
        <Stack.Screen
            name="HomeScreen"
            component={HomeScreen}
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
