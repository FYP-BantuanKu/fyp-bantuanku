import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  AccessibilityInfo,
  Animated,
  Easing,
  Pressable,
  Text,
  View,
} from "react-native";

import {
  ChevronDown,
  ChevronUp,
  RefreshCw,
} from "lucide-react-native";

import Svg, {
  Defs,
  LinearGradient,
  Stop,
  Path,
  G,
} from "react-native-svg";

import { useTranslation } from "react-i18next";

import type {
  ApplicantEligibilityAssessment,
} from "../../services/eligibility/eligibility";

import type {
  EligibilityExplanationResult,
} from "../../types/eligibilityExplanation";

import type {
  SupportedLanguage,
} from "../../i18n/types";

import {
  isSupportedLanguage,
} from "../../i18n/language";

import {
  getEligibilityExplanation,
} from "../../services/eligibility/eligibility-ai-explanation/eligibilityExplanationService";

interface EligibilityExplanationProps {
  assessment: ApplicantEligibilityAssessment;
}

interface AnimatedSparklesProps {
  loading: boolean;
  idle: boolean;
  // title: string;
}

interface ExplanationContentProps
    extends EligibilityExplanationProps {
  language: SupportedLanguage;
}

const AI_COLOR = "#8B5CF6";

// Gemini-inspired AI icon
function GradientSparkles({
    glow = false
}: {
  glow?: boolean;
}) {
  const paths = [
    "M11 2C12.5 8 14 9.5 20 11C14 12.5 12.5 14 11 20C9.5 14 8 12.5 2 11C8 9.5 9.5 8 11 2Z",
    "M20 0Q21 3 24 4Q21 5 20 8Q19 5 16 4Q19 3 20 0Z",
    "M4 16Q5 19 8 20Q5 21 4 24Q3 21 0 20Q3 19 4 16Z",
  ];

  return (
      <Svg
          width={24}
          height={24}
          viewBox="-4 -4 32 32"
      >
        <Defs>
          <LinearGradient
              id="aiGradient"
              x1={0}
              y1={24}
              x2={24}
              y2={0}
              gradientUnits="userSpaceOnUse"
          >
            <Stop offset="0%" stopColor="#4285F4" />
            <Stop offset="45%" stopColor="#7967DE" />
            <Stop offset="75%" stopColor="#C66DC4" />
            <Stop offset="100%" stopColor="#EA786C" />
          </LinearGradient>
        </Defs>

        {glow ? (
            <>
              <G
                  fill="none"
                  stroke="url(#aiGradient)"
                  strokeWidth={7}
                  strokeOpacity={0.12}
                  strokeLinejoin="round"
                  strokeLinecap="round"
              >
                {paths.map((path, index) => (
                    <Path key={index} d={path} />
                ))}
              </G>

              <G
                  fill="none"
                  stroke="url(#aiGradient)"
                  strokeWidth={4.5}
                  strokeOpacity={0.25}
                  strokeLinejoin="round"
                  strokeLinecap="round"
              >
                {paths.map((path, index) => (
                    <Path key={index} d={path} />
                ))}
              </G>

              <G
                  fill="none"
                  stroke="url(#aiGradient)"
                  strokeWidth={2.5}
                  strokeOpacity={0.6}
                  strokeLinejoin="round"
                  strokeLinecap="round"
              >
                {paths.map((path, index) => (
                    <Path key={index} d={path} />
                ))}
              </G>
            </>
        ) : (
            <G fill="url(#aiGradient)">
              {paths.map((path, index) => (
                  <Path key={index} d={path} />
              ))}
            </G>
        )}
      </Svg>
  );
}

// AI icon animation
function AnimatedSparkles({
    loading,
    idle
}: AnimatedSparklesProps) {
  const shine = useRef(
      new Animated.Value(0)
  ).current;

  const [reduceMotion, setReduceMotion] = useState(true);

  useEffect(() => {
    let mounted = true;

    void AccessibilityInfo
        .isReduceMotionEnabled()
        .then((enabled) => {
          if (mounted) {
            setReduceMotion(enabled);
          }
        })
        .catch(() => {
          // Keep animation disabled
        });

    const subscription =
        AccessibilityInfo.addEventListener(
            "reduceMotionChanged",
            setReduceMotion
        );

    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    shine.stopAnimation();
    shine.setValue(0);

    if (reduceMotion || (!loading && !idle)) {
      return;
    }

    const animation = Animated.loop(
        Animated.sequence([
          Animated.delay(loading ? 0 : 4000),

          Animated.timing(shine, {
            toValue: 1,
            duration: 1000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
            isInteraction: false,
          }),

          Animated.timing(shine, {
            toValue: 0,
            duration: 1000,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
            isInteraction: false,
          }),
        ])
    );

    animation.start();

    return () => {
      animation.stop();
      shine.setValue(0);
    };
  }, [shine, loading, idle, reduceMotion]);

  const glowOpacity = shine.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.35],
  });

  return (
      <View className="h-8 w-8 items-center justify-center rounded-lg">
        <Animated.View
            pointerEvents="none"
            style={{
              position: "absolute",
              opacity: glowOpacity,
            }}
        >
          <GradientSparkles glow />
        </Animated.View>

        <GradientSparkles />
      </View>
  );
}

// Language-specific explanation content
function ExplanationContent({
    assessment,
    language
}: ExplanationContentProps) {
  const { t } = useTranslation();

  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(false);

  const [explanationResult, setExplanationResult] = useState<EligibilityExplanationResult | null>(null);
  const [retrySeconds, setRetrySeconds] = useState(0);

  const mountedRef = useRef(true);
  const loadingRef = useRef(false);

  const explanation = explanationResult?.explanation ?? null;
  const remainingAttempts = explanationResult?.remainingAttempts ?? 0;
  const retryAvailableAt = explanationResult?.retryAvailableAt ?? null;

  const rateLimit = explanation?.rateLimit ?? null;
  const rateLimiterUnavailable = rateLimit?.reason === "rate_limiter_unavailable";
  const globalRateLimit = rateLimit?.reason === "global_minute_limit" || rateLimit?.reason === "global_daily_limit";

  const retryDisabled =
      loading ||
      retrySeconds > 0 ||
      remainingAttempts === 0;

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Update the retry countdown
  useEffect(() => {
    if (
        !expanded ||
        retryAvailableAt === null ||
        remainingAttempts === 0
    ) {
      setRetrySeconds(0);
      return;
    }

    const availableAt = retryAvailableAt;

    const initialSeconds = Math.max(
        0,
        Math.ceil(
            (availableAt - Date.now()) / 1000
        )
    );

    setRetrySeconds(initialSeconds);

    if (initialSeconds === 0) {
      return;
    }

    const interval = setInterval(() => {
      const seconds = Math.max(
          0,
          Math.ceil(
              (availableAt - Date.now()) / 1000
          )
      );

      setRetrySeconds(seconds);

      if (seconds === 0) {
        clearInterval(interval);
      }
    }, 1000);

    return () => {
      clearInterval(interval);
    };
  }, [
    expanded,
    retryAvailableAt,
    remainingAttempts,
  ]);

  // Request or reuse an explanation
  async function handleGenerateExplanation(
      retry = false
  ) {
    if (loadingRef.current) {
      return;
    }

    if (
        retry &&
        (
            remainingAttempts === 0 ||
            (
                retryAvailableAt !== null &&
                Date.now() < retryAvailableAt
            )
        )
    ) {
      return;
    }

    loadingRef.current = true;
    setLoading(true);
    setExpanded(true);

    try {
      const result =
          await getEligibilityExplanation(
              assessment,
              language,
              retry
          );

      if (mountedRef.current) {
        setExplanationResult(result);

        setRetrySeconds(
            result.retryAvailableAt !== null
                ? Math.max(
                    0,
                    Math.ceil(
                        (
                            result.retryAvailableAt -
                            Date.now()
                        ) / 1000
                    )
                )
                : 0
        );
      }
    } finally {
      loadingRef.current = false;

      if (mountedRef.current) {
        setLoading(false);
      }
    }
  }

  // Expand or collapse the explanation
  function handleToggle() {
    if (expanded) {
      setExpanded(false);
      return;
    }

    setExpanded(true);

    if (!explanation && !loadingRef.current) {
      void handleGenerateExplanation();
    }
  }

  const title = loading
      ? t("eligibilityExplanation.generating")
      : explanation
          ? t("eligibilityExplanation.title")
          : t("eligibilityExplanation.action");

  // Format the retry waiting period
  const retryLabel =
      retrySeconds >= 3600
          ? t("eligibilityExplanation.retryInHours", {
            count: Math.ceil(retrySeconds / 3600),
          })
          : retrySeconds >= 60
              ? t("eligibilityExplanation.retryInMinutes", {
                count: Math.ceil(retrySeconds / 60),
              })
              : retrySeconds > 0
                  ? t("eligibilityExplanation.retryIn", {
                    seconds: retrySeconds,
                  })
                  : t("eligibilityExplanation.retry");

  return (
      <View className="border-t border-border pt-2">

        <Pressable
            onPress={handleToggle}
            accessibilityRole="button"
            accessibilityState={{
              expanded,
              busy: loading,
            }}
            accessibilityLabel={title}
            accessibilityHint={
              !explanation
                  ? t("eligibilityExplanation.privacyNotice")
                  : undefined
            }
            className="min-h-[44px] flex-row items-center gap-2 py-1 active:opacity-70"
        >
          <AnimatedSparkles loading={loading} idle={!explanation && !loading} />

          <Text
              className="flex-1 text-sm font-semibold"
              style={{ color: AI_COLOR }}
          >
            {title}
          </Text>

          {expanded ? (
              <ChevronUp
                  size={16}
                  color={AI_COLOR}
              />
          ) : (
              <ChevronDown
                  size={16}
                  color={AI_COLOR}
              />
          )}
        </Pressable>

        {expanded && (
            <View className="gap-2 pb-2 pt-1">

              {loading ? (
                  <View className="gap-2">
                    <View className="h-2 w-full rounded-full bg-violet-500/10" />

                    <View className="h-2 w-11/12 rounded-full bg-violet-500/10" />

                    <View className="h-2 w-2/3 rounded-full bg-violet-500/10" />

                    <Text className="text-xs text-muted-foreground">
                      {t(
                          "eligibilityExplanation.generating"
                      )}
                    </Text>
                  </View>
              ) : explanation ? (
                  <>
                    <Text className="text-sm leading-5 text-foreground">
                      {explanation.explanation}
                    </Text>

                    <Text className="mt-1 text-xs font-semibold text-foreground">
                      {t(
                          "eligibilityExplanation.nextSteps"
                      )}
                    </Text>

                    <View className="gap-1">
                      {explanation.nextSteps.map(
                          (step, index) => (
                              <View
                                  key={`${index}-${step}`}
                                  className="flex-row items-start gap-2"
                              >
                                <Text
                                    className="text-xs font-medium leading-5"
                                    style={{
                                      color: AI_COLOR,
                                    }}
                                >
                                  {index + 1}.
                                </Text>

                                <Text className="flex-1 text-xs leading-5 text-foreground">
                                  {step}
                                </Text>
                              </View>
                          )
                      )}
                    </View>

                    <View className="mt-1 gap-1 border-t border-border pt-2">

                      <Text className="text-xs font-medium text-muted-foreground">
                        {explanation.source === "ai"
                            ? t(
                                "eligibilityExplanation.aiGenerated"
                            )
                            : t(
                                "eligibilityExplanation.fallback"
                            )}
                      </Text>

                      <Text className="text-xs leading-4 text-muted-foreground">
                        {t(
                            "eligibilityExplanation.disclaimer"
                        )}
                      </Text>

                      {explanation.source === "fallback" && (
                          <View className="mt-1 gap-1">

                            {rateLimit && (
                                <View className="rounded-lg bg-amber-500/10 p-3">
                                  <Text className="text-xs font-semibold text-foreground">
                                    {t(
                                        rateLimiterUnavailable
                                            ? "eligibilityExplanation.aiTemporarilyUnavailable"
                                            : "eligibilityExplanation.rateLimitTitle"
                                    )}
                                  </Text>

                                  <Text className="mt-1 text-xs leading-5 text-muted-foreground">
                                    {t(
                                        rateLimiterUnavailable
                                            ? "eligibilityExplanation.rateLimiterUnavailable"
                                            : globalRateLimit
                                                ? "eligibilityExplanation.globalRateLimit"
                                                : "eligibilityExplanation.userRateLimit"
                                    )}
                                  </Text>
                                </View>
                            )}

                            {remainingAttempts > 0 ? (
                                <>
                                  <Pressable
                                      onPress={() => {
                                        void handleGenerateExplanation(true);
                                      }}
                                      disabled={retryDisabled}
                                      accessibilityRole="button"
                                      accessibilityState={{
                                        disabled: retryDisabled,
                                      }}
                                      accessibilityHint={
                                        t(
                                            "eligibilityExplanation.privacyNotice"
                                        )
                                      }
                                      className={`min-h-[44px] flex-row items-center gap-1 self-start ${
                                          retryDisabled
                                              ? "opacity-50"
                                              : "active:opacity-70"
                                      }`}
                                  >
                                    <RefreshCw
                                        size={12}
                                        color={AI_COLOR}
                                    />

                                    <Text
                                        className="text-xs font-medium"
                                        style={{
                                          color: AI_COLOR,
                                        }}
                                    >
                                      {/*{retrySeconds > 0*/}
                                      {/*    ? t(*/}
                                      {/*        "eligibilityExplanation.retryIn",*/}
                                      {/*        {*/}
                                      {/*          seconds: retrySeconds,*/}
                                      {/*        }*/}
                                      {/*    )*/}
                                      {/*    : t(*/}
                                      {/*        "eligibilityExplanation.retry"*/}
                                      {/*    )}*/}

                                      {retryLabel}
                                    </Text>
                                  </Pressable>

                                  <Text className="text-xs text-muted-foreground">
                                    {t(
                                        "eligibilityExplanation.remainingAttempts",
                                        {
                                          count: remainingAttempts,
                                        }
                                    )}
                                  </Text>
                                </>
                            ) : (
                                <Text className="text-xs leading-4 text-muted-foreground">
                                  {t(
                                      explanationResult?.attempts === 0
                                          ? "eligibilityExplanation.retryUnavailable"
                                          : "eligibilityExplanation.retryLimitReached"
                                  )}
                                </Text>
                            )}

                          </View>
                      )}
                    </View>
                  </>
              ) : null}

            </View>
        )}
      </View>
  );
}

// Resolve the selected system language
export default function EligibilityExplanation({
    assessment
}: EligibilityExplanationProps) {
  const { i18n } = useTranslation();

  const selectedLanguage =
      i18n.resolvedLanguage || i18n.language || "en";

  const language: SupportedLanguage =
      isSupportedLanguage(selectedLanguage)
          ? selectedLanguage
          : "en";

  return (
      <ExplanationContent
          key={`${assessment.programCode}-${assessment.assessedAt}-${language}`}
          assessment={assessment}
          language={language}
      />
  );
}
