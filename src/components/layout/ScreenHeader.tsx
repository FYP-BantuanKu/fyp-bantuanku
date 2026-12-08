import type { ReactNode } from "react";
import { Pressable, Text, View, type ViewProps } from "react-native";
import { ArrowLeft } from "lucide-react-native";
import { useTranslation } from "react-i18next";

export type ScreenHeaderProps = ViewProps & {
  title: string;
  description?: string;
  onBack?: () => void;
  rightAction?: ReactNode;
};

export default function ScreenHeader({
    title,
    description,
    onBack,
    rightAction,
    className = "",
    ...props
}: ScreenHeaderProps) {
  const { t } = useTranslation();

  return (
      <View
          {...props}
          className={className}
      >
        <View className="flex-row items-center">
          {onBack && (
              <Pressable
                  onPress={onBack}
                  accessibilityRole="button"
                  accessibilityLabel={t("common.back")}
                  hitSlop={8}
                  className="mr-3 h-10 w-10 items-center justify-center"
              >
                <ArrowLeft size={24} color="#111827" />
              </Pressable>
          )}

          <Text className="flex-1 text-2xl font-bold text-foreground">
            {title}
          </Text>

          {rightAction && (
              <View className="ml-3">
                {rightAction}
              </View>
          )}
        </View>

        {description && (
            <Text
              className={`
                mt-2
                text-base
                leading-6
                text-muted-foreground
                ${onBack ? "ml-[52px]" : ""}
              `}
            >
              {description}
            </Text>
        )}
      </View>
  );
}
