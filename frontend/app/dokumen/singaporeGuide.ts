import { SG_DOCS } from "../../../convex/_seeds/documents/sg";
import type { SeedCountryDocs } from "../../../convex/_seeds/documents/types";

// Public framing only. Never write these labels back to checklist flags.
const labels = new Map([
  ["sg-employment-pass", "Syarat dasar EP"],
  ["sg-cocsa-points", "Jika tidak dikecualikan"],
  ["sg-degree", "Jika memakai poin C2"],
  ["sg-medical-check", "Jika diminta dalam IPA"],
]);

export const pendingNotice =
  "Panduan Employment Pass Singapura belum terverifikasi. Rincian EP belum ditampilkan. Periksa ketentuan terbaru di situs resmi Ministry of Manpower Singapura.";

// Convex can return object keys in a different order. Array order matters.
function content(value: unknown) {
  return JSON.stringify(value, (_, v) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(Object.keys(v).sort().map((key) => [key, v[key]]))
      : v,
  );
}

export function singaporeGuide(guide: SeedCountryDocs & { isSystem?: boolean }) {
  if (guide.country !== "SG") return null;
  const { country, countryLabel, flag, description, documents, sources, lastVerified } = guide;
  // The previous template has the same date and IDs. Compare actual content.
  // The seed is a reference for comparison, never a fallback for a live row.
  const system = guide.isSystem === true && countryLabel === SG_DOCS.countryLabel;
  const reviewed = system &&
    content({ country, countryLabel, flag, description, documents, sources, lastVerified }) ===
    content(SG_DOCS);

  if (!reviewed) {
    // Keep only unchanged, unambiguous checklist entries. Do not pair new
    // labels, source links, or an Article with old or mixed EP guidance.
    const seen = new Set<string>();
    const duplicates = new Set<string>();
    for (const doc of documents) {
      if (seen.has(doc.id)) duplicates.add(doc.id);
      seen.add(doc.id);
    }
    const safe = documents.filter((doc) =>
      system && !labels.has(doc.id) && !duplicates.has(doc.id) &&
      SG_DOCS.documents.some((expected) => expected.id === doc.id && content(doc) === content(expected)),
    );
    return { reviewed, documents: safe, counts: [], labels: new Map<string, string>() };
  }

  const basic = documents.filter((doc) => doc.id === "sg-employment-pass").length;
  const conditional = documents.filter((doc) => labels.has(doc.id)).length - basic;
  const other = documents.filter((doc) => !labels.has(doc.id));
  const counts = [
    { label: "Syarat dasar EP", count: basic },
    { label: "Bersyarat", count: conditional },
    { label: "Wajib di ceklis", count: other.filter((doc) => doc.required).length },
    { label: "Tambahan", count: other.filter((doc) => !doc.required).length },
  ];
  return { reviewed, documents, counts, labels };
}
