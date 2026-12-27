// The affected Terser is pinned by OpenNext. Fail before deployment if
// source maps appear in the public asset directory, regardless of minifier.
// This is an artifact check, not a substitute for a patched dependency.
import { lstatSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { brotliDecompressSync, gunzipSync } from "node:zlib";

const frontend = fileURLToPath(new URL("../frontend/", import.meta.url));
const { parseConfigFileTextToJson } = createRequire(join(frontend, "package.json"))("typescript");
const limits = { maxOutputLength: 32 * 1024 * 1024 };

function hasSourceMap(name, data) {
  const file = name.replace(/\.(gz|br)$/i, "");
  if (/\.(map|gz|br)$/i.test(file)) return true;
  if (/\.gz$/i.test(name)) data = gunzipSync(data, limits);
  if (/\.br$/i.test(name)) data = brotliDecompressSync(data, limits);

  const text = data.toString("utf8").trimStart();
  if (/(?:\/\/[#@]|\/\*[#@])\s*sourceMappingURL\s*=/i.test(text)) return true;
  if (file === "_headers" && /^\s*(?:X-)?SourceMap\s*:/im.test(text)) return true;
  if (text.startsWith("{")) {
    try {
      const map = JSON.parse(text);
      return map.version === 3 && (Array.isArray(map.sections) ||
        (Array.isArray(map.sources) && typeof map.mappings === "string"));
    } catch {
      // Assets starting with "{" are not necessarily JSON.
    }
  }
  return false;
}

export function verifyWorkerAssets(root = frontend) {
  const config = join(root, "wrangler.jsonc");
  const { config: parsed, error } = parseConfigFileTextToJson(config, readFileSync(config, "utf8"));
  if (error || parsed?.assets?.directory !== ".open-next/assets") {
    throw new Error("Review the Worker asset directory before publishing");
  }
  const dir = join(realpathSync(root), parsed.assets.directory);
  if (realpathSync(dir) !== dir) throw new Error("Unexpected Worker asset directory link");
  let count = 0;
  let scripts = 0;
  let hasAppChunk = false;
  const chunks = join(dir, "_next/static/chunks") + sep;
  function scan(folder) {
    for (const name of readdirSync(folder)) {
      const path = join(folder, name);
      const stat = lstatSync(path);
      if (stat.isDirectory()) {
        scan(path);
        continue;
      }
      if (!stat.isFile()) throw new Error("Non-regular public asset");
      if (stat.size > limits.maxOutputLength) throw new Error("Oversize public asset");
      if (hasSourceMap(name, readFileSync(path))) {
        throw new Error("Source map found in public Worker assets");
      }
      count++;
      if (/\.m?js$/i.test(name)) {
        scripts++;
        if (path.startsWith(chunks) && stat.size > 0) hasAppChunk = true;
      }
    }
  }
  scan(dir);
  if (!hasAppChunk) throw new Error("Worker output has no Next.js application chunks");
  return { count, scripts };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { count, scripts } = verifyWorkerAssets();
  console.log("Verified %d public Worker assets (%d scripts), no source maps.", count, scripts);
}
