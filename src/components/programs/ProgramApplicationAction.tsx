import { View } from "react-native";
import { useTranslation } from "react-i18next";

import Button from "../ui/Button";

export type ProgramApplicationActionProps = {
  onPress: () => void;
  label?: string;
  disabled?: boolean;
};

export default function ProgramApplicationAction({
    onPress,
    label = "programs.details.prepareApplication",
    disabled = false
}: ProgramApplicationActionProps) {
  const { t } = useTranslation();

  return (
      <View className="gap-3 border-t border-border pt-4">
        <Button
            fullWidth
            disabled={disabled}
            onPress={onPress}
        >
          {t(label)}
        </Button>
      </View>
  );
}
