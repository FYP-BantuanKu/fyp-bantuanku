import React, { useCallback, useMemo, useState } from "react";
import { getProfileOverview, ProfileOverview, updatePreferredLanguage } from "../../services/profile/profileService";
import { supabase } from "../../lib/supabase";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import {
  Bell,
  Bookmark,
  FolderOpen,
  ChevronRight,
  Globe2,
  House,
  LogOut,
  UserRound,
  UsersRound,
  type LucideIcon,
} from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { ProfileStackParamList } from "../../types/tabNavigator";
import { SupportedLanguage } from "../../i18n/types";
import { changeLanguage } from "../../i18n";
import { useFocusEffect } from "@react-navigation/native";

import Screen from "../../components/layout/Screen";
import ScreenHeader from "../../components/layout/ScreenHeader";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import Modal from "../../components/ui/Modal";
import AlertDialog from "../../components/ui/AlertDialog";
import ErrorState from "../../components/feedback/ErrorState";

type ProfileRowProps = {
  icon: LucideIcon;
  title: string;
  value?: string;
  onPress: () => void;
  showDivider?: boolean;
  destructive?: boolean;
};

type ProfileSectionProps = {
  title: string;
  children: React.ReactNode;
};

type ProfileScreenProps = NativeStackScreenProps<ProfileStackParamList, "ProfileOverview">;

function ProfileRow({
    icon: Icon,
    title,
    value,
    onPress,
    showDivider = false,
    destructive = false
}: ProfileRowProps) {
  return (
      <>
        <Pressable
            onPress={onPress}
            accessibilityRole="button"
            className="min-h-14 flex-row items-center px-4 py-3 active:bg-muted"
        >
          <Icon
              size={21}
              color={destructive ? "#F5222D" : "#0352CE"}
          />

          <Text
              className={`ml-3 flex-1 text-sm font-medium ${
                  destructive
                      ? "text-accent-red"
                      : "text-foreground"
              }`}
          >
            {title}
          </Text>

          {value && (
              <Text className="ml-2 max-w-[35%] text-xs text-muted-foreground">
                {value}
              </Text>
          )}

          {!destructive && (
              <ChevronRight
                  size={17}
                  color="#9CA3AF"
                  style={{ marginLeft: 8 }}
              />
          )}
        </Pressable>

        {showDivider && (
            <View className="ml-12 h-px bg-border" />
        )}
      </>
  );
}

function ProfileSection({
    title,
    children
}: ProfileSectionProps) {
  return (
      <View className="mt-5">
        <Text className="mb-2 text-sm font-medium text-muted-foreground">
          {title}
        </Text>

        <Card padding="none">
          {children}
        </Card>
      </View>
  );
}

const maskIdentificationNumber = (
    identificationNumber: string
) => {
  const normalized = identificationNumber.replace(/\D/g, "");

  if (normalized.length !== 12) {
    return "••••••-••-••••";
  }

  return `••••••-••-${normalized.slice(-4)}`;
};

const getInitials = (
    fullName: string
)=> {
  const names = fullName.trim().split(/\s+/).filter(Boolean);

  if (names.length === 0) {
    return "?";
  }

  if (names.length === 1) {
    return names[0].charAt(0).toUpperCase();
  }

  return (
      names[0].charAt(0) +
      names[names.length - 1].charAt(0)
  ).toUpperCase();
};

export default function ProfileScreen({
    navigation
}: ProfileScreenProps) {
  const { t } = useTranslation();

  const [profile, setProfile] = useState<ProfileOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [languageModalVisible, setLanguageModalVisible] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState<SupportedLanguage>("en");
  const [savingLanguage, setSavingLanguage] = useState(false);
  const [signOutDialogVisible, setSignOutDialogVisible] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const loadProfile = useCallback(async () => {
    try {
      setError(false);

      const data = await getProfileOverview();

      setProfile(data);
    } catch (loadError) {
      if (__DEV__) {
        console.error(
            "[PROFILE] Failed to load profile:", loadError
        );
      }

      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
      useCallback(() => {
        void loadProfile();
      }, [loadProfile])
  );

  const initials = useMemo(
      () =>
          profile
              ? getInitials(profile.fullName)
              : "",
      [profile]
  );

  const getLanguageLabel = () => {
    switch (profile?.preferredLanguage) {
      case "ms":
        return t("language.malay");

      case "zh":
        return t("language.chinese");

      case "en":
      default:
        return t("language.english");
    }
  };

  const handleOpenLanguageModal = () => {
    if (!profile) {
      return;
    }

    setSelectedLanguage(profile.preferredLanguage);
    setLanguageModalVisible(true);
  };

  const handleSaveLanguage = async () => {
    if (!profile) {
      return;
    }

    if (selectedLanguage === profile.preferredLanguage) {
      setLanguageModalVisible(false);
      return;
    }

    try {
      setSavingLanguage(true);

      await updatePreferredLanguage(
          profile.id,
          selectedLanguage
      );

      setProfile({
        ...profile,
        preferredLanguage: selectedLanguage
      });

      await changeLanguage(selectedLanguage);

      setLanguageModalVisible(false);
    } catch (saveError) {
      if (__DEV__) {
        console.error(
            "[PROFILE] Failed to update preferred language:", saveError
        );
      }
    } finally {
      setSavingLanguage(false);
    }
  };

  const handleSignOut = async () => {
    try {
      setSigningOut(true);

      const { error: signOutError } = await supabase.auth.signOut();

      if (signOutError) {
        if (__DEV__) {
          console.error(
              "[AUTH] Sign out failed:", signOutError
          );
        }

        return;
      }

      setSignOutDialogVisible(false);
    } catch (error) {
      if (__DEV__) {
        console.error(
            "[AUTH] Unexpected sign out error:", error
        );
      }
    } finally {
      setSigningOut(false);
    }
  };

  const languageOptions: {
    value: SupportedLanguage;
    label: string;
  }[] = [
    {
      value: "en",
      label: t("language.english")
    },
    {
      value: "ms",
      label: t("language.malay")
    },
    {
      value: "zh",
      label: t("language.chinese")
    }
  ];

  if (loading) {
    return (
        <Screen
            scroll={false}
            header={
              <ScreenHeader
                  title={t("profile.title")}
              />
            }
        >
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator
                size="large"
                color="#0352CE"
            />
          </View>
        </Screen>
    );
  }

  if (error || !profile) {
    return (
        <Screen
            header={
              <ScreenHeader
                  title={t("profile.title")}
              />
            }
        >
          <ErrorState
              className="mt-8"
              title={t("profile.errors.loadTitle")}
              description={t("profile.errors.loadDescription")}
              onRetry={() => {
                setLoading(true);
                void loadProfile();
              }}
          />
        </Screen>
    );
  }

  return (
      <Screen
          header={
            <ScreenHeader
                title={t("profile.title")}
            />
          }
      >
        {/* Profile identity */}
        <View className="mt-2 flex-row items-center">
          <View className="h-14 w-14 items-center justify-center rounded-full bg-primary/10">
            <Text className="text-xl font-semibold text-primary">
              {initials}
            </Text>
          </View>

          <View className="ml-4 flex-1">
            <Text className="text-lg font-semibold text-foreground">
              {profile.fullName}
            </Text>

            <Text className="mt-1 text-sm text-muted-foreground">
              {maskIdentificationNumber(
                  profile.identificationNumber
              )}
            </Text>
          </View>
        </View>

        {/* Personal profile */}
        <ProfileSection
            title={t("profile.sections.personal")}
        >
          <ProfileRow
              icon={UserRound}
              title={t("profile.personalInformation.title")}
              onPress={() =>
                  navigation.navigate("PersonalInformation")
              }
              showDivider
          />

          <ProfileRow
              icon={UsersRound}
              title={t("profile.household.title")}
              value={String(profile.householdMemberCount)}
              onPress={() =>
                  navigation.navigate("Household")
              }
              showDivider
          />

          <ProfileRow
              icon={House}
              title={t("profile.residentialAddress.title")}
              onPress={() =>
                  navigation.navigate("ResidentialAddress")
              }
              showDivider
          />

          <ProfileRow
              icon={FolderOpen}
              title={t("profile.documents.title")}
              onPress={() =>
                  navigation.navigate("SupportingDocuments")
              }
          />
        </ProfileSection>

        {/* Aid programs */}
        <ProfileSection
            title={t("profile.sections.programs")}
        >
          <ProfileRow
              icon={Bookmark}
              title={t("programs.bookmarks.title")}
              onPress={() =>
                  navigation.navigate("SavedPrograms")
              }
              showDivider
          />

          <ProfileRow
              icon={Bell}
              title={t("reminders.title")}
              onPress={() =>
                  navigation.navigate("Reminders")
              }
          />
        </ProfileSection>

        {/* Settings */}
        <ProfileSection
            title={t("profile.sections.preferences")}
        >
          <ProfileRow
              icon={Globe2}
              title={t("profile.language.title")}
              value={getLanguageLabel()}
              onPress={handleOpenLanguageModal}
              showDivider
          />

          <ProfileRow
              icon={LogOut}
              title={t("profile.account.signOut")}
              onPress={() =>
                  setSignOutDialogVisible(true)
              }
              destructive
          />
        </ProfileSection>

        <Modal
            visible={languageModalVisible}
            title={t("profile.language.selectLanguageTitle")}
            description={t("profile.language.selectLanguageDescription")}
            onClose={() => {
              if (!savingLanguage) {
                setLanguageModalVisible(false);
              }
            }}
        >
          <View className="gap-3">
            {languageOptions.map((option) => {
              const selected = selectedLanguage === option.value;

              return (
                  <Pressable
                      key={option.value}
                      onPress={() => setSelectedLanguage(option.value)}
                      className={
                        selected
                            ? "flex-row items-center rounded-xl border border-primary bg-primary/5 px-4 py-4"
                            : "flex-row items-center rounded-xl border border-border px-4 py-4"
                      }
                  >
                    <View
                        className={
                          selected
                              ? "h-5 w-5 items-center justify-center rounded-full border-[6px] border-primary"
                              : "h-5 w-5 rounded-full border border-muted-foreground"
                        }
                    />

                    <Text className="ml-3 flex-1 text-base font-medium text-foreground">
                      {option.label}
                    </Text>
                  </Pressable>
              );
            })}
          </View>

          <View className="mt-6 flex-row gap-3">
            <Button
                variant="outline"
                onPress={() => setLanguageModalVisible(false)}
                disabled={savingLanguage}
                className="flex-1"
            >
              {t("common.cancel")}
            </Button>

            <Button
                onPress={handleSaveLanguage}
                disabled={savingLanguage}
                className="flex-1"
            >
              {savingLanguage
                ? t("common.saving")
                : t("common.save")
              }
            </Button>
          </View>
        </Modal>

        <AlertDialog
            visible={signOutDialogVisible}
            variant="warning"
            confirmVariant="destructive"
            title={t("profile.account.signOut")}
            message={t("profile.account.signOutDescription")}
            confirmText={t("common.ok")}
            cancelText={t("common.cancel")}
            onConfirm={() => void handleSignOut()}
            onCancel={() => setSignOutDialogVisible(false)}
            onDismiss={() => setSignOutDialogVisible(false)}
            dismissible={!signingOut}
            loading={signingOut}
        />
      </Screen>
  );
}
