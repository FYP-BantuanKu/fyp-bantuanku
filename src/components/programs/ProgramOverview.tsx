import { Text, View } from "react-native";
import { CalendarDays } from "lucide-react-native";
import { useTranslation } from "react-i18next";

import type { ProgramDetails } from "../../types/programs";
import { formatDate } from "../../utils/dateUtils";

import CollapsibleSection from "../layout/CollapsibleSection";
import ProgramOfficialSources from "./ProgramOfficialSources";

export type ProgramOverviewProps = {
  details: ProgramDetails;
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
    details
}: ProgramOverviewProps) {
  const { t } = useTranslation();

  const { content, programCode } = details;

  const unavailable = t(
      "programs.details.informationUnavailable"
  );

  // Format the information review date
  const lastReviewed = formatDate(
      details.lastReviewedAt,
      details.language,
      unavailable
  );

  return (
      <View className="gap-3">

        {/* Program description */}
        <Text className="mb-1 text-sm leading-6 text-foreground">
          {content.description.trim() || unavailable}
        </Text>

        {/* Program information */}
        {informationSections.map((section) => (
            <CollapsibleSection
                key={`${programCode}-${section.key}`}
                title={t(`programs.details.${section.key}`)}
                defaultExpanded={section.defaultExpanded}
            >
              <InformationList
                  items={content[section.key]}
                  numbered={section.numbered}
              />
            </CollapsibleSection>
        ))}

        {/* Application period */}
        <CollapsibleSection
            key={`${programCode}-applicationPeriod`}
            title={t("programs.details.applicationPeriod")}
        >
          <Text className="text-sm leading-5 text-foreground">
            {content.applicationPeriod.trim() || unavailable}
          </Text>
        </CollapsibleSection>

        {/* Additional notes */}
        <CollapsibleSection
            key={`${programCode}-notes`}
            title={t("programs.details.notes")}
        >
          <InformationList items={content.notes} />
        </CollapsibleSection>

        {/* Official sources */}
        <ProgramOfficialSources
            key={`${programCode}-sources`}
            officialUrl={details.officialUrl}
            sources={details.sources}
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

      </View>
  );
}
