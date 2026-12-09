import { useCallback, useState } from "react";
import type { RefObject } from "react";
import { Alert } from "react-native";
import { useTranslation } from "react-i18next";

import type { ApplicationSummary } from "../../../types/applications";
import { useSupportingDocuments } from "./useSupportingDocuments";

import type {
  SubmissionStateRefreshResult
} from "../useApplicationSubmission";
import type {
  ApplicationRestrictionRefreshResult
} from "../useApplicationSubmission";

import {
  isApplicationSubmitted,
  isExistingSubmission,
} from "../../../utils/applications/applicationUtils";

type ApplicationSupportingDocumentsOptions = {
  application: ApplicationSummary | null;

  canEdit: boolean;
  busy: boolean;

  operationRef: RefObject<boolean>;

  setShowSupportingDocuments: (
      expanded: boolean
  ) => void;

  onSelectionChange?: () => void;

  refreshSubmissionState: (
      applicationId: string
  ) => Promise<SubmissionStateRefreshResult>;

  refreshApplicationRestriction: (
      application: ApplicationSummary
  ) => Promise<ApplicationRestrictionRefreshResult>;

  submissionStateVerified: boolean;
  applicationLocked: boolean;
};

export const useApplicationSupportingDocuments = ({
  application,
  canEdit,
  busy,
  submissionStateVerified,
  applicationLocked,
  operationRef,
  refreshSubmissionState,
  refreshApplicationRestriction,
  setShowSupportingDocuments,
  onSelectionChange
}: ApplicationSupportingDocumentsOptions) => {
  const { t } = useTranslation();

  const [verifyingSubmissionState, setVerifyingSubmissionState] = useState(false);

  const supportingDocuments = useSupportingDocuments({
    autosaveEnabled:
        !!application &&
        submissionStateVerified &&
        !applicationLocked,
  });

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
    // discardChanges,
    saveSupportingDocuments,

    autosaveStatus: documentsAutosaveStatus,
    flushAutosave: flushDocumentsAutosave,
    retryAutosave: retryDocumentsAutosave,
    waitForPendingSave: waitForDocumentsAutosave,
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

  // Ensure supporting documents are persisted before submission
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

    if (toggleDocument(documentId)) {
      onSelectionChange?.();
    }
  };

  // Retry loading supporting docs
  const handleRetrySupportingDocuments = async (): Promise<void> => {
    if (
        !application ||
        busy ||
        documentsBusy ||
        documentsSaving ||
        documentsHaveUnsavedChanges ||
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

  // Refresh without silently discarding unsaved document selections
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

    if (application && documentsHaveUnsavedChanges) {
      operationRef.current = true;
      setVerifyingSubmissionState(true);

      try {
        if (applicationLocked) {
          const result = await refreshSubmissionState(application.id);

          if (!result.verified) {
            Alert.alert(
                t("applications.supportingDocumentsSection.title"),
                t("applications.autosave.saveFailed")
            );

            return;
          }

          let externallyLocked =
              isExistingSubmission(result.state) ||
              isApplicationSubmitted(application.status, result.state);

          if (!externallyLocked) {
            const restriction =
                await refreshApplicationRestriction(application);

            if (!restriction.verified) {
              Alert.alert(
                  t("applications.restriction.verificationFailedTitle"),
                  t("applications.restriction.verificationFailedDescription")
              );

              return;
            }

            externallyLocked = restriction.blocked;

            // Preserve unsaved changes and allow autosave to resume
            if (!externallyLocked) {
              return;
            }
          }

          const discardConfirmed = await new Promise<boolean>((resolve) => {
            Alert.alert(
                t("applications.autosave.conflictTitle"),
                t("applications.autosave.conflictDescription"),
                [
                  {
                    text: t("common.cancel"),
                    style: "cancel",
                    onPress: () => resolve(false),
                  },
                  {
                    text: t("applications.autosave.discardAndRefresh"),
                    style: "destructive",
                    onPress: () => resolve(true),
                  },
                ],
                { cancelable: false }
            );
          });

          if (!discardConfirmed) {
            return;
          }
        } else {
          const saved = await flushDocumentsAutosave();

          if (!saved) {
            await refreshSubmissionState(application.id);

            setShowSupportingDocuments(true);

            Alert.alert(
                t("applications.supportingDocumentsSection.title"),
                t("applications.autosave.saveFailed")
            );

            return;
          }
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
    handleRetrySupportingDocuments,
    handleRefresh,

    documentsAutosaveStatus,
    flushDocumentsAutosave,
    retryDocumentsAutosave,
    waitForDocumentsAutosave,
  };
}
