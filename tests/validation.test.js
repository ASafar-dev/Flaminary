import assert from "node:assert/strict";
import test from "node:test";
import { challengeSchema, getFieldErrors, loginSchema, registerSchema } from "../src/utils/validation.js";

test("registration normalizes names and email without changing passwords", () => {
    const result = registerSchema.parse({ name: "  Drum Student  ", email: "  DRUM@EXAMPLE.COM ", password: "  eight-characters  " });
    assert.deepEqual(result, { name: "Drum Student", email: "drum@example.com", password: "  eight-characters  " });
});

test("registration rejects incomplete fields and passwords beyond bcrypt's UTF-8 limit", () => {
    const invalid = registerSchema.safeParse({ name: " ", email: "student", password: "short" });
    assert.equal(invalid.success, false);
    assert.deepEqual(Object.keys(getFieldErrors(invalid.error)).sort(), ["email", "name", "password"]);
    for (const password of ["a".repeat(73), "é".repeat(37), "🥁".repeat(19)]) {
        assert.equal(loginSchema.safeParse({ email: "drum@example.com", password }).success, false);
    }
    assert.equal(loginSchema.safeParse({ email: "drum@example.com", password: "🥁".repeat(18) }).success, true);
});

test("challenge forms coerce numeric input and strip response-only properties", () => {
    const parsed = challengeSchema.parse({
        id: "not-an-input", ownerId: "not-an-input", completedAt: "not-an-input",
        title: "  Tom exercise  ", description: "Play a one-bar fill with two toms.",
        category: "Fill", difficulty: "Beginner", kitPieces: ["kick", "rack-tom"],
        restrictions: "Use only the chosen kit pieces.", bpm: "90", minutes: "10", timeSignature: "4/4",
    });
    assert.equal(parsed.title, "Tom exercise");
    assert.equal(parsed.bpm, 90);
    assert.equal(parsed.minutes, 10);
    assert.equal("ownerId" in parsed, false);
    assert.equal("completedAt" in parsed, false);
});

test("challenge form rejects invalid ranges, duplicated pieces and missing restrictions", () => {
    const invalid = challengeSchema.safeParse({ title: "x", description: "short", category: "Other", difficulty: "Beginner", kitPieces: ["kick", "kick"], restrictions: "", bpm: "241", minutes: "4", timeSignature: "5/4" });
    assert.equal(invalid.success, false);
    const errors = getFieldErrors(invalid.error);
    for (const field of ["title", "description", "category", "kitPieces", "restrictions", "bpm", "minutes", "timeSignature"]) assert.ok(errors[field]);
});
