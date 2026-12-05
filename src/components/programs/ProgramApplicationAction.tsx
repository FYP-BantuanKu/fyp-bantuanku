import { Text, View } from "react-native";
import { Info } from "lucide-react-native";
import { useTranslation } from "react-i18next";

import Button from "../ui/Button";

export type ProgramApplicationActionProps = {
  onPress: () => void;
  disabled?: boolean;
};

export default function ProgramApplicationAction({
    onPress,
    disabled = false
}: ProgramApplicationActionProps) {
  const { t } = useTranslation();

  return (
      <View className="gap-3 border-t border-border pt-4">
        {/* Simulated application notice */}
        {/*<View className="flex-row items-start gap-2">*/}
        {/*  <Info*/}
        {/*      size={16}*/}
        {/*      color="#626775"*/}
        {/*      strokeWidth={1.8}*/}
        {/*  />*/}

        {/*  <Text className="flex-1 text-xs leading-5 text-muted-foreground">*/}
        {/*    {t("programs.details.simulationNotice")}*/}
        {/*  </Text>*/}
        {/*</View>*/}

        {/* Application action */}
        <Button
            fullWidth
            disabled={disabled}
            onPress={onPress}
        >
          {t("programs.details.prepareApplication")}
        </Button>
      </View>
  );
}
