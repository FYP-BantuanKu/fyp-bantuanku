import { createAdminClient } from "../_shared/supabase.ts";
import { HttpError } from "../_shared/response.ts";
import type { ExternalProvider } from "../_shared/submission-tracking.ts";

const DOCUMENT_BUCKET = "user-documents";
const SIGNED_URL_EXPIRY_SECONDS = 300; // 5 minutes

const ALLOWED_DOCUMENT_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
]);

export interface DocumentAccessInput {
  provider: ExternalProvider;
  externalApplicationId: string;
  providerApplicationId: string;
  documentId: string;
}

export interface DocumentAccessResult {
  documentId: string;
  originalFilename: string;
  mimeType: string;
  signedUrl: string;
  expiresIn: number;
}

export async function getSupportingDocumentAccess(
    input: DocumentAccessInput,
): Promise<DocumentAccessResult> {
  const supabase = createAdminClient();

  // Verify the confirmed external submission
  const {
    data: submission,
    error: submissionError,
  } = await supabase
      .from("external_application_submissions")
      .select("application_id")
      .eq("provider", input.provider)
      .eq("external_application_id", input.externalApplicationId)
      .eq("provider_application_id", input.providerApplicationId)
      .eq("submission_state", "submitted")
      .maybeSingle();

  if (submissionError) {
    throw new Error("Unable to verify external submission");
  }

  if (!submission) {
    throw new HttpError(404, "Supporting document not found");
  }

  // Retrieve the application owner
  const {
    data: application,
    error: applicationError,
  } = await supabase
      .from("applications")
      .select("profile_id")
      .eq("id", submission.application_id)
      .maybeSingle();

  if (applicationError) {
    throw new Error("Unable to verify application");
  }

  if (!application) {
    throw new HttpError(404, "Supporting document not found");
  }

  // Verify that the document is attached to the application
  const {
    data: applicationDocuments,
    error: applicationDocumentsError,
  } = await supabase
      .from("application_documents")
      .select("document_id")
      .eq("application_id", submission.application_id)
      .eq("document_id", input.documentId)
      .limit(1);

  if (applicationDocumentsError) {
    throw new Error("Unable to verify supporting document");
  }

  if (!applicationDocuments?.length) {
    throw new HttpError(404, "Supporting document not found");
  }

  // Retrieve the document belonging to the applicant
  const {
    data: document,
    error: documentError,
  } = await supabase
      .from("documents")
      .select(`
        id,
        profile_id,
        document_type,
        original_filename,
        storage_path,
        mime_type
      `)
      .eq("id", input.documentId)
      .eq("profile_id", application.profile_id)
      .maybeSingle();

  if (documentError) {
    throw new Error("Unable to retrieve supporting document");
  }

  if (!document) {
    throw new HttpError(404, "Supporting document not found");
  }

  // Retrieve the authenticated storage owner
  const {
    data: profile,
    error: profileError,
  } = await supabase
      .from("profiles")
      .select("user_id")
      .eq("id", application.profile_id)
      .maybeSingle();

  if (profileError) {
    throw new Error("Unable to verify document ownership");
  }

  if (!profile) {
    throw new HttpError(404, "Supporting document not found");
  }

  // Validate the private storage path
  if (typeof document.storage_path !== "string") {
    throw new HttpError(404, "Supporting document not found");
  }

  const pathSegments = document.storage_path.split("/");

  if (
      pathSegments.length !== 3 ||
      pathSegments[0] !== profile.user_id ||
      pathSegments[1] !== document.document_type ||
      !pathSegments[2] ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|jpg|jpeg|png)$/i
          .test(pathSegments[2])
  ) {
    throw new HttpError(404, "Supporting document not found");
  }

  // Validate the registered document MIME type
  if (!ALLOWED_DOCUMENT_MIME_TYPES.has(document.mime_type)) {
    throw new HttpError(422, "Unsupported document type");
  }

  // Generate temporary access to the private storage object
  const {
    data: signedDocument,
    error: signedDocumentError,
  } = await supabase.storage
      .from(DOCUMENT_BUCKET)
      .createSignedUrl(
          document.storage_path,
          SIGNED_URL_EXPIRY_SECONDS,
      );

  if (signedDocumentError || !signedDocument?.signedUrl) {
    throw new Error("Unable to generate supporting document access");
  }

  return {
    documentId: document.id,
    originalFilename: document.original_filename,
    mimeType: document.mime_type,
    signedUrl: signedDocument.signedUrl,
    expiresIn: SIGNED_URL_EXPIRY_SECONDS,
  };
}
