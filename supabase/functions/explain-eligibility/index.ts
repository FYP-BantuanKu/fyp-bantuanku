import { handleCors } from "../_shared/cors.ts";
import { errorResponse, handleError, successResponse } from "../_shared/response.ts";
import { requireUser } from "../_shared/auth.ts";
import { parseJsonBody } from "../_shared/validators.ts";
import { generateFallbackExplanation } from "../_shared/eligibilityFallback.ts";
import { validateExplanationRequest, generateEligibilityExplanation } from "./explanation-service.ts";
import { consumeExplanationQuota } from "./rate-limit-service.ts";

Deno.serve(async (req: Request): Promise<Response> => {
  const corsResponse = handleCors(req);

  if (corsResponse) {
    return corsResponse;
  }

  try {
    if (req.method !== "POST") {
      return errorResponse(
          "Method not allowed. Use POST",
          405
      );
    }

    const user = await requireUser(req);
    const body = await parseJsonBody(req);
    const request = validateExplanationRequest(body);

    // Reserve quota before contacting Gemini
    const quota = await consumeExplanationQuota(user.id);

    // Return fallback when quota is unavailable
    if (!quota.allowed) {
      const fallback = generateFallbackExplanation(
          request.status,
          request.language
      );

      return successResponse(
          "Basic eligibility explanation generated successfully.",
          {
            ...fallback,
            rateLimit: {
              reason: quota.reason,
              retryAfterSeconds: quota.retryAfterSeconds,
              retryAvailableAt: quota.retryAvailableAt,
            },
          }
      );
    }

    const result = await generateEligibilityExplanation(request);

    return successResponse(
        result.source === "ai"
            ? "Eligibility explanation generated successfully."
            : "Basic eligibility explanation generated successfully.",
        result
    );
  } catch (error) {
    return handleError(error);
  }
});
