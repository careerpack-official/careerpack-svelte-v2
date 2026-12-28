import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { brotliCompressSync, gzipSync } from "node:zlib";
import { afterEach, beforeEach, expect, it } from "vitest";
import { verifyWorkerAssets } from "./check-worker-assets.mjs";

const map = Buffer.from('{"version":3,"sources":["fixture.ts"],"mappings":"AAAA"}');
let root;
let assets;
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "cp-worker-test-"));
  assets = join(root, ".open-next/assets");
  mkdirSync(join(assets, "nested"), { recursive: true });
  writeFileSync(join(root, "wrangler.jsonc"), '{/* local */"assets":{"directory":".open-next/assets"}}');
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

it("permits regular assets and excludes private server maps", () => {
  writeFileSync(join(root, ".open-next/private.map"), map);
  mkdirSync(join(assets, "_next/static/chunks"), { recursive: true });
  writeFileSync(join(assets, "_next/static/chunks/app.js"), 'console.log("sourceMappingURL");');
  writeFileSync(join(assets, "nested/data.json"), '{"version":3,"tags":[]}');
  expect(verifyWorkerAssets(root)).toEqual({ count: 2, scripts: 1 });
});

it.each([
  ["app.js.map", "{}"],
  ["nested/main.js", "//# sourceMappingURL=main.js.map"],
  ["nested/main.css", "/*# sourceMappingURL=data:application/json;base64,e30= */"],
  ["nested/hidden.json", map],
  ["nested/index", '{"version":3,"sections":[]}'],
  ["_headers", "/assets/*\n  X-SourceMap: /maps/debug"],
  ["_headers", "/*\n  SourceMap: /maps/debug"],
  ["nested/app.js.br", brotliCompressSync(map)],
  ["data.gz", gzipSync(map)],
])("blocks public map exposure in %s", (name, data) => {
  writeFileSync(join(assets, "ok.js"), "1");
  writeFileSync(join(assets, name), data);
  expect(() => verifyWorkerAssets(root)).toThrow("Source map found");
});

it("rejects output that is missing scripts or has moved", () => {
  expect(() => verifyWorkerAssets(root)).toThrow("no Next.js application chunks");
  writeFileSync(join(root, "wrangler.jsonc"), '{"assets":{"directory":"public"}}');
  expect(() => verifyWorkerAssets(root)).toThrow("Review the Worker asset directory");
});

it("rejects links without following them", () => {
  symlinkSync(root, join(assets, "loop"), "dir");
  expect(() => verifyWorkerAssets(root)).toThrow("Non-regular");
});

it("rejects a PDF worker without a usable application chunk", () => {
  writeFileSync(join(assets, "pdf.worker.min.mjs"), "export {}");
  mkdirSync(join(assets, "_next/static/chunks"), { recursive: true });
  writeFileSync(join(assets, "_next/static/chunks/empty.js"), "");
  expect(() => verifyWorkerAssets(root)).toThrow("no Next.js application chunks");
});

it("fails closed on unreadable compressed data", () => {
  writeFileSync(join(assets, "broken.gz"), "not gzip");
  expect(() => verifyWorkerAssets(root)).toThrow(/header|gzip|data/i);
});
