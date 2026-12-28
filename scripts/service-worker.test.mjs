import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { expect, it, vi } from "vitest";

const source = readFileSync(new URL("../frontend/public/sw.js", import.meta.url), "utf8");
const origin = "https://fixture.invalid";
const payload = (body, headers = {}) => ({
  ok: true,
  type: "basic",
  headers: new Headers(headers),
  body,
  clone() { return payload(body, headers); },
});

function serviceWorker() {
  const handlers = {};
  const self = {
    location: { origin },
    addEventListener: (name, handler) => { handlers[name] = handler; },
    clients: { claim: vi.fn() },
  };
  const rows = new Map();
  const old = "careerpack-v25-2026-09-18-sw-response";
  const url = (key) => new URL(key.url || key, origin).href;
  const cache = { put: vi.fn(async (key, value) => rows.set(url(key), value)) };
  const caches = {
    open: vi.fn(async () => cache),
    match: vi.fn(async (key, options) => options?.cacheName ? rows.get(url(key)) : payload("old")),
    keys: async () => [old, "other-app"],
    delete: vi.fn(),
  };
  const fetch = vi.fn(async () => payload("new"));
  runInNewContext(source, { self, caches, fetch, URL, Response });

  async function dispatch(name, request) {
    let result;
    const work = [];
    handlers[name]({
      request,
      respondWith: (value) => { result = value; },
      waitUntil: (value) => work.push(value),
    });
    const response = await result;
    await Promise.all(work);
    return response;
  }
  const get = (path, headers = {}, opts = {}) => dispatch("fetch", {
    url: url(path), method: "GET", mode: "cors", headers: new Headers(headers), ...opts,
  });
  return { get, dispatch, rows, fetch, cache, caches, old };
}

it.each([
  ["/dokumen/singapura?_rsc=stable"],
  ["/dokumen", { RSC: "1" }],
  ["/dokumen", { Accept: "text/x-component, */*" }],
  ["/dokumen", { "Next-Router-State-Tree": "stub" }],
  ["/dokumen", { "Next-Router-Prefetch": "1" }],
  ["/dokumen", { "Next-Router-Segment-Prefetch": "/docs" }],
  ["/settings", { Authorization: "fixture" }],
  ["/private", {}, { cache: "no-store" }],
  ["/api/build-id"],
  ["/_next/data/build/a.json"],
  ["https://backend.invalid/api/query"],
  ["/query", {}, { method: "POST" }],
])("passes %s through without intercepting or reading a cached response", async (...args) => {
  const sw = serviceWorker();
  expect(await sw.get(...args)).toBeUndefined();
  expect(sw.caches.match).not.toHaveBeenCalled();
  expect(sw.fetch).not.toHaveBeenCalled();
  expect(sw.cache.put).not.toHaveBeenCalled();
});

it.each([
  ["cors", { "Content-Type": "text/x-component; charset=utf-8" }],
  ["cors", { "Cache-Control": "max-age=0, NO-STORE" }],
  ["navigate", { "Cache-Control": "Private, max-age=30" }],
  ["navigate", { "Cache-Control": "no-cache, must-revalidate" }],
])("returns uncacheable %s content only to the network caller", async (mode, headers) => {
  const sw = serviceWorker();
  sw.fetch.mockResolvedValue(payload("fresh", headers));
  expect((await sw.get("/route", {}, { mode })).body).toBe("fresh");
  expect(sw.cache.put).not.toHaveBeenCalled();
});

it("isolates releases, preserves unrelated caches and keeps the offline fallback", async () => {
  const sw = serviceWorker();
  sw.fetch.mockImplementation(async (path) =>
    payload(path, path === "/" ? { "Cache-Control": "private, no-store" } : {}));
  await sw.dispatch("install");
  const current = sw.caches.open.mock.calls[0][0];
  expect(current).not.toBe(sw.old);
  expect(sw.rows.has(origin + "/")).toBe(false);
  expect(sw.rows.has(origin + "/offline")).toBe(true);
  await sw.dispatch("activate");
  expect(sw.caches.delete.mock.calls).toEqual([[sw.old]]);
  sw.fetch.mockRejectedValue(Error("offline"));
  expect((await sw.get("/new", {}, { mode: "navigate" })).body).toBe("/offline");
  for (const [, options] of sw.caches.match.mock.calls) expect(options.cacheName).toBe(current);
});

it("keeps public assets available offline and refreshes navigations online", async () => {
  const sw = serviceWorker();
  expect((await sw.get("/_next/static/app.js")).body).toBe("new");
  sw.fetch.mockRejectedValueOnce(Error("offline"));
  expect((await sw.get("/_next/static/app.js")).body).toBe("new");
  sw.rows.set(origin + "/docs", payload("stale"));
  expect((await sw.get("/docs", {}, { mode: "navigate" })).body).toBe("new");
  expect(sw.rows.get(origin + "/docs").body).toBe("new");
});
