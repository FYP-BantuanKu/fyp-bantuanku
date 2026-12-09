import { Text } from "react-native";
import { useTranslation } from "react-i18next";

import CollapsibleSection from "../../layout/CollapsibleSection";
import BaApplicationForm from "../jkm/forms/BaApplicationForm";
import BatApplicationForm from "../jkm/forms/BatApplicationForm";
import BptApplicationForm from "../jkm/forms/BptApplicationForm";
import BweApplicationForm from "../jkm/forms/BweApplicationForm";

import type {JkmApplicationDraftData} from "../../../types/applications";

export type JkmProgramSpecificSectionProps = {
  data: JkmApplicationDraftData | null;
  onChange: (data: JkmApplicationDraftData) => void;
  disabled?: boolean;
  defaultExpanded?: boolean;
  expanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  complete: boolean
};

export default function JkmProgramSpecificSection({
    data,
    onChange,
    disabled = false,
    defaultExpanded = true,
    complete,
    expanded,
    onExpandedChange
}: JkmProgramSpecificSectionProps) {
  const { t } = useTranslation();

  const renderProgramForm = () => {
    if (!data) {
      return (
          <Text className="text-sm text-muted-foreground">
            {t("applications.jkm.messages.notAvailable")}
          </Text>
      );
    }

    switch (data.programCode) {
      case "BA":
        return (
            <BaApplicationForm
                data={data.programSpecificData}
                disabled={disabled}
                onChange={programSpecificData =>
                    onChange({
                      ...data,
                      programSpecificData
                    })
                }
            />
        );

      case "BAT":
        return (
            <BatApplicationForm
                data={data.programSpecificData}
                disabled={disabled}
                onChange={(programSpecificData) =>
                    onChange({
                      ...data,
                      programSpecificData
                    })
                }
            />
        );

      case "BPT":
        return (
            <BptApplicationForm
                data={data.programSpecificData}
                disabled={disabled}
                onChange={(programSpecificData) =>
                    onChange({
                      ...data,
                      programSpecificData
                    })
                }
            />
        );

      case "BWE":
        return (
            <BweApplicationForm
                data={data.programSpecificData}
                disabled={disabled}
                onChange={(programSpecificData) =>
                    onChange({
                      ...data,
                      programSpecificData
                    })
                }
            />
        );

      default: {
        void data;

        return null;
      }
    }
  };

  return (
      <CollapsibleSection
          title={t("applications.jkm.sections.programSpecificInformation")}
          defaultExpanded={defaultExpanded}
          expanded={expanded}
          onExpandedChange={onExpandedChange}
          summaryAlwaysVisible
          summary={
            <Text
                className={`text-sm font-medium ${
                    complete
                        ? "text-success-dark"
                        : "text-warning-dark"
                }`}
            >
              {t(
                  complete
                      ? "applications.jkm.readiness.complete"
                      : "applications.jkm.readiness.incomplete"
              )}
            </Text>
          }
      >
        {renderProgramForm()}
      </CollapsibleSection>
  );
}
