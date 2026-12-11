import { handleCors } from "../_shared/cors.ts";

import {
  errorResponse,
  handleError,
  HttpError,
  successResponse,
} from "../_shared/response.ts";

import { requireUser } from "../_shared/auth.ts";
import { createAdminClient } from "../_shared/supabase.ts";

import {
  parseJsonBody,
  requiredUuid,
} from "../_shared/validators.ts";

const DOCUMENT_BUCKET = "user-documents";

const DOCUMENT_PATH_PATTERN =
    /^[0-9a-f-]{36}\/[a-z_]+\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|jpg|jpeg|png)$/i;

Deno.serve(async (req: Request): Promise<Response> => {
  const corsResponse = handleCors(req);

  if (corsResponse) {
    return corsResponse;
  }

  try {
    if (req.method !== "POST") {
      return errorResponse(
          "Method not allowed. Use POST",
          405,
      );
    }

    // Authenticate the applicant
    const user = await requireUser(req);

    const body = await parseJsonBody(req);

    const documentId = requiredUuid(
        body.documentId,
        "document ID",
    );

    const supabase = createAdminClient();

    // Verify ownership, protect attached documents,
    // remove metadata and reserve storage cleanup
    const {
      data: storagePath,
      error: reservationError,
    } = await supabase.rpc(
        "reserve_registered_document_deletion",
        {
          p_user_id: user.id,
          p_document_id: documentId,
        },
    );

    if (reservationError) {
      switch (reservationError.code) {
        case "P0002":
          throw new HttpError(
              404,
              "Document not found or access denied",
          );

        case "42501":
          throw new HttpError(
              403,
              "Document access denied",
          );

        case "23503":
          throw new HttpError(
              409,
              "Document is attached to an application",
          );

        case "40001":
          throw new HttpError(
              409,
              "Document changed during deletion. Please retry.",
          );

        case "22023":
          throw new HttpError(
              400,
              "Invalid document deletion request",
          );

        default:
          console.error(
              "[DOCUMENT] Failed to reserve deletion:",
              {
                code: reservationError.code,
                message: reservationError.message,
              },
          );

          throw new HttpError(
              500,
              "Unable to reserve document deletion",
          );
      }
    }

    // Validate the storage path returned by the database
    if (
        typeof storagePath !== "string" ||
        storagePath.length > 255 ||
        !DOCUMENT_PATH_PATTERN.test(storagePath) ||
        storagePath.split("/")[0] !== user.id
    ) {
      throw new Error(
          "Invalid reserved document storage path",
      );
    }

    // Retrieve the existing cleanup reservation
    const {
      data: reservation,
      error: trackingError,
    } = await supabase
        .from("document_cleanup_reservations")
        .select("completed_at")
        .eq("storage_path", storagePath)
        .eq("user_id", user.id)
        .eq("document_id", documentId)
        .maybeSingle();

    if (trackingError || !reservation) {
      throw new Error(
          "Unable to verify document cleanup reservation",
      );
    }

    // Return success if a previous request completed deletion
    if (reservation.completed_at) {
      return successResponse(
          "Document has already been deleted.",
          {
            documentId,
            deleted: true,
            cleanupPending: false,
            alreadyDeleted: true,
          },
      );
    }

    // Remove the reserved storage object
    const { error: removeError } = await supabase.storage
        .from(DOCUMENT_BUCKET)
        .remove([storagePath]);

    if (removeError) {
      console.error(
          "[DOCUMENT] Storage cleanup failed:",
          {
            documentId,
            message: removeError.message,
          },
      );

      // Metadata has already been removed.
      // Retain the reservation for another cleanup attempt.
      return successResponse(
          "Document removed. Storage cleanup is pending.",
          {
            documentId,
            deleted: true,
            cleanupPending: true,
            alreadyDeleted: false,
          },
          202,
      );
    }

    // Record successful storage cleanup
    const {
      data: completedReservation,
      error: completeError,
    } = await supabase
        .from("document_cleanup_reservations")
        .update({
          completed_at: new Date().toISOString(),
        })
        .eq("storage_path", storagePath)
        .eq("user_id", user.id)
        .eq("document_id", documentId)
        .select("completed_at")
        .maybeSingle();

    if (completeError || !completedReservation) {
      console.error(
          "[DOCUMENT] Failed to complete cleanup reservation:",
          {
            documentId,
            message: completeError?.message,
          },
      );

      return successResponse(
          "Document removed. Cleanup confirmation is pending.",
          {
            documentId,
            deleted: true,
            cleanupPending: true,
            alreadyDeleted: false,
          },
          202,
      );
    }

    return successResponse(
        "Document deleted successfully.",
        {
          documentId,
          deleted: true,
          cleanupPending: false,
          alreadyDeleted: false,
        },
    );

  } catch (error) {
    return handleError(error);
  }
});
