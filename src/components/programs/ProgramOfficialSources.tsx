import { Alert, Pressable, Text, View } from "react-native";
import * as Linking from "expo-linking";
import { ExternalLink, FileText, Globe } from "lucide-react-native";
import { useTranslation } from "react-i18next";

import type { ProgramSource } from "../../types/programs";

import CollapsibleSection from "../layout/CollapsibleSection";

export type ProgramOfficialSourcesProps = {
  officialUrl: string;
  sources: ProgramSource[];
};

// Validate and normalize HTTPS URLs
function normalizeHttpsUrl(
    value: string | null | undefined
): string | null {
  if (!value?.trim()) {
    return null;
  }

  try {
    const url = new URL(value.trim());

    if (
        url.protocol !== "https:" ||
        !url.hostname ||
        url.username ||
        url.password
    ) {
      return null;
    }

    return url.href;
  } catch {
    return null;
  }
}

// Identify PDF references
function isPdfUrl(value: string): boolean {
  return new URL(value).pathname
      .toLowerCase()
      .endsWith(".pdf");
}

export default function ProgramOfficialSources({
                                                 officialUrl: rawOfficialUrl,
                                                 sources: rawSources
                                               }: ProgramOfficialSourcesProps) {
  const { t } = useTranslation();

  const officialUrl = normalizeHttpsUrl(
      rawOfficialUrl
  );

  const seenUrls = new Set<string>();

  if (officialUrl) {
    seenUrls.add(officialUrl);
  }

  // Remove invalid and duplicate source URLs
  const sources = rawSources.flatMap((source) => {
    const url = normalizeHttpsUrl(source.url);

    if (!url || seenUrls.has(url)) {
      return [];
    }

    seenUrls.add(url);

    return [{
      name: source.name,
      url,
    }];
  });

  // Open an external website
  const handleOpenWebsite = async (
      value: string
  ): Promise<void> => {
    const url = normalizeHttpsUrl(value);

    try {
      if (!url) {
        throw new Error("Invalid website URL");
      }

      await Linking.openURL(url);
    } catch (error) {
      if (__DEV__) {
        console.error(
            "Failed to open official website:",
            error
        );
      }

      Alert.alert(
          t("common.error"),
          t("programs.errors.openWebsite")
      );
    }
  };

  return (
      <CollapsibleSection
          title={t("programs.details.officialSources")}
      >
        <View className="gap-4">

          {/* Reference sources */}
          {sources.map((source, index) => {
            const SourceIcon = isPdfUrl(source.url)
                ? FileText
                : Globe;

            return (
                <Pressable
                    key={source.url}
                    accessibilityRole="link"
                    accessibilityLabel={source.name}
                    onPress={() => {
                      void handleOpenWebsite(source.url);
                    }}
                    className={`
                      flex-row
                      items-center
                      gap-3
                      py-3
                      active:opacity-70
                      ${index < sources.length - 1
                        ? "border-b border-border"
                        : ""}
                    `}
                >
                  <View className="h-10 w-10 items-center justify-center rounded-lg bg-secondary">
                    <SourceIcon
                        size={20}
                        color="#0352CE"
                        strokeWidth={1.8}
                    />
                  </View>

                  <Text className="flex-1 text-sm font-medium leading-5 text-foreground">
                    {source.name}
                  </Text>

                  <ExternalLink
                      size={16}
                      color="#626775"
                      strokeWidth={1.8}
                  />
                </Pressable>
            );
          })}

          {/* Official application website */}
          {officialUrl && (
              <Pressable
                  accessibilityRole="link"
                  accessibilityLabel={t(
                      "programs.details.officialWebsite"
                  )}
                  onPress={() => {
                    void handleOpenWebsite(officialUrl);
                  }}
                  className="min-h-12 flex-row items-center justify-center gap-2 rounded-xl bg-secondary px-3 py-3 active:opacity-70"
              >
                <Globe
                    size={18}
                    color="#0352CE"
                    strokeWidth={1.8}
                />

                <Text className="shrink text-center text-sm font-semibold text-primary">
                  {t("programs.details.visitWebsite")}
                </Text>

                <ExternalLink
                    size={16}
                    color="#0352CE"
                    strokeWidth={1.8}
                />
              </Pressable>
          )}

          {/* Empty state */}
          {sources.length === 0 && !officialUrl && (
              <Text className="text-sm leading-5 text-muted-foreground">
                {t("programs.details.informationUnavailable")}
              </Text>
          )}

        </View>
      </CollapsibleSection>
  );
}
