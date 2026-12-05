import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Check, FileText } from "lucide-react-native";

import CollapsibleSection from "../../layout/CollapsibleSection";
import Button from "../../ui/Button";
import Alert from "../../ui/Alert";
import Badge from "../../ui/Badge";

import { DOCUMENT_TYPE_LABELS } from "../../../constants/profile/documents";
import { MAX_SUPPORTING_DOCUMENTS } from "../../../constants/applications/supportingDocuments";

import { formatFileSize } from "../../../utils/profile/documentUtils";
import { humanize } from "../../../utils/stringUtils";

import type { SupportingDocument } from "../../../types/documents";

export type SupportingDocumentsSectionProps = {
  documents: SupportingDocument[];
  selectedDocumentIds: string[];
  savedDocumentIds: string[];

  applicationLocked: boolean;

  loading: boolean;
  saving: boolean;
  loaded: boolean;
  error: string | null;

  canEdit: boolean;
  busy?: boolean;
  hasUnsavedChanges: boolean;

  onToggleDocument: (documentId: string) => void;
  onSave: () => void | Promise<void>;
  onDiscard: () => void;
  onRetry: () => void | Promise<void>;

  defaultExpanded?: boolean;
  expanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
};

export default function SupportingDocumentsSection({
    documents,
    selectedDocumentIds,
    savedDocumentIds,
    applicationLocked,
    loading,
    saving,
    loaded,
    error,
    canEdit,
    busy = false,
    hasUnsavedChanges,
    onToggleDocument,
    onSave,
    onDiscard,
    onRetry,
    defaultExpanded = false,
    expanded,
    onExpandedChange
}: SupportingDocumentsSectionProps) {
  const { t } = useTranslation();

  const translationKey = "applications.supportingDocumentsSection";

  const isBusy = busy || loading || saving;

  const selectedIds = new Set(
      applicationLocked
          ? savedDocumentIds
          : selectedDocumentIds
  );

  const selectedCount = selectedIds.size;

  const limitReached =
      selectedCount >= MAX_SUPPORTING_DOCUMENTS;

  const selectionDisabled =
      !canEdit || !loaded || isBusy || applicationLocked;

  const showUnsavedChanges =
      loaded && !applicationLocked && hasUnsavedChanges;

  // Only display attached docs in read-only mode
  const visibleDocuments = applicationLocked
      ? documents.filter(
          (document) => selectedIds.has(document.id)
      )
      : documents;

  const errorMessage =
      error === "load_failed"
          ? t(`${translationKey}.errors.loadFailed`)
          : error === "save_failed"
              ? t(`${translationKey}.errors.saveFailed`)
              : null;

  return (
      <CollapsibleSection
          title={t(`${translationKey}.title`)}
          defaultExpanded={defaultExpanded}
          expanded={expanded}
          onExpandedChange={onExpandedChange}
          hasError={!!error}
          summaryAlwaysVisible
          summary={
            <View className="gap-2">
              {loaded && (
                  <Text className="text-sm text-muted-foreground">
                    {t(`${translationKey}.selectedCount`, {
                      count: selectedCount,
                    })}
                  </Text>
              )}

              {loading && (
                  <Text className="text-sm text-muted-foreground">
                    {t(`${translationKey}.loading`)}
                  </Text>
              )}

              {showUnsavedChanges && (
                  <Badge variant="warning">
                    {t(`${translationKey}.unsavedChanges`)}
                  </Badge>
              )}
            </View>
          }
      >
        <View className="gap-3">
          {!applicationLocked && (
              <View className="gap-1">
                <Text className="text-sm leading-5 text-foreground">
                  {t(`${translationKey}.description`)}
                </Text>

                <Text className="text-xs leading-5 text-muted-foreground">
                  {t(`${translationKey}.optional`)}
                </Text>
              </View>
          )}

          {loading && (
              <View
                  className="items-center gap-2 py-4"
                  accessibilityState={{ busy: true }}
              >
                <ActivityIndicator color="#0352CE" />

                <Text className="text-sm text-muted-foreground">
                  {t(`${translationKey}.loading`)}
                </Text>
              </View>
          )}

          {!loading && errorMessage && (
              <Alert variant="error">
                {errorMessage}
              </Alert>
          )}

          {!loading && error === "load_failed" && (
              <Button
                  variant="outline"
                  size="sm"
                  fullWidth
                  disabled={isBusy}
                  onPress={() => void onRetry()}
              >
                {t(`${translationKey}.retry`)}
              </Button>
          )}

          {!loading && loaded && (
              <>
                {applicationLocked && (
                    <Alert variant="info">
                      {t(`${translationKey}.locked`)}
                    </Alert>
                )}

                {visibleDocuments.length === 0 && (
                    <View className="rounded-lg bg-muted px-4 py-4">
                      <Text className="text-center text-sm text-muted-foreground">
                        {!applicationLocked
                            ? t(`${translationKey}.empty`)
                            : t(`${translationKey}.noneSelected`)}
                      </Text>
                    </View>
                )}

                {visibleDocuments.map((document) => {
                  const selected = selectedIds.has(document.id);

                  const disabled =
                      selectionDisabled ||
                      (!selected && limitReached);

                  const fileSize = formatFileSize(
                      document.file_size_bytes
                  );

                  const documentTypeLabel = t(
                      DOCUMENT_TYPE_LABELS[document.document_type]
                      ?? "profile.documents.types.other",
                      {
                        defaultValue: humanize(
                            document.document_type
                        ),
                      }
                  );

                  const documentContent = (
                      <>
                        <View className="mr-3 h-10 w-10 items-center justify-center rounded-lg bg-muted">
                          <FileText
                              size={20}
                              color="#626775"
                          />
                        </View>

                        <View className="flex-1 gap-1">
                          <Text className="text-sm font-semibold text-foreground">
                            {documentTypeLabel}
                          </Text>

                          <Text className="text-sm text-muted-foreground">
                            {document.original_filename}
                          </Text>

                          {fileSize && (
                              <Text className="text-xs text-muted-foreground">
                                {fileSize}
                              </Text>
                          )}
                        </View>

                        {!applicationLocked && (
                            <View
                                className={
                                  selected
                                      ? "ml-3 h-6 w-6 items-center justify-center rounded-md border border-primary bg-primary"
                                      : "ml-3 h-6 w-6 items-center justify-center rounded-md border border-border bg-background"
                                }
                            >
                              {selected && (
                                  <Check
                                      size={16}
                                      color="#FFFFFF"
                                      strokeWidth={3}
                                  />
                              )}
                            </View>
                        )}
                      </>
                  );

                  if (applicationLocked) {
                    return (
                        <View
                            key={document.id}
                            className="flex-row items-center rounded-lg border border-border bg-background p-3"
                        >
                          {documentContent}
                        </View>
                    );
                  }

                  return (
                      <Pressable
                          key={document.id}
                          disabled={disabled}
                          onPress={() =>
                              onToggleDocument(document.id)
                          }
                          accessibilityRole="checkbox"
                          accessibilityLabel={`${documentTypeLabel}, ${document.original_filename}`}
                          accessibilityState={{
                            checked: selected,
                            disabled,
                          }}
                          className={
                            selected
                                ? "min-h-14 flex-row items-center rounded-lg border border-primary bg-primary/5 p-3"
                                : "min-h-14 flex-row items-center rounded-lg border border-border bg-background p-3"
                          }
                      >
                        {documentContent}
                      </Pressable>
                  );
                })}

                {!applicationLocked && limitReached && (
                    <Alert variant="warning">
                      {t(`${translationKey}.limitReached`, {
                        count: MAX_SUPPORTING_DOCUMENTS,
                      })}
                    </Alert>
                )}

                {!applicationLocked && documents.length > 0 && (
                    <View className="gap-2">
                      {!showUnsavedChanges && !error && (
                          <Text className="text-xs text-muted-foreground">
                            {t(`${translationKey}.saved`)}
                          </Text>
                      )}

                      <Button
                          size="sm"
                          fullWidth
                          loading={saving}
                          disabled={
                              selectionDisabled ||
                              !hasUnsavedChanges
                          }
                          onPress={() => void onSave()}
                      >
                        {t(`${translationKey}.save`)}
                      </Button>

                      {showUnsavedChanges && (
                          <Button
                              variant="outline"
                              size="sm"
                              fullWidth
                              disabled={selectionDisabled}
                              onPress={onDiscard}
                          >
                            {t(`${translationKey}.discard`)}
                          </Button>
                      )}
                    </View>
                )}
              </>
          )}
        </View>
      </CollapsibleSection>
  );
}
