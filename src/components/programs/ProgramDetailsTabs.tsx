import { Pressable, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

export type ProgramDetailsTab = "overview" | "eligibility";

export type ProgramDetailsTabsProps = {
  value: ProgramDetailsTab;
  onChange: (value: ProgramDetailsTab) => void;
};

const tabs = [
  {
    value: "overview",
    labelKey: "programs.details.overview",
  },
  {
    value: "eligibility",
    labelKey: "programs.details.myEligibility",
  },
] as const;

export default function ProgramDetailsTabs({
    value,
    onChange
}: ProgramDetailsTabsProps) {
  const { t } = useTranslation();

  return (
      <View
          accessibilityRole="tablist"
          className="flex-row border-b border-border"
      >
        {tabs.map((tab) => {
          const selected = value === tab.value;

          return (
              <Pressable
                  key={tab.value}
                  accessibilityRole="tab"
                  accessibilityLabel={t(tab.labelKey)}
                  accessibilityState={{ selected }}
                  onPress={() => {
                    if (!selected) {
                      onChange(tab.value);
                    }
                  }}
                  className={`
                    min-h-12
                    flex-1
                    items-center
                    justify-center
                    border-b-2
                    px-2
                    py-3
                    ${selected
                      ? "border-primary"
                      : "border-transparent active:opacity-70"}
                  `}
              >
                <Text
                    className={`
                      text-center
                      text-sm
                      ${selected
                        ? "font-semibold text-primary"
                        : "font-medium text-muted-foreground"}
                    `}
                >
                  {t(tab.labelKey)}
                </Text>
              </Pressable>
          );
        })}
      </View>
  );
}
