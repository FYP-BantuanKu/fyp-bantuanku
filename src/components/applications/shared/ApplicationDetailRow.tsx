import { Text, View } from "react-native";

export type ApplicationDetailRowProps = {
  label: string;
  value?: string | number | boolean | null;
  fallback: string;
  selectable?: boolean;
  className?: string;
};

export default function ApplicationDetailRow({
    label,
    value,
    fallback,
    selectable = true,
    className = ""
}: ApplicationDetailRowProps) {
  const hasValue =
      value !== null &&
      value !== undefined &&
      (typeof value !== "string" || value.trim().length > 0) &&
      (typeof value !== "number" || Number.isFinite(value));

  const displayValue = hasValue
      ? String(value)
      : fallback;

  return (
      <View
          className={`flex-row items-start justify-between gap-3 py-1.5 ${className}`}
      >
        <Text className="w-[40%] shrink-0 text-sm text-muted-foreground">
          {label}
        </Text>

        <Text
            className={`flex-1 text-right text-sm ${
                hasValue
                    ? "font-medium text-foreground"
                    : "text-muted-foreground"
            }`}
            selectable={selectable}
        >
          {displayValue}
        </Text>
      </View>
  );
}
