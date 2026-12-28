import { generateKeyPairSync } from "node:crypto";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { convexTest } from "convex-test";
import schema from "./schema";
import { api, internal } from "./_generated/api";

const modules = Object.fromEntries(
  Object.entries(import.meta.glob("./**/*.{ts,js}")).filter(
    ([p]) => !p.endsWith(".d.ts") && !/\.(test|config)\./.test(p),
  ),
);
const synthetic = generateKeyPairSync("rsa", { modulusLength: 2048 })
  .privateKey.export({ type: "pkcs8", format: "pem" })
  .toString();
beforeEach(() => {
  vi.stubEnv("JWT_PRIVATE_KEY", synthetic);
  vi.stubEnv("CONVEX_SITE_URL", "https://fixture.invalid");
  vi.stubEnv("PASSWORD_RESET_HMAC_SECRET", "fixture-only");
  vi.stubGlobal(
    "fetch",
    vi.fn(() => {
      throw Error("offline");
    }),
  );
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
const start = () => convexTest(schema, modules);
const a = "a@example.test",
  b = "b@example.test",
  initial = "Fixture12345",
  fresh = "NewFixture1234";
const enter = async (
  t: ReturnType<typeof start>,
  email: string,
  flow = "signIn",
  password = initial,
) => {
  const result = await t.action(api.auth.signIn, {
    provider: "password",
    params: { flow, email, password },
  });
  expect(Boolean(result.tokens)).toBe(true);
};
it("signup/login, session separation, reset revocation, re-login", async () => {
  const t = start();
  await enter(t, " A@example.test ", "signUp");
  await enter(t, b, "signUp");
  await enter(t, a);
  const session = async (email: string) =>
    t.run(async (ctx) => {
      const u = (await ctx.db.query("users").collect()).find(
        (x) => x.email === email,
      )!;
      const s = await ctx.db
        .query("authSessions")
        .withIndex("userId", (q) => q.eq("userId", u._id))
        .first();
      return { uid: u._id, subject: u._id + "|" + s!._id };
    });
  const [A, B] = await Promise.all([session(a), session(b)]);
  const who = (u: typeof A) =>
    t.withIdentity({ subject: u.subject }).query(api.auth.loggedInUser, {});
  expect((await who(A))?.email).toBe(a);
  expect((await who(B))?.email).toBe(b);
  expect(await t.query(api.auth.loggedInUser, {})).toBeNull();
  const token = "fixtureonly".repeat(6);
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode("fixture-only"),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const hash = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(token)),
  );
  await t.run((ctx) =>
    ctx.db.insert("passwordResetTokens", {
      userId: A.uid,
      tokenHash: "hmacv1_" + Buffer.from(hash).toString("hex"),
      expiresAt: Date.now() + 60000,
    }),
  );
  const reset = () =>
    t.mutation(api.passwordReset.resetPassword, { token, newPassword: fresh });
  expect(await reset()).toEqual({ ok: true });
  expect(await who(A)).toBeNull();
  expect((await who(B))?.email).toBe(b);
  await expect(reset()).rejects.toThrow();
  await expect(enter(t, a)).rejects.toThrow();
  await enter(t, a, "signIn", fresh);
});
it("known account records failure, exhausted bucket rejects, unknown denied without account creation", async () => {
  const t = start();
  await enter(t, a, "signUp");
  await expect(enter(t, a, "signIn", "NotFixture456")).rejects.toThrow();
  const bucket = await t.run((ctx) => ctx.db.query("authRateLimits").first());
  expect(bucket?.attemptsLeft).toBe(9);
  await t.run((ctx) =>
    ctx.db.patch(bucket!._id, { attemptsLeft: 0, lastAttemptTime: Date.now() }),
  );
  await expect(enter(t, a)).rejects.toThrow();
  await expect(enter(t, b)).rejects.toThrow();
  const counts = await t.run(async (ctx) => [
    (await ctx.db.query("authAccounts").collect()).length,
    (await ctx.db.query("authRateLimits").collect()).length,
  ]);
  expect(counts).toEqual([1, 1]);
});
it("signup ceiling enforced on synthetic requests", async () => {
  const t = start();
  await t.run((ctx) =>
    ctx.db.insert("pageviewRateLimits", {
      key: "security:signup",
      resetAt: Date.now() + 60000,
      count: 20,
    }),
  );
  await expect(enter(t, a, "signUp")).rejects.toThrow("Terlalu banyak");
});
it("anonymous signup respects the same ceiling and login does not consume it", async () => {
  const t = start();
  await enter(t, a, "signUp");
  const read = () =>
    t.run((ctx) =>
      ctx.db
        .query("pageviewRateLimits")
        .withIndex("by_key", (q) => q.eq("key", "security:signup"))
        .unique(),
    );
  expect((await read())?.count).toBe(1);
  await enter(t, a);
  expect((await read())?.count).toBe(1);
  const limit = await read();
  await t.run((ctx) => ctx.db.patch(limit!._id, { count: 20 }));
  await expect(
    t.action(api.auth.signIn, { provider: "anonymous", params: {} }),
  ).rejects.toThrow("Terlalu banyak");
  expect(
    await t.run(async (ctx) => (await ctx.db.query("users").collect()).length),
  ).toBe(1);
});

it("applies the pre-check IP ceiling to known and unknown accounts alike", async () => {
  const t = start();
  await enter(t, a, "signUp");
  const ipHash = "fixture-same-client";
  const lookup = (email: string) =>
    t.mutation(internal.authCheckEmail._ipGatedCheckEmail, { email, ipHash });
  expect(await lookup(a)).toEqual({ rateLimited: false, exists: true });
  expect(await lookup(b)).toEqual({ rateLimited: false, exists: false });
  await t.run(async (ctx) => {
    for (let i = 2; i < 30; i++)
      await ctx.db.insert("loginCheckIpEvents", {
        ipHash,
        timestamp: Date.now(),
      });
  });
  for (const email of [a, b])
    expect(await lookup(email)).toEqual({ rateLimited: true });
});
