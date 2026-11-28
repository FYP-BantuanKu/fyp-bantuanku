const path = require("node:path");
const dotenv = require("dotenv");

dotenv.config({
    path: path.resolve(__dirname, "../.env"),
    override: false,
    quiet: true,
});

const jkmApiBaseUrl =
    process.env.EXPO_PUBLIC_JKM_API_BASE_URL?.trim();

if (!jkmApiBaseUrl) {
    throw new Error(
        "EXPO_PUBLIC_JKM_API_BASE_URL is missing from the environment."
    );
}

let parsedUrl;

try {
    parsedUrl = new URL(jkmApiBaseUrl);
} catch {
    throw new Error(
        "EXPO_PUBLIC_JKM_API_BASE_URL is not a valid URL."
    );
}

if (parsedUrl.protocol !== "https:") {
    throw new Error(
        "JKM API base URL must use HTTPS."
    );
}

if (parsedUrl.username || parsedUrl.password) {
    throw new Error(
        "JKM API base URL must not contain credentials."
    );
}

if (parsedUrl.search || parsedUrl.hash) {
    throw new Error(
        "JKM API base URL must not contain query parameters or fragments."
    );
}

console.log("JKM API test environment initialized successfully.");
