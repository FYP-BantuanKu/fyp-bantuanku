import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
} from "react-native";
import { ArrowRight } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  RadialGradient,
  Rect,
  Stop,
} from "react-native-svg";

export type EligibilityAssessmentCardProps = {
  loading: boolean;
  hasChecked: boolean;
  assessedCount: number;
  eligibleCount: number;
  totalCount: number;
  hasError: boolean;
  onPress: () => void;
};

const orbitalRadii = [27, 43, 60, 79, 99, 121];

// Decorative card background
function AssessmentCardBackground() {
  return (
      <View
          pointerEvents="none"
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className="absolute inset-0"
      >
        <Svg
            width="100%"
            height="100%"
            viewBox="0 0 360 150"
            preserveAspectRatio="xMidYMid slice"
        >
          <Defs>
            <LinearGradient
                id="assessmentGradient"
                x1="0%"
                y1="100%"
                x2="100%"
                y2="0%"
            >
              <Stop
                  offset="0%"
                  stopColor="#10265E"
              />

              <Stop
                  offset="55%"
                  stopColor="#0352CE"
              />

              <Stop
                  offset="100%"
                  stopColor="#438BFA"
              />
            </LinearGradient>

            <RadialGradient
                id="assessmentGlow"
                cx="50%"
                cy="50%"
                rx="50%"
                ry="50%"
            >
              <Stop
                  offset="0%"
                  stopColor="#A5D8FF"
                  stopOpacity={0.6}
              />

              <Stop
                  offset="100%"
                  stopColor="#A5D8FF"
                  stopOpacity={0}
              />
            </RadialGradient>
          </Defs>

          <Rect
              width="360"
              height="150"
              fill="url(#assessmentGradient)"
          />

          <Circle
              cx={332}
              cy={18}
              r={104}
              fill="url(#assessmentGlow)"
          />

          {orbitalRadii.map((radius) => (
              <Circle
                  key={radius}
                  cx={334}
                  cy={12}
                  r={radius}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeOpacity={0.17}
                  strokeWidth={0.8}
              />
          ))}

          <Circle
              cx={274}
              cy={12}
              r={3}
              fill="#D7EEFF"
          />

          <Circle
              cx={310}
              cy={69}
              r={2.5}
              fill="#B8DFFF"
          />

          <Circle
              cx={236}
              cy={25}
              r={2}
              fill="#FFFFFF"
              opacity={0.7}
          />
        </Svg>
      </View>
  );
}

export default function EligibilityAssessmentCard({
    loading,
    hasChecked,
    assessedCount,
    eligibleCount,
    totalCount,
    hasError,
    onPress
}: EligibilityAssessmentCardProps) {
  const { t } = useTranslation();

  const translationKey = "programs.eligibility.assessmentCard";

  const hasAssessments = assessedCount > 0;

  const isCompleted =
      totalCount > 0 &&
      assessedCount === totalCount &&
      !hasError;

  // Resolve card content
  let title = t(`${translationKey}.title`);
  let description = t(`${translationKey}.description`);
  let buttonLabel = t("programs.eligibility.checkEligibility");

  if (loading) {
    title = t(`${translationKey}.checkingTitle`);
    description = t(`${translationKey}.checkingDescription`);
    buttonLabel = t("programs.eligibility.checking");
  } else if (hasError && !hasAssessments) {
    title = t(`${translationKey}.failedTitle`);
    description = t(`${translationKey}.failedDescription`);
    buttonLabel = t("common.retry");
  } else if (isCompleted) {
    title = t(`${translationKey}.completedTitle`);
    description = t(`${translationKey}.completedDescription`, {
      eligible: eligibleCount,
      assessed: assessedCount,
    });
    buttonLabel = t("programs.eligibility.recheckEligibility");
  } else if (hasAssessments) {
    title = t(`${translationKey}.partialTitle`);
    description = t(`${translationKey}.partialDescription`, {
      assessed: assessedCount,
      total: totalCount,
    });
    buttonLabel = t("programs.eligibility.recheckEligibility");
  } else if (hasChecked) {
    buttonLabel = t("programs.eligibility.recheckEligibility");
  }

  return (
      <View className="relative overflow-hidden rounded-2xl bg-primary">
        <AssessmentCardBackground />

        <View className="p-4">
          <Text className="text-xs font-semibold uppercase tracking-widest text-[#DCEBFF]">
            {t(`${translationKey}.label`)}
          </Text>

          <View
              className="mt-3"
              accessibilityLiveRegion="polite"
          >
            <Text className="text-xl font-bold leading-7 text-white">
              {title}
            </Text>

            <Text className="mt-1 text-sm leading-5 text-[#D6E6FF]">
              {description}
            </Text>
          </View>

          <Pressable
              accessibilityRole="button"
              accessibilityLabel={buttonLabel}
              accessibilityState={{
                disabled: loading,
                busy: loading,
              }}
              onPress={onPress}
              disabled={loading}
              className={`
                mt-4
                min-h-11
                flex-row
                items-center
                rounded-xl
                bg-white/95
                px-3
                py-2.5
                active:bg-[#DCEBFF]
                ${loading ? "opacity-80" : ""}
              `}
          >
            <View className="w-6" />

            <Text className="flex-1 text-center text-sm font-semibold text-primary">
              {buttonLabel}
            </Text>

            <View className="w-6 items-center justify-center">
              {loading ? (
                  <ActivityIndicator
                      size="small"
                      color="#0352CE"
                  />
              ) : (
                  <ArrowRight
                      size={18}
                      color="#0352CE"
                      strokeWidth={2}
                  />
              )}
            </View>
          </Pressable>
        </View>
      </View>
  );
}
