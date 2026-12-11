import type {
  SelectedDocument,
  ManagedSupportingDocument,
  DocumentDeletionResult,
  DocumentPreviewResult,
} from "../../types/documents.ts";

import { supabase } from "../../lib/supabase.ts";

import {
  DOCUMENT_BUCKET,
  DOCUMENT_TYPES,
  ALLOWED_DOCUMENT_MIME_TYPES,
  ALLOWED_DOCUMENT_EXTENSIONS,
  MAXIMUM_DOCUMENT_FILE_SIZE,
  DOCUMENT_PREVIEW_EXPIRY_SECONDS,
} from "../../constants/profile/documents.ts";

import { getCurrentProfileId } from "./profileService";

import * as Crypto from "expo-crypto";

const validateSelectedDocument = (
    document: SelectedDocument
) => {
  if (!DOCUMENT_TYPES.includes(document.documentType)) {
    throw new Error(
        "Unsupported document type."
    );
  }

  if (
      !document.name.trim() ||
      !document.uri.trim()
  ) {
    throw new Error(
        "A valid document name and file are required."
    );
  }

  if (
      !ALLOWED_DOCUMENT_MIME_TYPES.includes(
          document.mimeType as
              typeof ALLOWED_DOCUMENT_MIME_TYPES[number]
      )
  ) {
    throw new Error(
        "Unsupported document MIME type."
    );
  }

  if (
      document.size !== null &&
      (
          !Number.isFinite(document.size) ||
          document.size <= 0 ||
          document.size > MAXIMUM_DOCUMENT_FILE_SIZE
      )
  ) {
    throw new Error(
        "Invalid document file size."
    );
  }
};

const getFileExtension = (
    filename: string
) => {
  const extension =
      filename
          .split(".")
          .pop()
          ?.toLowerCase();

  if (!extension || extension === filename.toLowerCase()) {
    return null;
  }

  return extension;
};

const createStoragePath = (
    userId: string,
    document: SelectedDocument
) => {
  const extension = getFileExtension(document.name);

  if (!extension) {
    throw new Error(
        `Unable to determine file extension for ${document.name}.`
    );
  }

  if (
      !ALLOWED_DOCUMENT_EXTENSIONS.includes(
          extension as
              typeof ALLOWED_DOCUMENT_EXTENSIONS[number]
      )
  ) {
    throw new Error(
        `Unsupported file extension for ${document.name}.`
    );
  }

  const fileId = Crypto.randomUUID();

  return `${userId}/${document.documentType}/${fileId}.${extension}`;
};

const getFileBody = async (
    uri: string
) => {
  const response = await fetch(uri);

  if (!response.ok) {
    throw new Error(
        "Unable to read the selected document."
    );
  }

  return await response.arrayBuffer();
};

const uploadDocumentForProfile = async (
    profileId: string,
    document: SelectedDocument
) => {
  validateSelectedDocument(document);

  const {
    data: { user },
    error: userError
  } = await supabase.auth.getUser();

  if (userError) {
    if (__DEV__) {
      console.error(
          "[DOCUMENT] Failed to get authenticated user:", userError
      );
    }

    throw userError;
  }

  if (!user) {
    throw new Error(
        "An authenticated user is required to upload documents."
    );
  }

  const storagePath = createStoragePath(
      user.id,
      document
  );

  const fileBody = await getFileBody(
      document.uri
  );

  if (
      fileBody.byteLength <= 0 ||
      fileBody.byteLength > MAXIMUM_DOCUMENT_FILE_SIZE
  ) {
    throw new Error(
        "Invalid document file size."
    );
  }

  const {
    error: uploadError
  } = await supabase.storage
      .from(DOCUMENT_BUCKET)
      .upload(
          storagePath,
          fileBody, {
            contentType: document.mimeType,
            upsert: false
          }
      );

  if (uploadError) {
    if (__DEV__) {
      console.error(
          "[DOCUMENT] Storage upload failed:", uploadError
      );
    }

    throw uploadError;
  }

  const {
    data: documentRecord,
    error: documentError
  } = await supabase
      .from("documents")
      .insert({
        profile_id: profileId,
        document_type: document.documentType,
        original_filename: document.name,
        storage_path: storagePath,
        mime_type: document.mimeType,
        file_size_bytes: fileBody.byteLength,
      })
      .select()
      .single();

  if (documentError) {
    if (__DEV__) {
      console.error(
          "[DOCUMENT] Document record creation failed:", documentError
      );
    }

    // Request secure cleanup of the unregistered document
    try {
      const { error: cleanUpError } = await supabase.functions.invoke(
          "cleanup-orphan-document",
          {
            body: {
              storagePath,
            },
          },
      );

      if (cleanUpError && __DEV__) {
        console.error(
            "[DOCUMENT] Failed to clean up uploaded document:",
            cleanUpError,
        );
      }
    } catch (cleanUpError) {
      if (__DEV__) {
        console.error(
            "[DOCUMENT] Document cleanup request failed:",
            cleanUpError,
        );
      }
    }

    throw documentError;
  }

  return documentRecord;
};

export const uploadRegistrationDocument = async (
    profileId: string,
    document: SelectedDocument
) => {
  return await uploadDocumentForProfile(
      profileId,
      document
  );
};

export const uploadSupportingDocument = async (
    document: SelectedDocument
) => {
  const profileId = await getCurrentProfileId();

  return await uploadDocumentForProfile(
      profileId,
      document
  );
};

export const uploadRegistrationDocuments = async (
    profileId: string,
    documents: SelectedDocument[]
) => {
  const uploadedDocuments = [];
  const failedDocuments: SelectedDocument[] = [];

  for (const document of documents) {
    try {
      const uploadedDocument = await uploadRegistrationDocument(profileId, document);

      uploadedDocuments.push(uploadedDocument);
    } catch (error) {
      if (__DEV__) {
        console.error(
            `[DOCUMENT] Failed to upload ${document.name}`, error
        );
      }

      failedDocuments.push(document);
    }
  }

  return { uploadedDocuments, failedDocuments };
};

export const getMySupportingDocuments = async (
): Promise<ManagedSupportingDocument[]> => {
  const profileId = await getCurrentProfileId();

  const { data, error } = await supabase
      .from("documents")
      .select(`
        id,
        document_type,
        original_filename,
        mime_type,
        file_size_bytes,
        issued_at,
        expires_at,
        created_at,
        application_documents (
          id
        )
      `)
      .eq("profile_id", profileId)
      .order("created_at", {
        ascending: false,
      });

  if (error) {
    if (__DEV__) {
      console.error(
          "[DOCUMENT] Failed to retrieve supporting documents:",
          error
      );
    }

    throw error;
  }

  return (data ?? []).map(document => {
    const {
      application_documents,
      ...documentRecord
    } = document;

    return {
      ...documentRecord,

      document_type:
          documentRecord.document_type as
              ManagedSupportingDocument["document_type"],

      isAttached:
          (application_documents?.length ?? 0) > 0,
    };
  });
};

export const getSupportingDocumentPreview = async (
    documentId: string
): Promise<DocumentPreviewResult> => {
  const profileId = await getCurrentProfileId();

  const {
    data: document,
    error: documentError,
  } = await supabase
      .from("documents")
      .select(`
        storage_path,
        original_filename,
        mime_type
      `)
      .eq("id", documentId)
      .eq("profile_id", profileId)
      .single();

  if (documentError) {
    throw documentError;
  }

  if (!document) {
    throw new Error(
        "Supporting document not found."
    );
  }

  const {
    data: signedUrlData,
    error: signedUrlError,
  } = await supabase.storage
      .from(DOCUMENT_BUCKET)
      .createSignedUrl(
          document.storage_path,
          DOCUMENT_PREVIEW_EXPIRY_SECONDS
      );

  if (signedUrlError) {
    throw signedUrlError;
  }

  if (!signedUrlData?.signedUrl) {
    throw new Error(
        "Unable to generate document preview URL."
    );
  }

  return {
    signedUrl: signedUrlData.signedUrl,
    mimeType: document.mime_type,
    filename: document.original_filename,
  };
};

export const deleteSupportingDocument = async (
    documentId: string
): Promise<DocumentDeletionResult> => {
  if (!documentId.trim()) {
    throw new Error(
        "A valid document ID is required."
    );
  }

  const { data, error } =
      await supabase.functions.invoke(
          "delete-supporting-document",
          {
            body: {
              documentId,
            },
          }
      );

  if (error) {
    if (__DEV__) {
      console.error(
          "[DOCUMENT] Supporting document deletion failed:",
          error
      );
    }

    throw error;
  }

  const result = data?.data;

  if (
      data?.success !== true ||
      !result ||
      result.documentId !== documentId ||
      result.deleted !== true ||
      typeof result.cleanupPending !== "boolean" ||
      typeof result.alreadyDeleted !== "boolean"
  ) {
    throw new Error(
        "Invalid document deletion response."
    );
  }

  return {
    documentId: result.documentId,
    deleted: result.deleted,
    cleanupPending: result.cleanupPending,
    alreadyDeleted: result.alreadyDeleted,
  };
};
