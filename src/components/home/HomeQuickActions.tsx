import { Pressable, Text, View, useWindowDimensions } from "react-native";
import { Bell, Bookmark, FileText } from "lucide-react-native";
import { useTranslation } from "react-i18next";

type HomeQuickActionsProps = {
  onApplicationsPress: () => void;
  onSavedProgramsPress: () => void;
  onRemindersPress: () => void;
};

type QuickActionItem = {
  id: string;
  title: string;
  icon: typeof FileText;
  iconColor: string;
  iconBackground: string;
  onPress: () => void;
};

export default function HomeQuickActions({
    onApplicationsPress,
    onSavedProgramsPress,
    onRemindersPress
}: HomeQuickActionsProps) {
  const { t } = useTranslation();
  const { width, fontScale } = useWindowDimensions();

  const useVerticalLayout = width < 360 || fontScale >= 1.3;

  const actions: QuickActionItem[] = [
    {
      id: "applications",
      title: t("navigation.applications"),
      icon: FileText,
      iconColor: "#0352CE",
      iconBackground: "#EFF6FF",
      onPress: onApplicationsPress,
    },
    {
      id: "saved-programs",
      title: t("programs.bookmarks.title"),
      icon: Bookmark,
      iconColor: "#D97706",
      iconBackground: "#FFF7ED",
      onPress: onSavedProgramsPress,
    },
    {
      id: "reminders",
      title: t("reminders.title"),
      icon: Bell,
      iconColor: "#F5222D",
      iconBackground: "#FEF2F2",
      onPress: onRemindersPress,
    },
  ];

  return (
      <View>
        <Text
            accessibilityRole="header"
            className="text-lg font-semibold text-foreground"
        >
          {t("home.quickActions.title")}
        </Text>

        <View
            className={
              useVerticalLayout
                  ? "mt-3 gap-3"
                  : "mt-3 flex-row gap-3"
            }
        >
          {actions.map((action) => {
            const Icon = action.icon;

            return (
                <Pressable
                    key={action.id}
                    onPress={action.onPress}
                    accessibilityRole="button"
                    accessibilityLabel={action.title}
                    className={
                      useVerticalLayout
                          ? "flex-row items-center gap-3 rounded-xl border border-border bg-background p-3 active:bg-secondary"
                          : "flex-1 items-center gap-2 rounded-xl border border-border bg-background px-2 py-4 active:bg-secondary"
                    }
                >
                  <View
                      className="h-11 w-11 items-center justify-center rounded-xl"
                      style={{
                        backgroundColor: action.iconBackground,
                      }}
                  >
                    <Icon
                        size={23}
                        color={action.iconColor}
                    />
                  </View>

                  <Text
                      className={
                        useVerticalLayout
                            ? "flex-1 text-sm font-medium text-foreground"
                            : "text-center text-sm font-medium text-foreground"
                      }
                  >
                    {action.title}
                  </Text>
                </Pressable>
            );
          })}
        </View>
      </View>
  );
}
