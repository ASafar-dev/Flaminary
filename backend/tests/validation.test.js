import assert from "node:assert/strict";
import test from "node:test";
import { getConfig } from "../src/config.js";
import { ApiError, parseInput } from "../src/errors.js";
import { challengeSchema, completionSchema, idSchema, loginSchema, registerSchema, todayQuerySchema } from "../src/schemas.js";

const challenge = {
  title: "Two-tom fill", description: "Play a one-bar fill with two toms and kick.",
  category: "Fill", difficulty: "Beginner", kitPieces: ["kick", "rack-tom", "floor-tom"],
  restrictions: "Use only the two toms and kick.", bpm: 80, timeSignature: "4/4", minutes: 10,
};

test("registration normalizes names and email but preserves password characters", () => {
  const user = registerSchema.parse({ name: "  First Drummer  ", email: " FIRST@EXAMPLE.COM ", password: " password " });
  assert.equal(user.name, "First Drummer");
  assert.equal(user.email, "first@example.com");
  assert.equal(user.password, " password ");
  assert.equal(registerSchema.safeParse({ ...user, role: "admin" }).success, false);
});

test("password validation rejects short values and bcrypt byte truncation", () => {
  const values = { name: "Drummer", email: "drummer@example.com" };
  for (const password of ["short", "a".repeat(73), "界".repeat(25), "🥁".repeat(19)]) {
    const result = registerSchema.safeParse({ ...values, password });
    assert.equal(result.success, false);
    assert.equal(result.error.issues[0].path[0], "password");
  }
  for (const password of ["a".repeat(72), "界".repeat(24), "🥁".repeat(18)]) {
    assert.equal(registerSchema.safeParse({ ...values, password }).success, true);
  }
  assert.equal(loginSchema.safeParse({ email: "wrong", password: "valid-password" }).success, false);
});

test("challenge requests require valid numbers, distinct kit pieces, and known fields", () => {
  assert.equal(challengeSchema.safeParse(challenge).success, true);
  for (const change of [
    { ownerId: "another-user" }, { completedAt: null }, { isCustom: false },
    { bpm: "80" }, { bpm: 39 }, { bpm: 241 }, { minutes: 4 }, { minutes: 46 },
    { kitPieces: [] }, { kitPieces: ["kick", "kick"] }, { difficulty: "Starter" },
    { category: "Exercise" }, { timeSignature: "5/4" }, { description: "too short" },
  ]) assert.equal(challengeSchema.safeParse({ ...challenge, ...change }).success, false);
  assert.equal(completionSchema.safeParse({ completed: "true" }).success, false);
  assert.equal(completionSchema.safeParse({ completed: true, ownerId: "x" }).success, false);
});

test("IDs and calendar queries reject malformed or unexpected input", () => {
  assert.equal(idSchema.safeParse({ id: "not-a-uuid" }).success, false);
  for (const query of [{}, { date: "2026-02-30" }, { date: "2026-02-29" }, { date: "12/12/2026" }, { date: ["2026-12-12"] }, { date: "2026-12-12", userId: "other" }]) {
    assert.equal(todayQuerySchema.safeParse(query).success, false);
  }
  assert.equal(todayQuerySchema.safeParse({ date: "2028-02-29" }).success, true);
});

test("validation errors use the API field envelope and configuration hides secrets", () => {
  assert.throws(() => parseInput(challengeSchema, { ...challenge, bpm: 1 }), (error) => {
    assert.ok(error instanceof ApiError);
    assert.equal(error.status, 400);
    assert.equal(error.code, "INVALID_INPUT");
    assert.ok(error.fields.bpm);
    return true;
  });
  assert.throws(() => getConfig({ DATABASE_URL: "invalid-secret-url", JWT_SECRET: "private-short-value" }), (error) => {
    assert.doesNotMatch(error.message, /invalid-secret-url|private-short-value/);
    return true;
  });
});
