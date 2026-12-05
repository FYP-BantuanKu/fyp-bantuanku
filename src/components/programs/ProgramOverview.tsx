import { Text, View } from "react-native";
import { CalendarDays, Info } from "lucide-react-native";
import { useTranslation } from "react-i18next";

import type { AidProgram } from "../../types/programs";
import { formatDate } from "../../utils/dateUtils";

import CollapsibleSection from "../layout/CollapsibleSection";
import ProgramOfficialSources from "./ProgramOfficialSources";

export type ProgramOverviewProps = {
  program: AidProgram;
};

type InformationListProps = {
  items: string[];
  numbered?: boolean;
};

const informationSections = [
  {
    key: "eligibilityRequirements",
    defaultExpanded: true,
    numbered: false,
  },
  {
    key: "benefits",
    defaultExpanded: false,
    numbered: false,
  },
  {
    key: "requiredDocuments",
    defaultExpanded: false,
    numbered: false,
  },
  {
    key: "applicationProcedures",
    defaultExpanded: false,
    numbered: true,
  },
] as const;

// Display program information as a list
function InformationList({
    items,
    numbered = false
}: InformationListProps) {
  const { t } = useTranslation();

  if (items.length === 0) {
    return (
        <Text className="text-sm leading-5 text-muted-foreground">
          {t("programs.details.informationUnavailable")}
        </Text>
    );
  }

  return (
      <View className="gap-3">
        {items.map((item, index) => (
            <View
                key={`${index}-${item}`}
                className="flex-row items-start gap-2"
            >
              <Text
                  className={`
                    text-sm
                    font-medium
                    leading-5
                    text-primary
                    ${numbered ? "min-w-5" : "w-3"}
                  `}
              >
                {numbered ? `${index + 1}.` : "•"}
              </Text>

              <Text className="flex-1 text-sm leading-5 text-foreground">
                {item}
              </Text>
            </View>
        ))}
      </View>
  );
}

export default function ProgramOverview({
    program
}: ProgramOverviewProps) {
  const { t, i18n } = useTranslation();

  const language = i18n.resolvedLanguage ?? i18n.language;

  const contentKey = `programs.content.${program.code}`;

  const unavailable = t(
      "programs.details.informationUnavailable"
  );

  // Format the information review date
  const lastReviewed = formatDate(
      program.lastReviewedAt,
      language,
      unavailable
  );

  const description = t(`${contentKey}.description`, {
    defaultValue: program.description ?? "",
  });

  const applicationPeriod = t(
      `${contentKey}.applicationPeriod`,
      {
        defaultValue: "",
      }
  );

  // Retrieve localized information lists
  const getContentArray = (key: string): string[] => {
    const value = t(`${contentKey}.${key}`, {
      returnObjects: true,
      defaultValue: [],
    });

    if (!Array.isArray(value)) {
      return [];
    }

    return value.filter(
        (item): item is string =>
            typeof item === "string" &&
            item.trim().length > 0
    );
  };

  return (
      <View className="gap-3">

        {/* Program description */}
        <Text className="mb-1 text-sm leading-6 text-foreground">
          {description.trim() || unavailable}
        </Text>

        {/* Program information */}
        {informationSections.map((section) => (
            <CollapsibleSection
                key={`${program.code}-${section.key}`}
                title={t(`programs.details.${section.key}`)}
                defaultExpanded={section.defaultExpanded}
            >
              <InformationList
                  items={getContentArray(section.key)}
                  numbered={section.numbered}
              />
            </CollapsibleSection>
        ))}

        {/* Application period */}
        <CollapsibleSection
            key={`${program.code}-applicationPeriod`}
            title={t("programs.details.applicationPeriod")}
        >
          <Text className="text-sm leading-5 text-foreground">
            {applicationPeriod.trim() || unavailable}
          </Text>
        </CollapsibleSection>

        {/* Additional notes */}
        <CollapsibleSection
            key={`${program.code}-notes`}
            title={t("programs.details.notes")}
        >
          <InformationList
              items={getContentArray("notes")}
          />
        </CollapsibleSection>

        {/* Official sources */}
        <ProgramOfficialSources
            key={`${program.code}-sources`}
            program={program}
        />

        {/* Information review date */}
        <View className="mt-1 flex-row items-start gap-2">
          <CalendarDays
              size={16}
              color="#626775"
              strokeWidth={1.8}
          />

          <Text className="flex-1 text-xs leading-5 text-muted-foreground">
            {t("programs.details.lastReviewed")}: {lastReviewed}
          </Text>
        </View>

        {/* Information disclaimer */}
        {/*<View className="flex-row items-start gap-2">*/}
        {/*  <Info*/}
        {/*      size={16}*/}
        {/*      color="#626775"*/}
        {/*      strokeWidth={1.8}*/}
        {/*  />*/}

        {/*  <Text className="flex-1 text-xs leading-5 text-muted-foreground">*/}
        {/*    {t("programs.details.informationDisclaimer")}*/}
        {/*  </Text>*/}
        {/*</View>*/}

      </View>
  );
}
