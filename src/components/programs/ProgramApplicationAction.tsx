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
      <Button
          fullWidth
          disabled={disabled}
          onPress={onPress}
      >
        {t(label)}
      </Button>
  );
}
