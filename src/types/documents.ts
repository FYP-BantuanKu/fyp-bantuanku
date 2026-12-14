import type { DOCUMENT_TYPES } from "../constants/profile/documents.ts";

export type DocumentType = typeof DOCUMENT_TYPES[number];

export type SelectedDocument = {
  localId: string;
  documentType: DocumentType;
  name: string;
  uri: string;
  mimeType: string;
  size: number | null;
};

export type RegistrationDocumentSection = {
  type: DocumentType;
  titleKey: string;
  descriptionKey: string;
  multiple: boolean;
  maxFiles?: number;
};

export type SupportingDocument = {
  id: string;
  document_type: DocumentType;
  original_filename: string;
  mime_type: string;
  file_size_bytes: number | null;
  issued_at: string | null;
  expires_at: string | null;
  created_at: string;
};

export type ApplicationSupportingDocument = {
  id: string;
  application_id: string;
  document_id: string;
  requirement_type: string;
  created_at: string;
};

export type ManagedSupportingDocument = SupportingDocument & {
  isAttached: boolean;
};

export type DocumentDeletionResult = {
  documentId: string;
  deleted: boolean;
  cleanupPending: boolean;
  alreadyDeleted: boolean;
};

export type DocumentPreviewResult = {
  signedUrl: string;
  mimeType: string;
  filename: string;
};
