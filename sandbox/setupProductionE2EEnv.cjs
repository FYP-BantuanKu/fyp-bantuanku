const path = require("node:path");
const fs = require("node:fs");
const dotenv = require("dotenv");

const envPath = path.resolve(
    __dirname,
    "../.env.e2e.local"
);

if (!fs.existsSync(envPath)) {
    throw new Error(
        `Production E2E environment file not found: ${envPath}`
    );
}

const result = dotenv.config({
    path: envPath,
    quiet: true,
    override: true,
});

if (result.error) {
    throw result.error;
}

const fileEnv = result.parsed ?? {};

if (fileEnv.ALLOW_PRODUCTION_E2E !== "true") {
    throw new Error(
        "Production E2E testing is disabled. " +
        "Set ALLOW_PRODUCTION_E2E=true to explicitly enable it."
    );
}

const requiredVariables = [
    "EXPO_PUBLIC_SUPABASE_URL",
    "EXPO_PUBLIC_SUPABASE_KEY",
    "EXPO_PUBLIC_JKM_API_BASE_URL",
    "E2E_EXPECTED_SUPABASE_ORIGIN",
    "E2E_EXPECTED_JKM_ORIGIN",
    "E2E_BWE_APPLICANT_EMAIL",
    "E2E_BWE_APPLICANT_PASSWORD",
    "E2E_BWE_APPLICANT_USER_ID",
    "E2E_BWE_SPECIAL_APPLICANT_EMAIL",
    "E2E_BWE_SPECIAL_APPLICANT_PASSWORD",
    "E2E_BWE_SPECIAL_APPLICANT_USER_ID",
];

const missingVariables = requiredVariables.filter(
    (name) => !fileEnv[name]?.trim()
);

if (missingVariables.length > 0) {
    throw new Error(
        `Missing production E2E variables: ${missingVariables.join(", ")}`
    );
}

function validateProductionUrl(name, expectedOrigin) {
    let parsedUrl;

    try {
        parsedUrl = new URL(fileEnv[name].trim());
    } catch {
        throw new Error(`${name} is not a valid URL.`);
    }

    if (parsedUrl.protocol !== "https:") {
        throw new Error(`${name} must use HTTPS.`);
    }

    if (
        parsedUrl.username ||
        parsedUrl.password ||
        parsedUrl.search ||
        parsedUrl.hash
    ) {
        throw new Error(
            `${name} must not contain credentials, query parameters or fragments.`
        );
    }

    if (parsedUrl.origin !== expectedOrigin.trim()) {
        throw new Error(
            `${name} does not match the expected origin.`
        );
    }

    return parsedUrl;
}

const supabaseUrl = validateProductionUrl(
    "EXPO_PUBLIC_SUPABASE_URL",
    fileEnv.E2E_EXPECTED_SUPABASE_ORIGIN
);

validateProductionUrl(
    "EXPO_PUBLIC_JKM_API_BASE_URL",
    fileEnv.E2E_EXPECTED_JKM_ORIGIN
);

const allowedSupabaseOrigin = "https://ojmrskkmhofezyheidqy.supabase.co";

if (supabaseUrl.origin !== allowedSupabaseOrigin) {
    throw new Error(
        "E2E testing is only allowed in the Supabase testing project."
    );
}

const supabaseKey =
    fileEnv.EXPO_PUBLIC_SUPABASE_KEY.trim();

if (!supabaseKey.startsWith("sb_publishable_")) {
    throw new Error(
        "E2E testing requires a Supabase publishable key."
    );
}

if (
    fileEnv.E2E_BWE_APPLICANT_USER_ID.trim() ===
    fileEnv.E2E_BWE_SPECIAL_APPLICANT_USER_ID.trim()
) {
    throw new Error(
        "BWE E2E scenarios must use different applicant accounts."
    );
}

console.log(
    "Production E2E environment initialized successfully."
);
