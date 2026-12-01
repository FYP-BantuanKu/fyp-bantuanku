import { handleCors } from "../_shared/cors.ts";
import { errorResponse, handleError, successResponse } from "../_shared/response.ts";
import { requireUser } from "../_shared/auth.ts";
import { parseJsonBody } from "../_shared/validators.ts";
import { validateExplanationRequest, generateEligibilityExplanation } from "./explanation-service.ts";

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

    await requireUser(req);

    const body = await parseJsonBody(req);
    const request = validateExplanationRequest(body);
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
