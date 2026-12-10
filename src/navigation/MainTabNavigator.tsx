import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import type { MainTabParamList } from "../types/tabNavigator";
import { FileText, Home, Search, UserRound } from "lucide-react-native";
import { Platform } from "react-native";
import { useTranslation } from "react-i18next";

import ProgramsStackNavigator from "./ProgramsStackNavigator";
import AnimatedTabIcon from "./AnimatedTabIcon";
import ProfileStackNavigator from "./ProfileStackNavigator";
import HomeStackNavigator from "./HomeStackNavigation";
import ApplicationsStackNavigator from "./ApplicationsStackNavigator.tsx";

const Tab = createBottomTabNavigator<MainTabParamList>();

export default function MainTabNavigator() {
  const { t } = useTranslation();

  return (
      <Tab.Navigator
        screenOptions={{
          headerShown: false,

          tabBarActiveTintColor: "#0352CE",
          tabBarInactiveTintColor: "#9CA3AF",

          tabBarStyle: {
            borderTopColor: "#E2E5EA",
          },

          tabBarItemStyle: {
            transform: [{ translateY: Platform.OS === "ios" ? 8 : 0 }],
          },

          tabBarLabelStyle: {
            fontSize: 12,
            fontWeight: "500",
          },
        }}
      >
        {/* Home */}
        <Tab.Screen
          name="Home"
          component={HomeStackNavigator}
          options={{
            title: t("navigation.home"),
            tabBarIcon: ({ color, size, focused }) => (
                <AnimatedTabIcon
                    icon={Home}
                    color={color}
                    size={size}
                    focused={focused}
                />
            ),
          }}
        />

        {/* Programs */}
        <Tab.Screen
          name="Programs"
          component={ProgramsStackNavigator}
          options={{
            title: t("navigation.programs"),
            tabBarIcon: ({ color, size, focused }) => (
                <AnimatedTabIcon
                    icon={Search}
                    color={color}
                    size={size}
                    focused={focused}
                />
            ),
          }}
        />

        {/* Applications */}
        <Tab.Screen
          name="Applications"
          component={ApplicationsStackNavigator}
          options={{
            title: t("navigation.applications"),
            tabBarIcon: ({ color, size, focused }) => (
                <AnimatedTabIcon
                    icon={FileText}
                    color={color}
                    size={size}
                    focused={focused}
               />
            ),
          }}
        />

        {/* Profile */}
        <Tab.Screen
          name="Profile"
          component={ProfileStackNavigator}
          options={{
            title: t("navigation.profile"),
            popToTopOnBlur: true,
            tabBarIcon: ({ color, size, focused }) => (
                <AnimatedTabIcon
                    icon={UserRound}
                    color={color}
                    size={size}
                    focused={focused}
                />
            ),
          }}
        />
      </Tab.Navigator>
  );
}
