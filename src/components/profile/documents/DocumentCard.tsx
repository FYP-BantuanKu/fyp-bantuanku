import { Pressable, Text, View } from "react-native";
import {
  FileText,
  LockKeyhole,
  MoreVertical,
} from "lucide-react-native";

import { useTranslation } from "react-i18next";

import {
  DOCUMENT_TYPE_LABELS,
} from "../../../constants/profile/documents";

import {
  formatFileSize,
} from "../../../utils/profile/documentUtils";

import type {
  ManagedSupportingDocument,
} from "../../../types/documents";

import Card from "../../ui/Card";

type DocumentCardProps = {
  document: ManagedSupportingDocument;
  onPress: () => void;
  disabled?: boolean;
};

export default function DocumentCard({
    document,
    onPress,
    disabled = false
}: DocumentCardProps) {
  const { t } = useTranslation();

  const documentTypeLabel = t(
      DOCUMENT_TYPE_LABELS[document.document_type] ??
      "profile.documents.types.other"
  );

  const fileSize = formatFileSize(
      document.file_size_bytes
  );

  return (
      <Card padding="none">
        <Pressable
            onPress={onPress}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel={
              `${documentTypeLabel}, ${document.original_filename}`
            }
            accessibilityState={{ disabled }}
            className="flex-row items-center px-3 py-3"
        >
          <View className="h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <FileText
                size={21}
                color="#0352CE"
            />
          </View>

          <View className="ml-3 flex-1">
            <Text className="text-sm font-semibold text-foreground">
              {documentTypeLabel}
            </Text>

            <Text
                numberOfLines={1}
                className="mt-0.5 text-xs text-muted-foreground"
            >
              {document.original_filename}
            </Text>

            {fileSize && (
                <Text className="mt-0.5 text-xs text-muted-foreground">
                  {fileSize}
                </Text>
            )}

            {document.isAttached && (
                <View className="mt-1.5 flex-row items-center">
                  <LockKeyhole
                      size={12}
                      color="#626775"
                  />

                  <Text className="ml-1 text-xs text-muted-foreground">
                    {t("profile.documents.attached")}
                  </Text>
                </View>
            )}
          </View>

          <View className="ml-2 h-9 w-9 items-center justify-center">
            <MoreVertical
                size={20}
                color="#626775"
            />
          </View>
        </Pressable>
      </Card>
  );
}
