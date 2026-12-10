import type { ReactNode } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  View
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useTranslation } from "react-i18next";
import { RefreshCw } from "lucide-react-native";

import Screen from "../../layout/Screen";
import ScreenHeader from "../../layout/ScreenHeader";
import LoadingState from "../../feedback/LoadingState";
import Alert from "../../ui/Alert";

import type {
  ExternalApplicationProvider
} from "../../../types/applications";

type ApplicationScreenLayoutProps = {
  provider: ExternalApplicationProvider;
  programCode?: string;
  loading: boolean;
  error?: string | null;
  children: ReactNode;
  actions?: ReactNode;
  onRefresh?: () => void | Promise<void>;
  refreshDisabled?: boolean;
  autosaveIndicator?: ReactNode;
};

export default function ApplicationScreenLayout({
    provider,
    programCode,
    loading,
    error,
    children,
    actions,
    onRefresh,
    autosaveIndicator,
    refreshDisabled = false
}: ApplicationScreenLayoutProps) {
  const { t } = useTranslation();
  const navigation = useNavigation();

  const isRefreshDisabled = loading || refreshDisabled;

  return (
      <Screen
          scroll={false}
          header={
            <ScreenHeader
                title={t(`applications.${provider}.title`, {
                  programCode
                })}
                onBack={() => navigation.goBack()}
                rightAction={
                    onRefresh && (
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={t(
                                `applications.${provider}.buttons.refresh`
                            )}
                            accessibilityState={{
                              disabled: isRefreshDisabled,
                              busy: loading
                            }}
                            disabled={isRefreshDisabled}
                            onPress={() => void onRefresh()}
                            className={`
                      h-11 w-11
                      items-center justify-center
                      rounded-xl bg-secondary
                      ${isRefreshDisabled ? "opacity-50" : ""}
                    `}
                        >
                          {loading ? (
                              <ActivityIndicator color="#0352CE" />
                          ) : (
                              <RefreshCw size={20} color="#626775" />
                          )}
                        </Pressable>
                    )
                }
            />
          }
      >
        {loading ? (
            <LoadingState
                title={t(`applications.${provider}.messages.loading`)}
            />
        ) : (
            <>
              <ScrollView
                  className="flex-1"
                  contentContainerClassName="gap-3 pb-6"
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                  keyboardDismissMode={
                    Platform.OS === "ios"
                        ? "interactive"
                        : "on-drag"
                  }
                  automaticallyAdjustKeyboardInsets={
                      Platform.OS === "ios"
                  }
                  contentInsetAdjustmentBehavior="never"
                  bounces={false}
                  alwaysBounceVertical={false}
              >
                {error && (
                    <Alert
                        variant="error"
                        title={t(
                            `applications.${provider}.messages.attentionRequired`
                        )}
                    >
                      {t(error, { defaultValue: error })}
                    </Alert>
                )}

                {children}
              </ScrollView>

              {(actions || autosaveIndicator) && (
                  <View className="gap-2 border-t border-border bg-background pb-4 pt-3">
                    {autosaveIndicator}
                    {actions}
                  </View>
              )}
            </>
        )}
      </Screen>
  );
}
