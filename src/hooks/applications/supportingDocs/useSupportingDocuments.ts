import { useCallback, useRef, useState } from "react";
import { MAX_SUPPORTING_DOCUMENTS } from "../../../constants/applications/supportingDocuments.ts";
import type { SupportingDocument } from "../../../types/documents.ts";
import {
  getAvailableSupportingDocuments,
  getApplicationSupportingDocuments,
  saveApplicationSupportingDocuments
} from "../../../services/applications/doc/supportingDocumentService.ts";

export const useSupportingDocuments = () => {
  const [documents, setDocuments] = useState<SupportingDocument[]>([]);
  const [selectedDocumentIds, setSelectedDocumentIds] = useState<string[]>([]);
  const [savedDocumentIds, setSavedDocumentIds] = useState<string[]>([]);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const operationRef = useRef(false);
  const applicationIdRef = useRef<string | null>(null);

  const busy = loading || saving;

  const hasUnsavedChanges =
      selectedDocumentIds.length !== savedDocumentIds.length ||
      selectedDocumentIds.some(
          (documentId) => !savedDocumentIds.includes(documentId)
      );

  // Load available docs and saved selections
  const loadSupportingDocuments = useCallback(async (
      applicationId: string,
      profileId: string
  ): Promise<void> => {
    if (operationRef.current) {
      throw new Error("A document operation is already in progress.");
    }

    operationRef.current = true;
    applicationIdRef.current = null;

    setLoading(true);
    setLoaded(false);
    setError(null);
    setDocuments([]);
    setSelectedDocumentIds([]);
    setSavedDocumentIds([]);

    try {
      const [availableDocuments, associations] = await Promise.all([
          getAvailableSupportingDocuments(profileId),
          getApplicationSupportingDocuments(applicationId),
      ]);

      const documentIds = [
          ...new Set(
              associations.map((association) => association.document_id)
          ),
      ];

      setDocuments(availableDocuments);
      setSelectedDocumentIds(documentIds);
      setSavedDocumentIds(documentIds);

      applicationIdRef.current = applicationId;
      setLoaded(true);
    } catch (error) {
      setError("load_failed");
      throw error;
    } finally {
      setLoading(false);
      operationRef.current = false;
    }
  }, []);

  // Select or deselect a supporting doc
  const toggleDocument = useCallback((
      documentId: string
  ): void => {
    if (operationRef.current || !loaded) {
      return;
    }

    if (!documents.some((document) => document.id === documentId)) {
      return;
    }

    setError(null);

    setSelectedDocumentIds((prev) => {
      if (prev.includes(documentId)) {
        return prev.filter((id) => id !== documentId);
      }

      if (prev.length >= MAX_SUPPORTING_DOCUMENTS) {
        return prev;
      }

      return [...prev, documentId];
    });
  }, [documents, loaded]);

  // Restore the last saved selection
  const discardChanges = useCallback((): void => {
    if (operationRef.current || !loaded) {
      return;
    }

    setSelectedDocumentIds([...savedDocumentIds]);
    setError(null);
  }, [loaded, savedDocumentIds]);

  // Save selected supporting docs
  const saveSupportingDocuments = useCallback(async (
      applicationId: string
  ): Promise<void> => {
    if (operationRef.current) {
      throw new Error("A document operation is already in progress.");
    }

    if (!loaded || applicationIdRef.current !== applicationId) {
      throw new Error("Supporting documents have not been loaded.");
    }

    if (!hasUnsavedChanges) {
      return;
    }

    operationRef.current = true;

    setSaving(true);
    setError(null);

    try {
      const documentIds = [...selectedDocumentIds];

      await saveApplicationSupportingDocuments(applicationId, documentIds);

      setSavedDocumentIds(documentIds);
    } catch (error) {
      setError("save_failed");
      throw error;
    } finally {
      setSaving(false);
      operationRef.current = false;
    }
  }, [loaded, hasUnsavedChanges, selectedDocumentIds]);

  return {
    documents,
    selectedDocumentIds,
    savedDocumentIds,
    loading,
    saving,
    loaded,
    busy,
    error,
    hasUnsavedChanges,
    loadSupportingDocuments,
    toggleDocument,
    discardChanges,
    saveSupportingDocuments,
  };
};
