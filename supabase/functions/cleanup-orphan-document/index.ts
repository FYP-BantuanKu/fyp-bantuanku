import { handleCors } from "../_shared/cors.ts";
import {
  errorResponse,
  handleError,
  HttpError,
  successResponse,
} from "../_shared/response.ts";
import { requireUser } from "../_shared/auth.ts";
import { createAdminClient } from "../_shared/supabase.ts";
import { parseJsonBody } from "../_shared/validators.ts";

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

    const user = await requireUser(req);
    const body = await parseJsonBody(req);

    const storagePath = body.storagePath;

    // Validate the storage path
    if (
        typeof storagePath !== "string" ||
        storagePath.length > 255 ||
        !DOCUMENT_PATH_PATTERN.test(storagePath)
    ) {
      throw new HttpError(400, "Invalid document storage path");
    }

    // Verify storage ownership
    if (storagePath.split("/")[0] !== user.id) {
      throw new HttpError(403, "Document access denied");
    }

    const supabase = createAdminClient();

    // Check whether cleanup was previously reserved
    const {
      data: reservation,
      error: reservationError,
    } = await supabase
        .from("document_cleanup_reservations")
        .select("user_id, completed_at")
        .eq("storage_path", storagePath)
        .maybeSingle();

    if (reservationError) {
      throw new Error("Unable to verify cleanup reservation");
    }

    if (reservation && reservation.user_id !== user.id) {
      throw new HttpError(403, "Document access denied");
    }

    // Check whether the storage object exists
    if (!reservation) {
      const {
        data: exists,
        error: existsError,
      } = await supabase.storage
          .from(DOCUMENT_BUCKET)
          .exists(storagePath);

      if (existsError) {
        throw new Error("Unable to verify storage object");
      }

      if (!exists) {
        return successResponse(
            "No storage object requires cleanup.",
            {
              cleanedUp: false,
              alreadyAbsent: true,
            },
        );
      }
    }

    // Reserve cleanup and prevent concurrent registration
    const {
      data: reserved,
      error: reserveError,
    } = await supabase.rpc(
        "reserve_orphan_document_cleanup",
        {
          p_user_id: user.id,
          p_storage_path: storagePath,
        },
    );

    if (reserveError) {
      throw new Error("Unable to reserve document cleanup");
    }

    if (reserved !== true) {
      throw new HttpError(
          409,
          "Registered documents cannot be removed",
      );
    }

    // Remove the unregistered storage object
    const { error: removeError } = await supabase.storage
        .from(DOCUMENT_BUCKET)
        .remove([storagePath]);

    if (removeError) {
      throw new Error("Unable to remove orphan document");
    }

    // Record successful cleanup
    const { error: completeError } = await supabase
        .from("document_cleanup_reservations")
        .update({
          completed_at: new Date().toISOString(),
        })
        .eq("storage_path", storagePath)
        .eq("user_id", user.id);

    if (completeError) {
      throw new Error("Unable to complete cleanup reservation");
    }

    return successResponse(
        "Orphan document cleaned up successfully.",
        {
          cleanedUp: true,
          alreadyAbsent: false,
        },
    );
  } catch (error) {
    return handleError(error);
  }
});
