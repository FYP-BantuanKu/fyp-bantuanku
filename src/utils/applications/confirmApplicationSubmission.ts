import { Alert } from "react-native";

interface ConfirmApplicationSubmissionOptions {
  title: string;
  description: string;
  cancelLabel: string;
  confirmLabel: string;
}

export function confirmApplicationSubmission({
    title,
    description,
    cancelLabel,
    confirmLabel
}: ConfirmApplicationSubmissionOptions): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    Alert.alert(
        title,
        description,
        [
          {
            text: cancelLabel,
            style: "cancel",
            onPress: () => resolve(false),
          },
          {
            text: confirmLabel,
            onPress: () => resolve(true),
          },
        ],
        {
          cancelable: false,
        }
    );
  });
}
