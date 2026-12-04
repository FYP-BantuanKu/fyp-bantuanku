import { supabase} from "../../../lib/supabase";
import { MAX_SUPPORTING_DOCUMENTS } from "../../../constants/applications/supportingDocuments";
import type { SupportingDocument, ApplicationSupportingDocument } from "../../../types/documents";

// Retrieve docs available for application selection
export const getAvailableSupportingDocuments = async (
    profileId: string
): Promise<SupportingDocument[]> => {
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
        created_at
      `)
      .eq("profile_id", profileId)
      .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }

  return data ?? [];
};

// Retrieve existing application document associations
export const getApplicationSupportingDocuments = async (
    applicationId: string
): Promise<ApplicationSupportingDocument[]> => {
  const { data, error } = await supabase
      .from("application_documents")
      .select(`
        id,
        application_id,
        document_id,
        requirement_type,
        created_at
      `)
      .eq("application_id", applicationId)
      .order("created_at", { ascending: true });

  if (error) {
    throw error;
  }

  return data ?? [];
};

// Save selected docs through the designated RPC - 20261204000418_save_application_supporting_documents_rpc.sql
export const saveApplicationSupportingDocuments = async (
    applicationId: string,
    documentsIds: string[]
): Promise<void> => {
  const uniqueDocumentsIds = [...new Set(documentsIds)];

  if (uniqueDocumentsIds.length > MAX_SUPPORTING_DOCUMENTS) {
    throw new Error(
        `A maximum of ${MAX_SUPPORTING_DOCUMENTS} supporting documents is allowed.`
    );
  }

  const { error } = await supabase.rpc(
      "save_application_supporting_documents",
      {
        p_application_id: applicationId,
        p_documents_ids: uniqueDocumentsIds,
      }
  );

  if (error) {
    throw error;
  }
};
