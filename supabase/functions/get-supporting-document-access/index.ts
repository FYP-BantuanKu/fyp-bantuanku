import {
  HttpError,
  successResponse,
  errorResponse,
  handleError,
} from "../_shared/response.ts";

import {
  parseJsonBody,
  requiredUuid,
} from "../_shared/validators.ts";

import type {
  ExternalProvider,
} from "../_shared/submission-tracking.ts";

import {
  getSupportingDocumentAccess,
  type DocumentAccessInput,
} from "./document-access-service.ts";

import {
  consumeDocumentAccessQuota,
} from "./rate-limit-service.ts";

const DOCUMENT_ACCESS_SECRET_HEADER = "X-Document-Access-Secret";

const DOCUMENT_ACCESS_SECRET_ENV: Record<ExternalProvider, string> = {
  str: "STR_DOCUMENT_ACCESS_SECRET",
  jkm: "JKM_DOCUMENT_ACCESS_SECRET",
};

// Validate the application provider
function isSupportedProvider(
    provider: unknown,
): provider is ExternalProvider {
  return provider === "str" || provider === "jkm";
}

// Retrieve the configured provider secret
function getDocumentAccessSecret(
    provider: ExternalProvider,
): string {
  const envName = DOCUMENT_ACCESS_SECRET_ENV[provider];
  const secret = Deno.env.get(envName);

  if (!secret) {
    console.error(
        `[Document Access] Missing configuration for ${provider}`,
    );

    throw new HttpError(
        503,
        "Provider document access is not configured",
    );
  }

  return secret;
}

// Compare secrets using fixed-length SHA-256 digests
async function compareSecrets(
    receivedSecret: string,
    expectedSecret: string,
): Promise<boolean> {
  const encoder = new TextEncoder();

  const [receivedHash, expectedHash] = await Promise.all([
    crypto.subtle.digest(
        "SHA-256",
        encoder.encode(receivedSecret),
    ),
    crypto.subtle.digest(
        "SHA-256",
        encoder.encode(expectedSecret),
    ),
  ]);

  const received = new Uint8Array(receivedHash);
  const expected = new Uint8Array(expectedHash);

  let difference = 0;

  for (let i = 0; i < expected.length; i++) {
    difference |= received[i] ^ expected[i];
  }

  return difference === 0;
}

// Authenticate the requesting provider
async function authenticateProvider(
    req: Request,
    provider: ExternalProvider,
): Promise<void> {
  const receivedSecret = req.headers.get(
      DOCUMENT_ACCESS_SECRET_HEADER,
  );

  if (!receivedSecret) {
    throw new HttpError(
        401,
        "Missing document access authentication",
    );
  }

  const expectedSecret = getDocumentAccessSecret(provider);

  const authenticated = await compareSecrets(
      receivedSecret,
      expectedSecret,
  );

  if (!authenticated) {
    throw new HttpError(
        401,
        "Invalid document access authentication",
    );
  }
}

// Validate the document access request
function validateDocumentAccess(
    body: Record<string, unknown>,
    provider: ExternalProvider,
): DocumentAccessInput {
  return {
    provider,
    externalApplicationId: requiredUuid(
        body.externalApplicationId,
        "externalApplicationId",
    ),
    providerApplicationId: requiredUuid(
        body.providerApplicationId,
        "providerApplicationId",
    ),
    documentId: requiredUuid(
        body.documentId,
        "documentId",
    ),
  };
}

// Prevent caching of document access responses
function preventCaching(
    response: Response,
): Response {
  response.headers.set(
      "Cache-Control",
      "no-store",
  );

  return response;
}

// Handle provider document access requests
Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method !== "POST") {
    return preventCaching(
        errorResponse("Method not allowed", 405),
    );
  }

  try {
    const body = await parseJsonBody(req);
    const provider = body.provider;

    if (!isSupportedProvider(provider)) {
      throw new HttpError(
          400,
          "Unsupported application provider",
      );
    }

    await authenticateProvider(req, provider);

    const input = validateDocumentAccess(
        body,
        provider,
    );

    // Reserve provider quota before document access
    const quota = await consumeDocumentAccessQuota(provider);

    if (!quota.allowed) {
      const unavailable =
          quota.reason === "rate_limiter_unavailable";

      const response = errorResponse(
          unavailable
              ? "Document access is temporarily unavailable. Please try again later."
              : "Too many document access requests. Please try again later.",
          unavailable ? 503 : 429,
      );

      response.headers.set(
          "Retry-After",
          String(quota.retryAfterSeconds),
      );

      return preventCaching(response);
    }

    const result = await getSupportingDocumentAccess(input);

    return preventCaching(
        successResponse(
            "Supporting document access granted.",
            result,
        ),
    );
  } catch (error) {
    return preventCaching(handleError(error));
  }
});
