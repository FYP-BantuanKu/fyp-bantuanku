import { Pressable, Text, View } from "react-native";
import { ArrowRight, ClipboardCheck } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import Svg, { Circle, Path } from "react-native-svg";

type EligibilityShortcutCardProps = {
  onPress: () => void;
};

function EligibilityIllustration() {
  return (
      <Svg
          width={88}
          height={100}
          viewBox="0 0 100 110"
          accessible={false}
      >
        <Circle
            cx={50}
            cy={55}
            r={42}
            fill="#FFFFFF"
            opacity={0.1}
        />

        <Circle
            cx={50}
            cy={55}
            r={32}
            fill="#FFFFFF"
            opacity={0.1}
        />

        <Path
            d="M50 16 L80 28 V53 Q80 80 50 94 Q20 80 20 53 V28 Z"
            fill="#DCEBFF"
            stroke="#FFFFFF"
            strokeWidth={2}
        />

        <Path
            d="M50 25 L72 34 V53 Q72 73 50 85 Q28 73 28 53 V34 Z"
            fill="#0878EA"
        />

        <Path
            d="M36 54 L46 64 L65 43"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={6}
            strokeLinecap="round"
            strokeLinejoin="round"
        />

        <Path
            d="M87 9 V25 M79 17 H95"
            stroke="#FFC21C"
            strokeWidth={3}
            strokeLinecap="round"
        />

        <Circle cx={10} cy={78} r={4} fill="#FFC21C" />
        <Circle cx={89} cy={81} r={3} fill="#FD9E12" />
      </Svg>
  );
}

export default function EligibilityShortcutCard({
    onPress
}: EligibilityShortcutCardProps) {
  const { t } = useTranslation();

  return (
      <Pressable
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={t("home.eligibilityShortcut.action")}
          accessibilityHint={t("home.eligibilityShortcut.description")}
          className="overflow-hidden rounded-2xl bg-primary active:opacity-90"
      >
        <View className="flex-row items-center gap-3 p-5">
          <View className="flex-1">
            <Text className="text-xl font-bold text-white">
              {t("home.eligibilityShortcut.title")}
            </Text>

            <Text className="mt-2 text-sm leading-5 text-blue-100">
              {t("home.eligibilityShortcut.description")}
            </Text>
          </View>

          <View
              accessible={false}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
          >
            <EligibilityIllustration />
          </View>
        </View>

        <View className="min-h-14 flex-row items-center gap-3 bg-primary-dark px-5 py-4">
          <ClipboardCheck size={21} color="#FFFFFF" />

          <Text className="flex-1 text-base font-semibold text-white">
            {t("home.eligibilityShortcut.action")}
          </Text>

          <ArrowRight size={21} color="#FFFFFF" />
        </View>
      </Pressable>
  );
}
