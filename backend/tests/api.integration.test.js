import "dotenv/config";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { once } from "node:events";
import { before, after, test } from "node:test";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import pg from "pg";
import { createApp } from "../src/app.js";
import { getConfig } from "../src/config.js";
import { createPrisma } from "../src/db.js";

const rawTestUrl = process.env.TEST_DATABASE_URL;
if (!rawTestUrl) throw new Error("Set TEST_DATABASE_URL to a disposable local flaminary_test database before running API integration tests.");
const testUrl = new URL(rawTestUrl);
if (!["postgres:", "postgresql:"].includes(testUrl.protocol) || !["localhost", "127.0.0.1", "[::1]"].includes(testUrl.hostname) || !/^flaminary_test(?:_[a-z0-9]+)?$/i.test(decodeURIComponent(testUrl.pathname.slice(1)))) {
  throw new Error("Integration tests require a loopback PostgreSQL host and a dedicated database named flaminary_test. No database changes ran.");
}
const schema = `flaminary_test_${randomUUID().replaceAll("-", "")}`;
const scopedUrl = new URL(testUrl);
scopedUrl.searchParams.set("schema", schema);
const config = getConfig({ DATABASE_URL: scopedUrl.toString(), JWT_SECRET: randomBytes(48).toString("hex"), PORT: "3001", CORS_ORIGINS: "http://localhost:8093" });
const admin = new pg.Pool({ connectionString: testUrl.toString(), max: 1, connectionTimeoutMillis: 5000 });
const accountA = { name: "First Drummer", email: "FIRST@EXAMPLE.COM", password: "first-password-2026" };
const accountB = { name: "Second Drummer", email: "second@example.com", password: "second-password-2026" };
const challengeValues = {
  title: "Two-tom fill", description: "Play a one-bar fill using rack tom, floor tom and kick.",
  category: "Fill", difficulty: "Beginner", kitPieces: ["kick", "rack-tom", "floor-tom"],
  restrictions: "Use only two toms and kick. Leave one eighth-note rest.", bpm: 80, timeSignature: "4/4", minutes: 10,
};
let prisma;
let server;
let base;
let createdSchema = false;
let sessionA;
let sessionB;
let challengeId;

async function startServer() {
  server = createApp({ prisma, config, logger: { error() {} } }).listen(0, "127.0.0.1");
  await once(server, "listening");
  base = `http://127.0.0.1:${server.address().port}/api`;
}

async function stopServer() {
  if (!server) return;
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  server = null;
}

async function restartServer() {
  await stopServer();
  await prisma.$disconnect();
  prisma = createPrisma(scopedUrl.toString());
  await prisma.$connect();
  await startServer();
}

async function api(route, { method = "GET", token, body, headers = {} } = {}) {
  const response = await fetch(`${base}${route}`, {
    method,
    headers: { ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, body: await response.json(), headers: response.headers };
}

function assertPublicChallenge(challenge) {
  assert.deepEqual(Object.keys(challenge).sort(), ["id", "title", "description", "category", "difficulty", "kitPieces", "restrictions", "bpm", "timeSignature", "minutes", "createdAt", "completedAt", "isCustom"].sort());
  assert.equal(challenge.isCustom, true);
  assert.equal(typeof challenge.id, "string");
  assert.equal(Number.isNaN(Date.parse(challenge.createdAt)), false);
}

before(async () => {
  await admin.query(`CREATE SCHEMA "${schema}"`);
  createdSchema = true;
  const client = await admin.connect();
  try {
    await client.query("BEGIN");
    await client.query(`SET LOCAL search_path TO "${schema}"`);
    await client.query(readFileSync(new URL("../prisma/migrations/202612120001_initial/migration.sql", import.meta.url), "utf8"));
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
  prisma = createPrisma(scopedUrl.toString());
  await prisma.$connect();
  await startServer();
  const first = await api("/auth/register", { method: "POST", body: accountA });
  const second = await api("/auth/register", { method: "POST", body: accountB });
  assert.equal(first.status, 201);
  assert.equal(second.status, 201);
  sessionA = first.body.data;
  sessionB = second.body.data;
});

after(async () => {
  await stopServer();
  if (prisma) await prisma.$disconnect();
  if (createdSchema) {
    assert.match(schema, /^flaminary_test_[a-f0-9]{32}$/);
    await admin.query(`DROP SCHEMA "${schema}" CASCADE`);
  }
  await admin.end();
});

test("registration stores bcrypt hashes and returns only public user fields", async () => {
  assert.deepEqual(Object.keys(sessionA.user).sort(), ["id", "name", "email"].sort());
  assert.equal(sessionA.user.email, "first@example.com");
  const stored = await prisma.user.findUnique({ where: { id: sessionA.user.id } });
  assert.notEqual(stored.passwordHash, accountA.password);
  assert.match(stored.passwordHash, /^\$2b\$12\$/);
  assert.equal(await bcrypt.compare(accountA.password, stored.passwordHash), true);
  const claims = jwt.verify(sessionA.token, config.jwtSecret, { algorithms: ["HS256"], issuer: config.jwtIssuer, audience: config.jwtAudience });
  assert.equal(claims.sub, sessionA.user.id);
  assert.equal(claims.exp - claims.iat, 3600);
  const me = await api("/auth/me", { token: sessionA.token });
  assert.equal(me.status, 200);
  assert.deepEqual(me.body.data.user, sessionA.user);
});

test("registration rejects invalid, unknown and bcrypt-truncated input", async () => {
  for (const change of [{ name: " " }, { email: "wrong" }, { password: "short" }, { password: "界".repeat(25) }, { password: "a".repeat(73) }, { role: "admin" }]) {
    const result = await api("/auth/register", { method: "POST", body: { ...accountA, ...change } });
    assert.equal(result.status, 400);
    assert.equal(result.body.error.code, "INVALID_INPUT");
    assert.ok(result.body.error.fields);
  }
  assert.equal(await prisma.user.count(), 2);
});

test("duplicate normalized email is a 409 and login compares the real password", async () => {
  const duplicate = await api("/auth/register", { method: "POST", body: { ...accountA, email: " First@Example.com " } });
  assert.equal(duplicate.status, 409);
  assert.equal(duplicate.body.error.code, "EMAIL_IN_USE");
  const valid = await api("/auth/login", { method: "POST", body: { email: " FIRST@EXAMPLE.COM ", password: accountA.password } });
  assert.equal(valid.status, 200);
  assert.deepEqual(valid.body.data.user, sessionA.user);
  const wrongPassword = await api("/auth/login", { method: "POST", body: { email: accountA.email, password: "incorrect-password" } });
  const missingAccount = await api("/auth/login", { method: "POST", body: { email: "missing@example.com", password: "incorrect-password" } });
  assert.equal(wrongPassword.status, 401);
  assert.equal(missingAccount.status, 401);
  assert.deepEqual(wrongPassword.body, missingAccount.body);
});

test("protected endpoints reject missing, expired, forged and wrong-purpose JWTs", async () => {
  const options = { subject: sessionA.user.id, issuer: config.jwtIssuer, audience: config.jwtAudience, algorithm: "HS256", expiresIn: "1h" };
  const invalidTokens = [
    "not-a-token",
    jwt.sign({ type: "access" }, "different-signing-secret-with-over-32-characters", options),
    jwt.sign({ type: "access" }, config.jwtSecret, { ...options, expiresIn: -1 }),
    jwt.sign({ type: "access" }, config.jwtSecret, { ...options, audience: "another-app" }),
    jwt.sign({ type: "access" }, config.jwtSecret, { ...options, issuer: "another-api" }),
    jwt.sign({ type: "access" }, config.jwtSecret, { ...options, algorithm: "HS384" }),
    jwt.sign({ type: "refresh" }, config.jwtSecret, options),
    jwt.sign({ type: "access" }, config.jwtSecret, { ...options, subject: "------------------------------------" }),
  ];
  assert.equal((await api("/challenges")).status, 401);
  for (const token of invalidTokens) assert.equal((await api("/auth/me", { token })).status, 401);
});

test("a token stops authenticating after its user is removed", async () => {
  const created = await api("/auth/register", { method: "POST", body: { name: "Removed User", email: "removed@example.com", password: "removed-password-2026" } });
  await prisma.user.delete({ where: { id: created.body.data.user.id } });
  assert.equal((await api("/auth/me", { token: created.body.data.token })).status, 401);
});

test("JSON, unknown routes, query fields and CORS failures use consistent errors", async () => {
  assert.equal((await api("/missing")).status, 404);
  assert.equal((await api("/auth/me?ownerId=other", { token: sessionA.token })).status, 400);
  const malformed = await fetch(`${base}/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{broken" });
  assert.equal(malformed.status, 400);
  assert.equal((await malformed.json()).error.code, "INVALID_JSON");
  const large = await api("/auth/login", { method: "POST", body: { email: "first@example.com", password: "x".repeat(40000) } });
  assert.equal(large.status, 413);
  const denied = await api("/auth/me", { token: sessionA.token, headers: { Origin: "https://untrusted.example" } });
  assert.equal(denied.status, 403);
  const allowed = await api("/auth/me", { token: sessionA.token, headers: { Origin: "http://localhost:8093" } });
  assert.equal(allowed.status, 200);
  assert.equal(allowed.headers.get("access-control-allow-origin"), "http://localhost:8093");
});

test("new accounts and restarted API connections begin with no challenges or daily seed", async () => {
  for (const token of [sessionA.token, sessionB.token]) {
    assert.deepEqual((await api("/challenges", { token })).body.data.challenges, []);
    assert.equal((await api("/challenges/today?date=2026-12-12", { token })).body.data.challenge, null);
  }
  assert.equal(await prisma.dailyAssignment.count(), 0);
  await restartServer();
  assert.deepEqual((await api("/challenges", { token: sessionA.token })).body.data.challenges, []);
});

test("create, list and detail return the same owned PostgreSQL record", async () => {
  const created = await api("/challenges", { method: "POST", token: sessionA.token, body: challengeValues });
  assert.equal(created.status, 201);
  const challenge = created.body.data.challenge;
  challengeId = challenge.id;
  assertPublicChallenge(challenge);
  assert.equal(challenge.completedAt, null);
  assert.equal((await prisma.challenge.findUnique({ where: { id: challengeId } })).ownerId, sessionA.user.id);
  assert.deepEqual((await api(`/challenges/${challengeId}`, { token: sessionA.token })).body.data.challenge, challenge);
  assert.equal((await api("/challenges", { token: sessionA.token })).body.data.challenges.length, 1);
  assert.deepEqual((await api("/challenges", { token: sessionB.token })).body.data.challenges, []);
});

test("foreign IDs return 404 for reads and every write without changing another user's record", async () => {
  const before = await prisma.challenge.findUnique({ where: { id: challengeId } });
  for (const request of [
    { method: "GET" }, { method: "PUT", body: { ...challengeValues, title: "Foreign edit" } },
    { method: "PATCH", suffix: "/completion", body: { completed: true } }, { method: "DELETE" },
  ]) {
    const result = await api(`/challenges/${challengeId}${request.suffix || ""}`, { ...request, token: sessionB.token });
    assert.equal(result.status, 404);
    assert.equal(result.body.error.code, "CHALLENGE_NOT_FOUND");
  }
  assert.deepEqual(await prisma.challenge.findUnique({ where: { id: challengeId } }), before);
});

test("challenge validation blocks ownership fields, invalid values and malformed IDs", async () => {
  for (const change of [
    { ownerId: sessionB.user.id }, { isCustom: false }, { completedAt: new Date().toISOString() },
    { title: " " }, { description: "short" }, { bpm: 241 }, { bpm: "80" }, { minutes: 0 },
    { kitPieces: [] }, { kitPieces: ["kick", "kick"] }, { category: "Other" }, { timeSignature: "5/4" },
  ]) {
    const result = await api("/challenges", { method: "POST", token: sessionA.token, body: { ...challengeValues, ...change } });
    assert.equal(result.status, 400);
  }
  assert.equal((await api("/challenges/not-a-uuid", { token: sessionA.token })).status, 400);
  assert.equal((await api(`/challenges/${randomUUID()}`, { token: sessionA.token })).status, 404);
  assert.equal(await prisma.challenge.count(), 1);
});

test("editing and idempotent completion updates remain consistent across API reads", async () => {
  const edited = await api(`/challenges/${challengeId}`, { method: "PUT", token: sessionA.token, body: { ...challengeValues, title: "Updated two-tom fill", bpm: 95 } });
  assert.equal(edited.status, 200);
  assert.equal(edited.body.data.challenge.title, "Updated two-tom fill");
  const done = await api(`/challenges/${challengeId}/completion`, { method: "PATCH", token: sessionA.token, body: { completed: true } });
  assert.equal(done.status, 200);
  assert.equal(Number.isNaN(Date.parse(done.body.data.challenge.completedAt)), false);
  const repeated = await api(`/challenges/${challengeId}/completion`, { method: "PATCH", token: sessionA.token, body: { completed: true } });
  assert.equal(repeated.body.data.challenge.completedAt, done.body.data.challenge.completedAt);
  const undone = await api(`/challenges/${challengeId}/completion`, { method: "PATCH", token: sessionA.token, body: { completed: false } });
  assert.equal(undone.body.data.challenge.completedAt, null);
  assert.equal((await api(`/challenges/${challengeId}/completion`, { method: "PATCH", token: sessionA.token, body: { completed: "true" } })).status, 400);
  assert.equal((await api("/challenges", { token: sessionA.token })).body.data.challenges[0].bpm, 95);
});

test("daily queries validate dates and keep one per-user assignment under concurrent requests", async () => {
  for (const query of ["", "?date=2026-02-30", "?date=12/12/2026", "?date=2026-12-12&date=2026-12-13", "?date=2026-12-12&ownerId=other"]) {
    assert.equal((await api(`/challenges/today${query}`, { token: sessionA.token })).status, 400);
  }
  const responses = await Promise.all(Array.from({ length: 5 }, () => api("/challenges/today?date=2026-12-12", { token: sessionA.token })));
  for (const result of responses) {
    assert.equal(result.status, 200);
    assert.equal(result.body.data.challenge.id, challengeId);
    assert.equal(result.body.data.date, "2026-12-12");
  }
  assert.equal(await prisma.dailyAssignment.count({ where: { userId: sessionA.user.id, date: "2026-12-12" } }), 1);
  await api("/challenges", { method: "POST", token: sessionA.token, body: { ...challengeValues, title: "Second owned fill" } });
  assert.equal((await api("/challenges/today?date=2026-12-12", { token: sessionA.token })).body.data.challenge.id, challengeId);
  const tomorrow = await api("/challenges/today?date=2026-12-13", { token: sessionA.token });
  assert.notEqual(tomorrow.body.data.challenge.id, challengeId);
});

test("daily assignment ownership is enforced by both the API and PostgreSQL", async () => {
  const created = await api("/challenges", { method: "POST", token: sessionB.token, body: { ...challengeValues, title: "Second user's groove", category: "Groove" } });
  const today = await api("/challenges/today?date=2026-12-12", { token: sessionB.token });
  assert.equal(today.body.data.challenge.id, created.body.data.challenge.id);
  await assert.rejects(prisma.dailyAssignment.create({ data: { userId: sessionB.user.id, date: "2026-12-14", challengeId } }), (error) => error.code === "P2003");
});

test("deleting a selected challenge removes its assignment and selects another owned item", async () => {
  const deleted = await api(`/challenges/${challengeId}`, { method: "DELETE", token: sessionA.token });
  assert.equal(deleted.status, 200);
  assert.deepEqual(deleted.body.data, { id: challengeId });
  assert.equal(await prisma.dailyAssignment.count({ where: { challengeId } }), 0);
  const today = await api("/challenges/today?date=2026-12-12", { token: sessionA.token });
  assert.equal(today.status, 200);
  assert.notEqual(today.body.data.challenge.id, challengeId);
  assert.equal((await api(`/challenges/${challengeId}`, { token: sessionA.token })).status, 404);
});

test("deleting the entire collection persists across a fresh Prisma connection and HTTP server", async () => {
  const remaining = (await api("/challenges", { token: sessionA.token })).body.data.challenges;
  for (const challenge of remaining) assert.equal((await api(`/challenges/${challenge.id}`, { method: "DELETE", token: sessionA.token })).status, 200);
  await restartServer();
  assert.deepEqual((await api("/challenges", { token: sessionA.token })).body.data.challenges, []);
  assert.equal((await api("/challenges/today?date=2026-12-12", { token: sessionA.token })).body.data.challenge, null);
  assert.equal((await api("/challenges", { token: sessionB.token })).body.data.challenges.length, 1);
  assert.equal(await prisma.dailyAssignment.count({ where: { userId: sessionA.user.id } }), 0);
});

test("unexpected backend failures return a generic JSON error without details", async () => {
  const broken = createApp({ prisma: { $queryRaw() { throw new Error("private-database-detail"); } }, config, logger: { error() {} } }).listen(0, "127.0.0.1");
  await once(broken, "listening");
  try {
    const response = await fetch(`http://127.0.0.1:${broken.address().port}/api/health`);
    const body = await response.json();
    assert.equal(response.status, 500);
    assert.equal(body.error.code, "INTERNAL_ERROR");
    assert.doesNotMatch(JSON.stringify(body), /private-database-detail|passwordHash|DATABASE_URL/);
  } finally {
    await new Promise((resolve) => broken.close(resolve));
  }
});
