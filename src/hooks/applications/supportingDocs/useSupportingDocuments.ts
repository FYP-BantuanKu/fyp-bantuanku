import { useCallback, useRef, useState } from "react";

import {
  MAX_SUPPORTING_DOCUMENTS,
} from "../../../constants/applications/supportingDocuments";

import type {
  SupportingDocument,
} from "../../../types/documents";

import {
  getAvailableSupportingDocuments,
  getApplicationSupportingDocuments,
  saveApplicationSupportingDocuments,
} from "../../../services/applications/doc/supportingDocumentService";

import {
  useApplicationAutosave,
} from "../useApplicationAutosave";

import {
  areSupportingDocumentSelectionsEqual,
} from "../../../utils/applications/applicationAutosaveUtils";

type SupportingDocumentsOptions = {
  autosaveEnabled: boolean;
};

export const useSupportingDocuments = ({
    autosaveEnabled
}: SupportingDocumentsOptions) => {
  const [documents, setDocuments] = useState<SupportingDocument[]>([]);
  const [selectedDocumentIds, setSelectedDocumentIds] = useState<string[]>([]);
  const [savedDocumentIds, setSavedDocumentIds] = useState<string[]>([]);

  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const operationRef = useRef(false);
  const applicationIdRef = useRef<string | null>(null);
  const selectedDocumentIdsRef = useRef<string[]>([]);

  // Persist the captured document selection
  const persistDocumentSelection = useCallback(
      async (documentIds: string[]): Promise<void> => {
        const applicationId = applicationIdRef.current;

        if (!applicationId) {
          throw new Error(
              "Supporting documents have not been loaded."
          );
        }

        await saveApplicationSupportingDocuments(
            applicationId,
            documentIds
        );

        setSavedDocumentIds(documentIds);
      },
      []
  );

  const {
    status: autosaveStatus,
    hasUnsavedChanges,
    isSaving: saving,

    initialize: initializeAutosave,
    update: updateAutosave,
    flush: flushAutosave,
    retry: retryAutosave,
    waitForPendingSave,
  } = useApplicationAutosave<string[]>({
    enabled:
        autosaveEnabled &&
        loaded &&
        !loading,

    onSave: persistDocumentSelection,
    isEqual: areSupportingDocumentSelectionsEqual,
  });

  const busy = loading;

  const error =
      loadError ??
      (
          autosaveStatus === "error"
              ? "save_failed"
              : null
      );

  // Load available documents and persisted selections
  const loadSupportingDocuments = useCallback(async (
      applicationId: string,
      profileId: string
  ): Promise<void> => {
    if (operationRef.current) {
      throw new Error(
          "A document operation is already in progress."
      );
    }

    operationRef.current = true;

    setLoading(true);
    setLoaded(false);
    setLoadError(null);

    try {
      await waitForPendingSave();

      const [availableDocuments, associations] =
          await Promise.all([
            getAvailableSupportingDocuments(profileId),
            getApplicationSupportingDocuments(applicationId),
          ]);

      const documentIds = [
        ...new Set(
            associations.map(
                (association) => association.document_id
            )
        ),
      ];

      initializeAutosave(documentIds);

      applicationIdRef.current = applicationId;
      selectedDocumentIdsRef.current = documentIds;

      setDocuments(availableDocuments);
      setSelectedDocumentIds(documentIds);
      setSavedDocumentIds(documentIds);

      setLoaded(true);
    } catch (error) {
      setLoadError("load_failed");
      throw error;
    } finally {
      setLoading(false);
      operationRef.current = false;
    }
  }, [initializeAutosave, waitForPendingSave]);

  // Select or deselect a supporting document
  const toggleDocument = useCallback((
      documentId: string
  ): boolean => {
    if (operationRef.current || !loaded) {
      return false;
    }

    if (
        !documents.some(
            (document) => document.id === documentId
        )
    ) {
      return false;
    }

    const previous = selectedDocumentIdsRef.current;

    let next: string[];

    if (previous.includes(documentId)) {
      next = previous.filter(
          (id) => id !== documentId
      );
    } else {
      if (previous.length >= MAX_SUPPORTING_DOCUMENTS) {
        return false;
      }

      next = [...previous, documentId];
    }

    selectedDocumentIdsRef.current = next;

    setSelectedDocumentIds(next);
    updateAutosave(next);

    return true;
  }, [
    documents,
    loaded,
    updateAutosave,
  ]);

  // Flush pending changes before explicit operations
  const saveSupportingDocuments = useCallback(async (
      applicationId: string
  ): Promise<void> => {
    if (operationRef.current) {
      throw new Error(
          "A document operation is already in progress."
      );
    }

    if (
        !loaded ||
        applicationIdRef.current !== applicationId
    ) {
      throw new Error(
          "Supporting documents have not been loaded."
      );
    }

    const saved = await flushAutosave();

    if (!saved) {
      throw new Error(
          "Unable to save supporting documents."
      );
    }
  }, [
    loaded,
    flushAutosave,
  ]);

  return {
    documents,
    selectedDocumentIds,
    savedDocumentIds,
    loading,
    saving,
    loaded,
    busy,
    error,
    autosaveStatus,
    hasUnsavedChanges,
    loadSupportingDocuments,
    toggleDocument,
    saveSupportingDocuments,
    flushAutosave,
    retryAutosave,
    waitForPendingSave,
  };
};
