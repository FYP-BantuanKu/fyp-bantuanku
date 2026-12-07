import { useCallback, useRef, useState } from "react";
import { Image, Pressable, Text, View } from "react-native";
import { UserRound } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import {
  CompositeScreenProps,
  useFocusEffect,
} from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";

import type {
  HomeStackParamList,
  MainTabParamList,
} from "../../types/tabNavigator";

import { useAuth } from "../../contexts/AuthContext";
import { getCurrentProfileName } from "../../services/profile/profileService";
import { useMalaysiaStatistics } from "../../hooks/home/useMalaysiaStatistics";

import Screen from "../../components/layout/Screen";
import EligibilityShortcutCard from "../../components/home/EligibilityShortcutCard";
import HomeQuickActions from "../../components/home/HomeQuickActions";
import MalaysiaStatisticsCard from "../../components/home/MalaysiaStatisticsCard";

type HomeScreenProps = CompositeScreenProps<
    NativeStackScreenProps<HomeStackParamList, "HomeScreen">,
    BottomTabScreenProps<MainTabParamList, "Home">
>;

type ProfileGreeting = {
  userId: string;
  fullName: string;
};

export default function HomeScreen({
    navigation
}: HomeScreenProps) {
  const { t } = useTranslation();
  const { user } = useAuth();

  const statistics = useMalaysiaStatistics();
  const userId = user?.id;

  const [profileGreeting, setProfileGreeting] = useState<ProfileGreeting | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const profileRequestIdRef = useRef(0);
  const refreshingRef = useRef(false);

  // Retrieve the current applicant's name
  const loadProfileName = useCallback(async (): Promise<void> => {
    const requestId = ++profileRequestIdRef.current;

    if (!userId) {
      setProfileGreeting(null);
      return;
    }

    try {
      const fullName = await getCurrentProfileName(userId);

      if (requestId !== profileRequestIdRef.current) {
        return;
      }

      setProfileGreeting(
          fullName
              ? {
                userId,
                fullName,
              }
              : null
      );
    } catch (error) {
      if (requestId !== profileRequestIdRef.current) {
        return;
      }

      if (__DEV__) {
        console.error(
            "Failed to load profile name:",
            error
        );
      }
    }
  }, [userId]);

  // Refresh the profile name when returning to Home
  useFocusEffect(
      useCallback(() => {
        void loadProfileName();

        return () => {
          profileRequestIdRef.current += 1;
        };
      }, [loadProfileName])
  );

  // Refresh HomeScreen data
  const handleRefresh = async (): Promise<void> => {
    if (refreshingRef.current) {
      return;
    }

    refreshingRef.current = true;
    setRefreshing(true);

    try {
      await Promise.allSettled([
        loadProfileName(),
        statistics.refresh(),
      ]);
    } finally {
      refreshingRef.current = false;
      setRefreshing(false);
    }
  };

  const fullName =
      profileGreeting?.userId === userId
          ? profileGreeting?.fullName
          : undefined;

  const handleProfilePress = () => {
    navigation.navigate("Profile", {
      screen: "ProfileOverview",
    });
  };

  const handleEligibilityPress = () => {
    navigation.navigate("Programs", {
      screen: "ProgramsScreen",
      params: {
        autoAssess: true,
      },
    });
  };

  const handleApplicationsPress = () => {
    navigation.navigate("Applications", {
      screen: "ApplicationsScreen",
    });
  };

  const handleSavedProgramsPress = () => {
    navigation.navigate("SavedPrograms");
  };

  const handleRemindersPress = () => {
    navigation.navigate("Reminders");
  };

  return (
      <Screen
          refreshing={refreshing}
          onRefresh={() => void handleRefresh()}
          header={
            <View className="flex-row items-center justify-between">
              <Image
                  source={require("../../../assets/bantuanku-logo.png")}
                  className="h-12 w-36"
                  resizeMode="contain"
                  accessible
                  accessibilityLabel="BantuanKu"
              />

              <Pressable
                  onPress={handleProfilePress}
                  accessibilityRole="button"
                  accessibilityLabel={t("profile.title")}
                  className="h-12 w-12 items-center justify-center rounded-full bg-info-background active:opacity-70"
              >
                <UserRound size={24} color="#0352CE" />
              </Pressable>
            </View>
          }
      >
        {/* Personalized greeting */}
        <View className="mt-2">
          <Text
              accessibilityRole="header"
              className="text-2xl font-bold text-foreground"
          >
            {fullName
                ? t("home.welcomeWithName", { name: fullName })
                : t("home.welcome")}
          </Text>

          <Text className="mt-2 text-base leading-6 text-muted-foreground">
            {t("home.subtitle")}
          </Text>
        </View>

        {/* Eligibility shortcut access */}
        <View className="mt-6">
          <EligibilityShortcutCard onPress={handleEligibilityPress} />
        </View>

        {/* Quick access */}
        <View className="mt-6">
          <HomeQuickActions
              onApplicationsPress={handleApplicationsPress}
              onSavedProgramsPress={handleSavedProgramsPress}
              onRemindersPress={handleRemindersPress}
          />
        </View>

        {/* Malaysia statistics */}
        <View className="mt-6">
          <MalaysiaStatisticsCard statistics={statistics} />
        </View>
      </Screen>
  );
}
