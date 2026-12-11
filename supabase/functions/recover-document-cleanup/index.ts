import {
  errorResponse,
  handleError,
  HttpError,
  successResponse,
} from "../_shared/response.ts";

import {
  createAdminClient,
} from "../_shared/supabase.ts";

const DOCUMENT_BUCKET = "user-documents";

const CLEANUP_BATCH_SIZE = 25;
const MINIMUM_RESERVATION_AGE_MS = 5 * 60 * 1000;
const INITIAL_RETRY_DELAY_MS = 15 * 60 * 1000;
const MAXIMUM_RETRY_DELAY_MS = 24 * 60 * 60 * 1000;

const DOCUMENT_PATH_PATTERN =
    /^[0-9a-f-]{36}\/[a-z_]+\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|jpg|jpeg|png)$/i;

// Compare fixed-length secret digests
async function compareSecrets(
    received: string,
    expected: string,
): Promise<boolean> {
  const encoder = new TextEncoder();

  const [receivedHash, expectedHash] =
      await Promise.all([
        crypto.subtle.digest(
            "SHA-256",
            encoder.encode(received),
        ),
        crypto.subtle.digest(
            "SHA-256",
            encoder.encode(expected),
        ),
      ]);

  const receivedBytes = new Uint8Array(receivedHash);
  const expectedBytes = new Uint8Array(expectedHash);

  let difference = 0;

  for (let i = 0; i < expectedBytes.length; i++) {
    difference |= receivedBytes[i] ^ expectedBytes[i];
  }

  return difference === 0;
}

// Authenticate the scheduled cleanup request
async function authenticateCleanup(
    req: Request,
): Promise<void> {
  const expectedSecret =
      Deno.env.get("DOCUMENT_CLEANUP_SECRET");

  if (!expectedSecret) {
    throw new HttpError(
        503,
        "Document cleanup is not configured",
    );
  }

  const receivedSecret =
      req.headers.get("X-Cleanup-Secret");

  if (
      !receivedSecret ||
      !(await compareSecrets(
          receivedSecret,
          expectedSecret,
      ))
  ) {
    throw new HttpError(
        401,
        "Unauthorized cleanup request",
    );
  }
}

// Increase the retry delay after repeated failures
function getNextRetryTimestamp(
    attemptCount: number,
): string {
  const exponent = Math.min(
      Math.max(attemptCount - 1, 0),
      7,
  );

  const delay = Math.min(
      INITIAL_RETRY_DELAY_MS * (2 ** exponent),
      MAXIMUM_RETRY_DELAY_MS,
  );

  return new Date(
      Date.now() + delay,
  ).toISOString();
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method !== "POST") {
    return errorResponse(
        "Method not allowed. Use POST",
        405,
    );
  }

  try {
    // Authenticate before accessing cleanup records
    await authenticateCleanup(req);

    const supabase = createAdminClient();

    const cutoff = new Date(
        Date.now() - MINIMUM_RESERVATION_AGE_MS,
    ).toISOString();

    // Retrieve unfinished cleanup reservations
    const {
      data: reservations,
      error: reservationError,
    } = await supabase
        .from("document_cleanup_reservations")
        .select(`
          storage_path,
          user_id,
          document_id,
          attempt_count
        `)
        .is("completed_at", null)
        .lte("created_at", cutoff)
        .lte(
            "next_attempt_at",
            new Date().toISOString(),
        )
        .order("next_attempt_at", { ascending: true })
        .order("created_at", { ascending: true })
        .order("storage_path", { ascending: true })
        .limit(CLEANUP_BATCH_SIZE);

    if (reservationError) {
      throw new Error(
          "Unable to retrieve pending cleanup reservations",
      );
    }

    let completed = 0;
    let failed = 0;
    let skipped = 0;

    for (const reservation of reservations ?? []) {
      try {
        const storagePath = reservation.storage_path;
        const attemptCount = reservation.attempt_count + 1;

        // Reserve the cleanup attempt before processing
        const {
          data: claimedReservation,
          error: claimError,
        } = await supabase
            .from("document_cleanup_reservations")
            .update({
              attempt_count: attemptCount,
              last_attempt_at: new Date().toISOString(),
              next_attempt_at:
                  getNextRetryTimestamp(attemptCount),
            })
            .eq("storage_path", storagePath)
            .eq("user_id", reservation.user_id)
            .eq("attempt_count", reservation.attempt_count)
            .is("completed_at", null)
            .lte(
                "next_attempt_at",
                new Date().toISOString(),
            )
            .select("storage_path")
            .maybeSingle();

        if (claimError) {
          throw new Error(
              "Unable to reserve cleanup attempt",
          );
        }

        // Skip reservations already completed or claimed
        if (!claimedReservation) {
          skipped++;
          continue;
        }

        // Verify the reserved storage path
        if (
            typeof storagePath !== "string" ||
            storagePath.length > 255 ||
            !DOCUMENT_PATH_PATTERN.test(storagePath) ||
            storagePath.split("/")[0] !== reservation.user_id
        ) {
          throw new Error(
              "Invalid reserved storage path",
          );
        }

        // Never remove a currently registered document
        const {
          data: document,
          error: documentError,
        } = await supabase
            .from("documents")
            .select("id")
            .eq("storage_path", storagePath)
            .maybeSingle();

        if (documentError) {
          throw new Error(
              "Unable to verify document registration",
          );
        }

        if (document) {
          throw new Error(
              "Registered document cannot be removed",
          );
        }

        // Check whether the storage object still exists
        const {
          data: exists,
          error: existsError,
        } = await supabase.storage
            .from(DOCUMENT_BUCKET)
            .exists(storagePath);

        if (existsError) {
          throw new Error(
              "Unable to verify storage object",
          );
        }

        // Remove the object only if it still exists
        if (exists) {
          const { error: removeError } =
              await supabase.storage
                  .from(DOCUMENT_BUCKET)
                  .remove([storagePath]);

          if (removeError) {
            throw new Error(
                "Unable to remove reserved storage object",
            );
          }
        }

        // Record successful cleanup
        const {
          data: completedReservation,
          error: completeError,
        } = await supabase
            .from("document_cleanup_reservations")
            .update({
              completed_at: new Date().toISOString(),
            })
            .eq("storage_path", storagePath)
            .eq("user_id", reservation.user_id)
            .eq("attempt_count", attemptCount)
            .is("completed_at", null)
            .select("completed_at")
            .maybeSingle();

        if (completeError) {
          throw new Error(
              "Unable to complete cleanup reservation",
          );
        }

        // Another cleanup request may have completed it
        if (!completedReservation) {
          skipped++;
          continue;
        }

        completed++;

      } catch (error) {
        failed++;

        console.error(
            "[DOCUMENT CLEANUP] Recovery failed:",
            {
              documentId: reservation.document_id,
              reason:
                  error instanceof Error
                      ? error.message
                      : "Unknown error",
            },
        );
      }
    }

    const result = {
      processed: reservations?.length ?? 0,
      completed,
      failed,
      skipped,
    };

    console.info(
        "[DOCUMENT CLEANUP] Recovery completed",
        result,
    );

    return successResponse(
        "Document cleanup recovery completed",
        result,
    );

  } catch (error) {
    return handleError(error);
  }
});
