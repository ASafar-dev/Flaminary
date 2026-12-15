import assert from "node:assert/strict";
import test from "node:test";
import { apiRequest, ApiError } from "../src/services/api.js";

test("protected requests send the Bearer token and JSON body", async (t) => {
    let received;
    t.mock.method(globalThis, "fetch", async (url, options) => {
        received = { url, options };
        return new Response(JSON.stringify({ data: { challenge: { id: "sample" } } }), { status: 201 });
    });
    const result = await apiRequest("/challenges", { method: "POST", token: "test-token", body: { title: "Tom exercise" } });
    assert.equal(received.options.headers.Authorization, "Bearer test-token");
    assert.equal(received.options.headers["Content-Type"], "application/json");
    assert.deepEqual(JSON.parse(received.options.body), { title: "Tom exercise" });
    assert.equal(result.challenge.id, "sample");
});

test("public login requests omit Authorization and preserve server field errors", async (t) => {
    t.mock.method(globalThis, "fetch", async (url, options) => {
        assert.equal("Authorization" in options.headers, false);
        return new Response(JSON.stringify({ error: { code: "VALIDATION_ERROR", message: "Check your details.", fields: { email: "Enter a valid email." } } }), { status: 400 });
    });
    await assert.rejects(apiRequest("/auth/login", { method: "POST", body: {} }), (error) => {
        assert.ok(error instanceof ApiError);
        assert.equal(error.status, 400);
        assert.equal(error.fields.email, "Enter a valid email.");
        return true;
    });
});

test("an expired token remains an identifiable 401 for Context to clear", async (t) => {
    t.mock.method(globalThis, "fetch", async () => new Response(JSON.stringify({ error: { code: "UNAUTHORIZED", message: "Sign in again." } }), { status: 401 }));
    await assert.rejects(apiRequest("/challenges", { token: "expired-test-token" }), { status: 401, code: "UNAUTHORIZED" });
});

test("offline and unreadable responses become understandable errors", async (t) => {
    const fetchMock = t.mock.method(globalThis, "fetch", async () => { throw new TypeError("fetch failed"); });
    await assert.rejects(apiRequest("/challenges"), { code: "NETWORK_ERROR" });
    fetchMock.mock.mockImplementation(async () => new Response("<html>server offline</html>", { status: 502 }));
    await assert.rejects(apiRequest("/challenges"), { code: "INVALID_RESPONSE", status: 502 });
    fetchMock.mock.mockImplementation(async () => new Response(JSON.stringify({ unexpected: true }), { status: 200 }));
    await assert.rejects(apiRequest("/challenges"), { code: "INVALID_RESPONSE" });
});
