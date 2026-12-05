import { useCallback, useState } from "react";
import type { RefObject } from "react";
import { Alert } from "react-native";
import { useTranslation } from "react-i18next";

import type { ApplicationSummary } from "../../../types/applications";
import { useSupportingDocuments } from "./useSupportingDocuments";

import type { SubmissionStateRefreshResult } from "../useApplicationSubmission";
import { isExistingSubmission } from "../../../utils/applications/applicationUtils";

type ApplicationSupportingDocumentsOptions = {
  application: ApplicationSummary | null;

  canEdit: boolean;
  busy: boolean;
  alreadySubmitted: boolean;
  requiresRecovery: boolean;

  operationRef: RefObject<boolean>;

  refreshSubmissionState: (
      applicationId: string
  ) => Promise<SubmissionStateRefreshResult>;

  setShowSupportingDocuments: (
      expanded: boolean
  ) => void;

  onSelectionChange?: () => void;
};

export const useApplicationSupportingDocuments = ({
  application,
  canEdit,
  busy,
  alreadySubmitted,
  requiresRecovery,
  operationRef,
  refreshSubmissionState,
  setShowSupportingDocuments,
  onSelectionChange
}: ApplicationSupportingDocumentsOptions) => {
  const { t } = useTranslation();

  const [verifyingSubmissionState, setVerifyingSubmissionState] = useState(false);

  const supportingDocuments = useSupportingDocuments();

  const {
    documents,
      selectedDocumentIds,
      savedDocumentIds,

      loading: documentsLoading,
      saving: documentsSaving,
      loaded: documentsLoaded,
      busy: documentOperationBusy,
      error: documentsError,

      hasUnsavedChanges: documentsHaveUnsavedChanges,

    loadSupportingDocuments,
    toggleDocument,
    discardChanges,
    saveSupportingDocuments
  } = supportingDocuments;

  const documentsBusy = documentOperationBusy || verifyingSubmissionState;

  // Load supporting docs for an application
  const loadApplicationSupportingDocuments = useCallback(async (
      applicationId: string,
      profileId: string
  ): Promise<void> => {
    try {
      await loadSupportingDocuments(applicationId, profileId);
    } catch {
      setShowSupportingDocuments(true);
    }
  }, [loadSupportingDocuments, setShowSupportingDocuments]);

  // Save supporting docs during draft saving or submission
  const saveApplicationSupportingDocuments = useCallback(async (
      applicationId: string
  ): Promise<void> => {
    try {
      await saveSupportingDocuments(applicationId);
    } catch {
      setShowSupportingDocuments(true);

      throw new Error("applications.supportingDocumentsSection.errors.saveFailed");
    }
  }, [saveSupportingDocuments, setShowSupportingDocuments]);

  // Select or deselect a supporting doc
  const handleToggleDocument = (
      documentId: string
  ): void => {
    if (
        !canEdit ||
        !documentsLoaded ||
        documentsBusy ||
        operationRef.current
    ) {
      return;
    }

    toggleDocument(documentId);
    onSelectionChange?.();
  };

  // Restore the last saved doc selection
  const handleDiscardSupportingDocuments = (): void => {
    if (
        !canEdit ||
        !documentsLoaded ||
        documentsBusy ||
        operationRef.current
    ) {
      return;
    }

    discardChanges();
    onSelectionChange?.();
  };

  // Save supporting doc selection
  const handleSaveSupportingDocuments = async (): Promise<void> => {
    if (
        !application ||
        !canEdit ||
        !documentsLoaded ||
        documentsBusy ||
        operationRef.current
    ) {
      return;
    }

    operationRef.current = true;
    setVerifyingSubmissionState(true);

    try {
      await saveApplicationSupportingDocuments(application.id);
    } catch {
      const result = await refreshSubmissionState(application.id);

      if (
          result.verified &&
          isExistingSubmission(result.state)
      ) {
        onSelectionChange?.();

        await loadApplicationSupportingDocuments(
            application.id,
            application.profileId
        );
      }
    } finally {
      setVerifyingSubmissionState(false);
      operationRef.current = false;
    }
  };

  // Retry loading supporting docs
  const handleRetrySupportingDocuments = async (): Promise<void> => {
    if (
        !application ||
        busy ||
        documentsBusy ||
        operationRef.current
    ) {
      return;
    }

    operationRef.current = true;

    try {
      onSelectionChange?.();

      await loadApplicationSupportingDocuments(
          application.id,
          application.profileId
      );
    } finally {
      operationRef.current = false;
    }
  };

  // Refresh without discarding unsaved doc selections
  const handleRefresh = async (
      loadApplication: () => Promise<void>
  ): Promise<void> => {
    if (
        busy ||
        documentsBusy ||
        operationRef.current
    ) {
      return;
    }

    if (
        application &&
        documentsHaveUnsavedChanges &&
        !alreadySubmitted &&
        !requiresRecovery
    ) {
      operationRef.current = true;
      setVerifyingSubmissionState(true);

      try {
        const result =
            await refreshSubmissionState(application.id);

        if (
            result.verified &&
            isExistingSubmission(result.state)
        ) {
          onSelectionChange?.();

          await loadApplicationSupportingDocuments(
              application.id,
              application.profileId
          );
        } else {
          setShowSupportingDocuments(true);

          Alert.alert(
              t("applications.supportingDocumentsSection.title"),
              t("applications.supportingDocumentsSection.unsavedChanges")
          );

          return;
        }
      } finally {
        setVerifyingSubmissionState(false);
        operationRef.current = false;
      }
    }

    await loadApplication();
  };

  return {
    documents,
    selectedDocumentIds,
    savedDocumentIds,

    documentsLoading,
    documentsSaving,
    documentsLoaded,
    documentsBusy,
    documentsError,
    documentsHaveUnsavedChanges,

    loadApplicationSupportingDocuments,
    saveApplicationSupportingDocuments,

    handleToggleDocument,
    handleDiscardSupportingDocuments,
    handleSaveSupportingDocuments,
    handleRetrySupportingDocuments,
    handleRefresh
  };
}
