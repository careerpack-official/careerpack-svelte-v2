import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";

import { JP_DOCS } from "../convex/_seeds/documents/jp.ts";
import { KR_DOCS } from "../convex/_seeds/documents/kr.ts";
import { SG_DOCS } from "../convex/_seeds/documents/sg.ts";

// Only CI starts this process. No Convex client, credentials or database.
const guides = [
  { ...JP_DOCS, isSystem: true, slug: "jepang" },
  { ...KR_DOCS, isSystem: true, slug: "korea-selatan" },
  { ...SG_DOCS, isSystem: true, slug: "singapura" },
];
const marker = "ci-synthetic-profile";
const queries = new Map([
  ["documents/queries:listPublicCountryGuides", () =>
    guides.map(({ documents, ...guide }) => ({
      ...guide,
      documentCount: documents.length,
      requiredCount: documents.filter((doc) => doc.required).length,
    }))],
  ["documents/queries:getPublicCountryGuide", ({ slug }) => {
    const guide = guides.find((entry) => entry.slug === slug);
    assert.ok(guide, "Unrecognized guide in CI");
    return guide;
  }],
  ["profile/queries:listIndexableSlugs", () => [marker]],
  ["roadmap/queries:listPublicRoadmaps", () => []],
]);

const seen = new Set();
let rejected = 0;
const server = createServer(async (req, res) => {
  try {
    assert.equal(req.method, "POST");
    assert.equal(req.url, "/api/query");
    assert.equal(req.headers.authorization, undefined);
    let body = "";
    for await (const part of req) {
      body += part;
      assert.ok(body.length < 8192);
    }
    const { path, args } = JSON.parse(body);
    const query = queries.get(path);
    assert.ok(query);
    const value = query(args[0]);
    seen.add(path);
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ status: "success", value, logLines: [] }));
  } catch {
    rejected++;
    res.writeHead(400).end();
  }
});

server.listen(0, "127.0.0.1");
await once(server, "listening");
try {
  const url = "http://127.0.0.1:" + server.address().port;
  // OpenNext runs the production Next build, then checks the public Worker assets.
  const build = spawn("pnpm", ["run", "build:cloudflare"], {
    stdio: "inherit",
    env: {
      ...process.env,
      NEXT_PUBLIC_CONVEX_URL: url,
      NEXT_PUBLIC_CONVEX_SITE_URL: url,
    },
  });
  const [code] = await once(build, "close");
  assert.equal(code, 0, "Next or Worker build failed");
} finally {
  server.close();
  server.closeAllConnections();
}

// Prerendering intentionally falls back to empty data after a query failure.
// A green build alone does not prove that it used the synthetic backend.
assert.equal(rejected, 0, "Unexpected request during prerender");
assert.deepEqual(seen, new Set(queries.keys()));
const xml = await readFile("frontend/.next/server/app/sitemap.xml.body", "utf8");
const locations = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g), (match) => match[1]);
const paths = ["/", "/en", "/dokumen", "/roadmap", "/privacy", "/terms", "/" + marker,
  ...guides.map(({ slug }) => "/dokumen/" + slug)];
assert.deepEqual(locations.sort(), paths.map((path) => "https://careerpack.org" + path).sort());
assert.doesNotMatch(xml, /<lastmod\b/);
console.log("Synthetic build verified: %d queries, %d sitemap URLs.", seen.size, paths.length);
