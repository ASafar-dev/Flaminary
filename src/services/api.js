export const API_URL = (process.env.EXPO_PUBLIC_API_URL || "http://localhost:3001/api")
    .trim()
    .replace(/\/+$/, "");

export class ApiError extends Error {
    constructor(message, status = 0, code = "NETWORK_ERROR", fields = {}) {
        super(message);
        this.name = "ApiError";
        this.status = status;
        this.code = code;
        this.fields = fields;
    }
}

export async function apiRequest(path, { method = "GET", token, body } = {}) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
        const response = await fetch(`${API_URL}${path}`, {
            method,
            headers: {
                Accept: "application/json",
                ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
            signal: controller.signal,
        });
        let payload;
        try {
            payload = await response.json();
        } catch {
            throw new ApiError("The server returned an unreadable response. Try again.", response.status, "INVALID_RESPONSE");
        }
        if (!response.ok) {
            throw new ApiError(
                payload.error?.message || "The request failed. Try again.",
                response.status,
                payload.error?.code || "REQUEST_FAILED",
                payload.error?.fields || {},
            );
        }
        if (!payload || typeof payload !== "object" || !("data" in payload)) {
            throw new ApiError("The server returned an unreadable response. Try again.", response.status, "INVALID_RESPONSE");
        }
        return payload.data;
    } catch (error) {
        if (error instanceof ApiError) throw error;
        throw new ApiError(
            error.name === "AbortError"
                ? "The server took too long to respond. Try again."
                : "The request failed. Check your connection and try again.",
        );
    } finally {
        clearTimeout(timeout);
    }
}
