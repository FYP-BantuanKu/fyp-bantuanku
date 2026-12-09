import { Text, View } from "react-native";
import {
  CircleCheck,
  AlertCircle,
  Minus,
} from "lucide-react-native";

export type ApplicationReadinessRowProps = {
  label: string;
  complete: boolean;
  completeLabel: string;
  incompleteLabel: string;
  notRequired?: boolean;
  notRequiredLabel?: string;
  className?: string;
};

export default function ApplicationReadinessRow({
    label,
    complete,
    completeLabel,
    incompleteLabel,
    notRequired = false,
    notRequiredLabel,
    className = ""
}: ApplicationReadinessRowProps) {
  const statusClassName = notRequired
      ? "text-muted-foreground"
      : complete
          ? "text-success-dark"
          : "text-warning-dark";

  const statusLabel = notRequired
      ? notRequiredLabel ?? "Not required"
      : complete
          ? completeLabel
          : incompleteLabel;

  return (
      <View
          className={`flex-row items-center gap-2.5 py-1 ${className}`}
      >
        <View className="h-5 w-5 shrink-0 items-center justify-center">
          {notRequired ? (
              <Minus
                  size={18}
                  color="#626775"
              />
          ) : complete ? (
              <CircleCheck
                  size={18}
                  color="#16A34A"
              />
          ) : (
              <AlertCircle
                  size={18}
                  color="#B45309"
              />
          )}
        </View>

        <Text className="flex-1 text-sm text-foreground">
          {label}
        </Text>

        <Text
            className={`max-w-[35%] shrink text-right text-xs font-medium ${statusClassName}`}
        >
          {statusLabel}
        </Text>
      </View>
  );
}
