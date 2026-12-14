import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

import {
  FileText,
  Upload,
  X,
} from "lucide-react-native";

import { useTranslation } from "react-i18next";
import * as DocumentPicker from "expo-document-picker";
import * as Crypto from "expo-crypto";

import {
  DOCUMENT_TYPE_GROUPS,
  DOCUMENT_TYPE_LABELS,
  ALLOWED_DOCUMENT_MIME_TYPES,
  MAXIMUM_DOCUMENT_FILE_SIZE,
} from "../../../constants/profile/documents";

import {
  formatFileSize,
} from "../../../utils/profile/documentUtils";

import type {
  DocumentType,
  SelectedDocument,
} from "../../../types/documents";

import Modal from "../../ui/Modal";
import Button from "../../ui/Button";
import Select from "../../ui/Select";

type UploadDocumentModalProps = {
  visible: boolean;
  uploading: boolean;
  onClose: () => void;
  onUpload: (document: SelectedDocument) => Promise<void>;
};

export default function UploadDocumentModal({
    visible,
    uploading,
    onClose,
    onUpload
}: UploadDocumentModalProps) {
  const { t } = useTranslation();

  const [categoryIndex, setCategoryIndex] = useState<number | null>(null);
  const [documentType, setDocumentType] = useState<DocumentType | null>(null);
  const [selectedFile, setSelectedFile] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);

  const pickerPendingRef = useRef(false);
  const uploadPendingRef = useRef(false);

  useEffect(() => {
    if (!visible) {
      setCategoryIndex(null);
      setDocumentType(null);
      setSelectedFile(null);;
      setError(null);
    }
  }, [visible]);

  const selectedGroup =
      categoryIndex === null
          ? null
          : DOCUMENT_TYPE_GROUPS[categoryIndex];

  const categoryOptions = DOCUMENT_TYPE_GROUPS.map(
      (group, index) => ({
        value: String(index),
        label: t(group.titleKey),
      })
  );

  const documentTypeOptions =
      selectedGroup?.types.map(type => ({
        value: type,
        label: t(DOCUMENT_TYPE_LABELS[type]),
      })) ?? [];

  const busy = uploading || picking;

  const handleSelectCategory = (
      value: string
  ) => {
    const index = Number(value);
    const group = DOCUMENT_TYPE_GROUPS[index];

    if (!group || index === categoryIndex) {
      return;
    }

    setCategoryIndex(index);

    // Automatically select a type if the category
    // contains only one available option
    setDocumentType(
        group.types.length === 1
            ? group.types[0]
            : null
    );
    ;
    setError(null);
  };

  const handleSelectDocumentType = (
      value: string
  ) => {
    const type = value as DocumentType;

    if (!selectedGroup?.types.includes(type)) {
      return;
    }

    setDocumentType(type);;
    setError(null);
  };

  const handlePickFile = async () => {
    if (
        busy ||
        pickerPendingRef.current ||
        uploadPendingRef.current
    ) {
      return;
    }

    pickerPendingRef.current = true;

    try {
      setPicking(true);
      setError(null);;

      const result =
          await DocumentPicker.getDocumentAsync({
            type: [...ALLOWED_DOCUMENT_MIME_TYPES],
            multiple: false,
            copyToCacheDirectory: true,
          });

      if (result.canceled) {
        return;
      }

      const asset = result.assets[0];

      if (!asset) {
        return;
      }

      if (
          !asset.mimeType ||
          !ALLOWED_DOCUMENT_MIME_TYPES.includes(
              asset.mimeType as
                  typeof ALLOWED_DOCUMENT_MIME_TYPES[number]
          )
      ) {
        setError(
            t("auth.register.documents.error.invalidFileType")
        );

        return;
      }

      if (
          asset.size !== undefined &&
          (
              asset.size <= 0 ||
              asset.size > MAXIMUM_DOCUMENT_FILE_SIZE
          )
      ) {
        setError(
            t("auth.register.documents.error.fileTooLarge")
        );

        return;
      }

      setSelectedFile(asset);

    } catch (pickError) {
      if (__DEV__) {
        console.error(
            "[DOCUMENT] File selection failed:",
            pickError
        );
      }

      setError(
          t("auth.register.documents.error.selectionFailed")
      );

    } finally {
      pickerPendingRef.current = false;
      setPicking(false);
    }
  };

  const handleUpload = async () => {
    if (
        busy ||
        uploadPendingRef.current ||
        !documentType ||
        !selectedFile ||
        !selectedFile.mimeType
    ) {
      return;
    }

    uploadPendingRef.current = true;
    setError(null);;

    try {
      const document: SelectedDocument = {
        localId: Crypto.randomUUID(),
        documentType,
        name: selectedFile.name,
        uri: selectedFile.uri,
        mimeType: selectedFile.mimeType,
        size: selectedFile.size ?? null,
      };

      await onUpload(document);

    } catch (uploadError) {
      if (__DEV__) {
        console.error(
            "[DOCUMENT] Upload failed:",
            uploadError
        );
      }

      setError(
          t("profile.documents.errors.upload")
      );

    } finally {
      uploadPendingRef.current = false;
    }
  };

  const fileSize = selectedFile
      ? formatFileSize(selectedFile.size ?? null)
      : null;

  return (
      <Modal
          visible={visible}
          title={t("profile.documents.upload.title")}
          description={
            t("profile.documents.upload.description")
          }
          showCloseButton={!busy}
          onClose={() => {
            if (
                !busy &&
                !pickerPendingRef.current &&
                !uploadPendingRef.current
            ) {
              onClose();
            }
          }}
      >
        <ScrollView
            key={visible ? "upload-open" : "upload-closed"}
            style={{ maxHeight: 460 }}
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
        >
          <View className="gap-4">
            <Select
                label={t("profile.documents.upload.category")}
                value={
                  categoryIndex === null
                      ? undefined
                      : String(categoryIndex)
                }
                placeholder={
                  t("profile.documents.upload.selectCategory")
                }
                options={categoryOptions}
                onChange={handleSelectCategory}
                disabled={busy}
                presentation="inline"
                required
            />

            {selectedGroup && (
                <Select
                    key={`document-type-${categoryIndex}`}
                    label={t("profile.documents.upload.documentType")}
                    value={documentType ?? undefined}
                    placeholder={
                      t("profile.documents.upload.selectType")
                    }
                    options={documentTypeOptions}
                    onChange={handleSelectDocumentType}
                    disabled={busy}
                    presentation="inline"
                    required
                />
            )}

            <View>
              <Text className="mb-2 text-sm font-medium text-foreground">
                {t("profile.documents.upload.file")}
              </Text>

              {selectedFile ? (
                  <View className="flex-row items-center rounded-xl border border-border bg-muted px-3 py-3">
                    <FileText
                        size={22}
                        color="#0352CE"
                    />

                    <View className="ml-3 flex-1">
                      <Text
                          numberOfLines={2}
                          className="text-sm font-medium text-foreground"
                      >
                        {selectedFile.name}
                      </Text>

                      {fileSize && (
                          <Text className="mt-1 text-xs text-muted-foreground">
                            {fileSize}
                          </Text>
                      )}
                    </View>

                    <Pressable
                        onPress={() => {
                          setSelectedFile(null);
                          setError(null);
                        }}
                        disabled={busy}
                        accessibilityRole="button"
                        accessibilityLabel={t("common.remove")}
                        className="ml-2 h-10 w-10 items-center justify-center"
                    >
                      <X
                          size={20}
                          color="#626775"
                      />
                    </Pressable>
                  </View>
              ) : (
                  <Pressable
                      onPress={() =>
                          void handlePickFile()
                      }
                      disabled={busy}
                      accessibilityRole="button"
                      className="items-center justify-center rounded-xl border border-dashed border-border px-4 py-5"
                  >
                    <Upload
                        size={25}
                        color="#0352CE"
                    />

                    <Text className="mt-2 text-sm font-semibold text-primary">
                      {t("profile.documents.upload.chooseFile")}
                    </Text>

                    <Text className="mt-1 text-center text-xs leading-5 text-muted-foreground">
                      {t("auth.register.documents.fileRequirements")}
                    </Text>
                  </Pressable>
              )}
            </View>

            {error && (
                <View
                    accessibilityLiveRegion="polite"
                    className="rounded-lg bg-error-background p-3"
                >
                  <Text className="text-sm leading-5 text-accent-red">
                    {error}
                  </Text>
                </View>
            )}
          </View>
        </ScrollView>

        <View className="mt-5 flex-row gap-3">
          <Button
              variant="outline"
              disabled={busy}
              onPress={onClose}
              className="flex-1"
          >
            {t("common.cancel")}
          </Button>

          <Button
              loading={uploading}
              disabled={
                  busy ||
                  !documentType ||
                  !selectedFile
              }
              onPress={() =>
                  void handleUpload()
              }
              className="flex-1"
          >
            {t("profile.documents.upload.action")}
          </Button>
        </View>
      </Modal>
  );
}
