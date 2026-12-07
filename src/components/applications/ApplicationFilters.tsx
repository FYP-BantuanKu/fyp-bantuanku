import {
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from "react-native";

import { useTranslation } from "react-i18next";

import type {
  ApplicationFilter,
} from "../../utils/applications/applicationUtils";

type ApplicationFiltersProps = {
  selectedFilter: ApplicationFilter;
  counts: Record<ApplicationFilter, number>;
  onFilterChange: (filter: ApplicationFilter) => void;
};

const FILTERS: readonly ApplicationFilter[] = [
  "all",
  "in_progress",
  "submitted",
];

const FILTER_LABELS: Record<ApplicationFilter, string> = {
  all: "applications.filters.all",
  in_progress: "applications.filters.inProgress",
  submitted: "applications.filters.submitted",
};

export default function ApplicationFilters({
    selectedFilter,
    counts,
    onFilterChange
}: ApplicationFiltersProps) {
  const { t } = useTranslation();
  const { width, fontScale } = useWindowDimensions();

  const useVerticalLayout =
      width < 360 || fontScale >= 1.3;

  return (
      <View
          accessibilityRole="tablist"
          className={`gap-1 rounded-xl bg-secondary p-1 ${
              useVerticalLayout ? "flex-col" : "flex-row"
          }`}
      >
        {FILTERS.map(filter => {
          const selected = selectedFilter === filter;

          const label = t("applications.filters.labelWithCount", {
            label: t(FILTER_LABELS[filter]),
            count: counts[filter],
          });

          return (
              <Pressable
                  key={filter}
                  accessibilityRole="tab"
                  accessibilityLabel={label}
                  accessibilityState={{ selected }}
                  onPress={() => onFilterChange(filter)}
                  className={`
                    min-h-11
                    items-center
                    justify-center
                    rounded-lg
                    border
                    px-2
                    py-2
                    ${useVerticalLayout ? "" : "flex-1"}
                    ${
                      selected
                          ? "border-border bg-background"
                          : "border-transparent"
                  }
                    active:opacity-70
                  `}
              >
                <Text
                    className={`text-center text-xs ${
                        selected
                            ? "font-semibold text-primary"
                            : "font-medium text-muted-foreground"
                    }`}
                >
                  {label}
                </Text>
              </Pressable>
          );
        })}
      </View>
  );
}
