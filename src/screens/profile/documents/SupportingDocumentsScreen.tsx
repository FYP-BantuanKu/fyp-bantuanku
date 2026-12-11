import {
  useCallback,
  useRef,
  useState,
} from "react";

import {
  Linking,
  Pressable,
  Text,
  View,
} from "react-native";

import {
  Eye,
  FolderOpen,
  LockKeyhole,
  Plus,
  ShieldCheck,
  Trash2,
} from "lucide-react-native";

import { useFocusEffect } from "@react-navigation/native";
import { useTranslation } from "react-i18next";

import type {
  NativeStackScreenProps,
} from "@react-navigation/native-stack";

import type {
  ProfileStackParamList,
} from "../../../types/tabNavigator";

import type {
  ManagedSupportingDocument,
  SelectedDocument,
} from "../../../types/documents";

import {
  DOCUMENT_TYPE_LABELS,
} from "../../../constants/profile/documents";

import {
  getMySupportingDocuments,
  uploadSupportingDocument,
  getSupportingDocumentPreview,
  deleteSupportingDocument,
} from "../../../services/profile/documentService";

import Screen from "../../../components/layout/Screen";
import ScreenHeader from "../../../components/layout/ScreenHeader";

import Button from "../../../components/ui/Button";
import Modal from "../../../components/ui/Modal";

import LoadingState from "../../../components/feedback/LoadingState";
import ErrorState from "../../../components/feedback/ErrorState";
import EmptyState from "../../../components/feedback/EmptyState";

import DocumentCard from "../../../components/profile/documents/DocumentCard";
import UploadDocumentModal from "../../../components/profile/documents/UploadDocumentModal";

type SupportingDocumentsScreenProps =
    NativeStackScreenProps<
        ProfileStackParamList,
        "SupportingDocuments"
    >;

type DocumentNotice = {
  variant: "success" | "info" | "error";
  message: string;
};

export default function SupportingDocumentsScreen({
    navigation
}: SupportingDocumentsScreenProps) {
  const { t } = useTranslation();

  const [documents, setDocuments] = useState<ManagedSupportingDocument[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);

  const [uploadVisible, setUploadVisible] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<ManagedSupportingDocument | null>(null);
  const [confirmDeletion, setConfirmDeletion] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const [notice, setNotice] = useState<DocumentNotice | null>(null);

  const requestIdRef = useRef(0);
  const hasLoadedRef = useRef(false);
  const operationPendingRef = useRef(false);

  const operationBusy = uploading || previewing || deleting;

  // Retrieve uploaded documents
  const loadDocuments = useCallback(async (
      refresh = false
  ) => {
    const requestId = ++requestIdRef.current;

    setLoadError(false);

    if (refresh) {
      setRefreshing(true);
      setLoading(false);
    } else if (!hasLoadedRef.current) {
      setLoading(true);
    }

    try {
      const result =
          await getMySupportingDocuments();

      if (requestId !== requestIdRef.current) {
        return;
      }

      setDocuments(result);

      hasLoadedRef.current = true;
      setHasLoaded(true);

    } catch (error) {
      if (requestId !== requestIdRef.current) {
        return;
      }

      if (__DEV__) {
        console.error(
            "[DOCUMENT] Failed to retrieve documents:",
            error
        );
      }

      setLoadError(true);

    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  // Reload documents whenever the screen gains focus
  useFocusEffect(
      useCallback(() => {
        void loadDocuments();

        return () => {
          requestIdRef.current += 1;
        };
      }, [loadDocuments])
  );

  const handleRefresh = () => {
    if (operationPendingRef.current) {
      return;
    }

    setNotice(null);

    void loadDocuments(true);
  };

  const handleOpenUpload = () => {
    if (operationPendingRef.current) {
      return;
    }

    setNotice(null);
    setUploadVisible(true);
  };

  // Upload a new supporting document
  const handleUpload = async (
      document: SelectedDocument
  ): Promise<void> => {
    if (operationPendingRef.current) {
      throw new Error(
          "Another document operation is in progress."
      );
    }

    operationPendingRef.current = true;

    try {
      setUploading(true);
      setNotice(null);

      await uploadSupportingDocument(document);

      setUploadVisible(false);

      setNotice({
        variant: "success",
        message: t("profile.documents.messages.uploaded"),
      });

      await loadDocuments();

    } finally {
      setUploading(false);
      operationPendingRef.current = false;
    }
  };

  const handleOpenActions = (
      document: ManagedSupportingDocument
  ) => {
    if (operationPendingRef.current) {
      return;
    }

    setSelectedDocument(document);
    setConfirmDeletion(false);
    setActionError(null);
  };

  const handleCloseActions = () => {
    if (operationPendingRef.current) {
      return;
    }

    setSelectedDocument(null);
    setConfirmDeletion(false);
    setActionError(null);
  };

  // Open a temporary private document URL
  const handlePreview = async () => {
    if (
        !selectedDocument ||
        operationPendingRef.current
    ) {
      return;
    }

    operationPendingRef.current = true;

    try {
      setPreviewing(true);
      setActionError(null);

      const result =
          await getSupportingDocumentPreview(
              selectedDocument.id
          );

      // Only permit HTTPS document preview URLs
      const previewUrl = new URL(result.signedUrl);

      if (
          previewUrl.protocol !== "https:" ||
          previewUrl.username ||
          previewUrl.password
      ) {
        throw new Error(
            "Invalid document preview URL."
        );
      }

      await Linking.openURL(
          previewUrl.toString()
      );

      setSelectedDocument(null);
      setConfirmDeletion(false);

    } catch (error) {
      if (__DEV__) {
        console.error(
            "[DOCUMENT] Preview failed."
        );
      }

      setActionError(
          t("profile.documents.errors.preview")
      );

    } finally {
      setPreviewing(false);
      operationPendingRef.current = false;
    }
  };

  // Securely delete an unattached document
  const handleDelete = async () => {
    if (
        !selectedDocument ||
        selectedDocument.isAttached ||
        operationPendingRef.current
    ) {
      return;
    }

    operationPendingRef.current = true;

    const documentId = selectedDocument.id;

    try {
      setDeleting(true);
      setActionError(null);
      setNotice(null);

      const result =
          await deleteSupportingDocument(documentId);

      // The metadata has been removed by the backend
      setDocuments(previous =>
          previous.filter(
              document => document.id !== documentId
          )
      );

      setSelectedDocument(null);
      setConfirmDeletion(false);

      setNotice({
        variant:
            result.cleanupPending
                ? "info"
                : "success",

        message:
            result.cleanupPending
                ? t(
                    "profile.documents.messages.cleanupPending"
                )
                : t(
                    "profile.documents.messages.deleted"
                ),
      });

      await loadDocuments();

    } catch (error) {
      if (__DEV__) {
        console.error(
            "[DOCUMENT] Deletion failed:",
            error
        );
      }

      setActionError(
          t("profile.documents.errors.delete")
      );

      // Refresh attachment state after a rejected
      // or uncertain deletion request
      await loadDocuments();

    } finally {
      setDeleting(false);
      operationPendingRef.current = false;
    }
  };

  const selectedDocumentTypeLabel = selectedDocument
      ? t(
          DOCUMENT_TYPE_LABELS[
              selectedDocument.document_type
              ] ?? "profile.documents.types.other"
      )
      : "";

  if (loading && !hasLoaded) {
    return (
        <Screen
            scroll={false}
            header={
              <ScreenHeader
                  title={t("profile.documents.title")}
                  onBack={() => navigation.goBack()}
              />
            }
        >
          <LoadingState />
        </Screen>
    );
  }

  if (loadError && !hasLoaded) {
    return (
        <Screen
            header={
              <ScreenHeader
                  title={t("profile.documents.title")}
                  onBack={() => navigation.goBack()}
              />
            }
        >
          <ErrorState
              title={t("profile.documents.errors.loadTitle")}
              description={
                t("profile.documents.errors.loadDescription")
              }
              onRetry={() => void loadDocuments()}
          />
        </Screen>
    );
  }

  return (
      <Screen
          refreshing={refreshing}
          onRefresh={handleRefresh}
          header={
            <ScreenHeader
                title={t("profile.documents.title")}
                // description={t("profile.documents.description")}
                onBack={() => {
                  if (!operationPendingRef.current) {
                    navigation.goBack();
                  }
                }}
            />
          }
      >
        <Pressable
            onPress={handleOpenUpload}
            disabled={operationBusy}
            accessibilityRole="button"
            accessibilityState={{
              disabled: operationBusy,
            }}
            className="min-h-12 flex-row items-center justify-center rounded-xl bg-primary px-4 py-3"
        >
          <Plus
              size={20}
              color="#FFFFFF"
          />

          <Text className="ml-2 text-base font-semibold text-white">
            {t("profile.documents.upload.title")}
          </Text>
        </Pressable>

        {notice && (
            <View
                accessibilityLiveRegion="polite"
                className={`
                  mt-4 rounded-xl border border-border p-3
                  ${
                    notice.variant === "success"
                        ? "bg-success-background"
                        : notice.variant === "error"
                            ? "bg-error-background"
                            : "bg-info-background"
                }
                `}
            >
              <Text className="text-sm leading-5 text-foreground">
                {notice.message}
              </Text>
            </View>
        )}

        {loadError && (
            <View
                accessibilityLiveRegion="polite"
                className="mt-4 rounded-xl border border-border bg-warning-background p-3"
            >
              <Text className="text-sm leading-5 text-warning-foreground">
                {t("profile.documents.errors.refresh")}
              </Text>

              <Button
                  variant="outline"
                  size="sm"
                  disabled={operationBusy}
                  onPress={handleRefresh}
                  className="mt-3 self-start"
              >
                {t("common.retry")}
              </Button>
            </View>
        )}

        <View className="mt-6 flex-row items-center justify-between">
          <Text className="text-base font-semibold text-foreground">
            {t("profile.documents.myDocuments")}
          </Text>

          <Text className="text-sm text-muted-foreground">
            {t("profile.documents.count", {
              count: documents.length,
            })}
          </Text>
        </View>

        {documents.length === 0 ? (
            <EmptyState
                icon={FolderOpen}
                title={t("profile.documents.empty.title")}
                description={
                  t("profile.documents.empty.description")
                }
            />
        ) : (
            <View className="mt-3 gap-2">
              {documents.map(document => (
                  <DocumentCard
                      key={document.id}
                      document={document}
                      disabled={operationBusy}
                      onPress={() =>
                          handleOpenActions(document)
                      }
                  />
              ))}
            </View>
        )}

        <View className="mt-5 flex-row items-start rounded-lg bg-muted p-3">
          <ShieldCheck
              size={18}
              color="#626775"
          />

          <Text className="ml-2 flex-1 text-xs leading-5 text-muted-foreground">
            {t("profile.documents.privacy")}
          </Text>
        </View>

        <UploadDocumentModal
            visible={uploadVisible}
            uploading={uploading}
            onClose={() =>
                setUploadVisible(false)
            }
            onUpload={handleUpload}
        />

        {/* Document actions and deletion confirmation */}
        <Modal
            visible={selectedDocument !== null}
            title={
              confirmDeletion
                  ? t("profile.documents.delete.title")
                  : selectedDocumentTypeLabel
            }
            description={
              selectedDocument?.original_filename
            }
            showCloseButton={!operationBusy}
            onClose={handleCloseActions}
        >
          {confirmDeletion ? (
              <View>
                <View className="rounded-lg bg-warning-background p-3">
                  <Text className="text-sm leading-5 text-foreground">
                    {t("profile.documents.delete.description")}
                  </Text>
                </View>

                {actionError && (
                    <Text
                        accessibilityLiveRegion="polite"
                        className="mt-3 text-sm text-accent-red"
                    >
                      {actionError}
                    </Text>
                )}

                <View className="mt-5 flex-row gap-3">
                  <Button
                      variant="outline"
                      disabled={operationBusy}
                      onPress={() => {
                        setConfirmDeletion(false);
                        setActionError(null);
                      }}
                      className="flex-1"
                  >
                    {t("common.cancel")}
                  </Button>

                  <Button
                      variant="destructive"
                      loading={deleting}
                      disabled={operationBusy}
                      onPress={() =>
                          void handleDelete()
                      }
                      className="flex-1"
                  >
                    {t("profile.documents.actions.delete")}
                  </Button>
                </View>
              </View>
          ) : (
              <View className="gap-3">
                <Pressable
                    onPress={() =>
                        void handlePreview()
                    }
                    disabled={operationBusy}
                    accessibilityRole="button"
                    className="min-h-12 flex-row items-center rounded-xl border border-border px-3 py-3"
                >
                  <Eye
                      size={20}
                      color="#0352CE"
                  />

                  <Text className="ml-3 flex-1 text-sm font-medium text-foreground">
                    {previewing
                        ? t("profile.documents.actions.opening")
                        : t("profile.documents.actions.preview")}
                  </Text>
                </Pressable>

                {selectedDocument?.isAttached ? (
                    <View className="flex-row items-start rounded-lg bg-muted p-3">
                      <LockKeyhole
                          size={17}
                          color="#626775"
                      />

                      <Text className="ml-2 flex-1 text-xs leading-5 text-muted-foreground">
                        {t("profile.documents.delete.attached")}
                      </Text>
                    </View>
                ) : (
                    <Pressable
                        onPress={() => {
                          setConfirmDeletion(true);
                          setActionError(null);
                        }}
                        disabled={operationBusy}
                        accessibilityRole="button"
                        className="min-h-12 flex-row items-center rounded-xl border border-border px-3 py-3"
                    >
                      <Trash2
                          size={20}
                          color="#F5222D"
                      />

                      <Text className="ml-3 text-sm font-medium text-accent-red">
                        {t("profile.documents.actions.delete")}
                      </Text>
                    </Pressable>
                )}

                {actionError && (
                    <Text
                        accessibilityLiveRegion="polite"
                        className="text-sm leading-5 text-accent-red"
                    >
                      {actionError}
                    </Text>
                )}
              </View>
          )}
        </Modal>
      </Screen>
  );
}
