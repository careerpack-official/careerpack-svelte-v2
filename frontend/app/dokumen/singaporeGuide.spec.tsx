import { JP_DOCS } from "../../../convex/_seeds/documents/jp";
import { KR_DOCS } from "../../../convex/_seeds/documents/kr";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import { SG_DOCS } from "../../../convex/_seeds/documents/sg";
import CountryGuidePage, { generateMetadata } from "./[slug]/page";
import DokumenIndexPage from "./page";
import { pendingNotice } from "./singaporeGuide";

const { query, list } = vi.hoisted(() => ({ query: vi.fn(), list: vi.fn() }));
vi.mock("@/shared/lib/publicContentQuery", () => ({
  publicContentQuery: query,
  publicContentList: list,
}));
vi.mock("@/shared/components/layout/MarketingHeader", () => ({ MarketingHeader: () => null }));
vi.mock("@/shared/components/layout/MarketingFooter", () => ({ MarketingFooter: () => null }));

const params = Promise.resolve({ slug: "singapura" });
const row = () => ({ ...structuredClone(SG_DOCS), isSystem: true, slug: "singapura" });
beforeEach(() => {
  query.mockReset();
  list.mockReset();
});

it("shows the EP stages and three conditions without counting them as blanket requirements", async () => {
  query.mockResolvedValue(row());
  const html = renderToStaticMarkup(await CountryGuidePage({ params }));
  expect(html).toContain(">Kelayakan EP<");
  expect(html).toContain(">Permohonan, IPA, dan mulai bekerja<");
  for (const label of ["Jika tidak dikecualikan", "Jika memakai poin C2", "Jika diminta dalam IPA"]) {
    expect(html).toContain(`>${label}<`);
  }
  expect(html.match(/Wajib<\/div>/g)).toHaveLength(5);
  expect(html).toContain(">Bersyarat</dt>");
  expect(html).not.toContain("9 wajib");
  expect(html).not.toContain(pendingNotice);
  expect((await generateMetadata({ params })).description).toBe(SG_DOCS.description);
});

it("does not present an old row as updated on the page or in metadata", async () => {
  const old = row();
  old.documents[0].description = "S$5.000 / S$5.500";
  query.mockResolvedValue(old);
  const html = renderToStaticMarkup(await CountryGuidePage({ params }));
  const meta = await generateMetadata({ params });
  expect(html).toContain(pendingNotice);
  expect(html).toContain(old.documents[3].title);
  expect(html).not.toMatch(/S\$5\.000|Jika memakai poin C2|26 Desember 2026|"@type":"Article"/);
  expect(meta.robots).toEqual({ index: false, follow: true });
  expect(meta.description).toBe(pendingNotice);
  expect(meta.openGraph?.description).toBe(pendingNotice);
});

it("uses only totals on the SG card because the summary lacks document IDs", async () => {
  list.mockResolvedValue([{
    slug: "singapura", country: "SG", countryLabel: "Singapura", flag: "🇸🇬",
    description: "unverified summary", documentCount: 10, requiredCount: 9,
  }]);
  const html = renderToStaticMarkup(await DokumenIndexPage());
  expect(html).toContain("10 dokumen");
  expect(html).toContain("Sesuai jenis izin");
  expect(html).not.toMatch(/9 wajib|unverified summary/);
  expect(query).not.toHaveBeenCalled();
});

it("keeps Japan conditional and Korea unchanged on the mixed public index and detail pages", async () => {
  const jp = { ...JP_DOCS, slug: "jepang", isSystem: true };
  const kr = { ...KR_DOCS, slug: "korea-selatan", isSystem: true };
  list.mockResolvedValue([row(), jp, kr].map((d) => ({
    ...d, documentCount: d.documents.length,
    requiredCount: d.documents.filter((doc) => doc.required).length,
  })));
  const index = renderToStaticMarkup(await DokumenIndexPage());
  expect(index).toContain("Sesuai jalur visa");
  expect(index).toContain("Sesuai jenis izin");
  expect(index).toContain(kr.documents.filter((doc) => doc.required).length + " wajib");
  for (const data of [jp, kr]) {
    query.mockResolvedValue(data);
    const html = renderToStaticMarkup(await CountryGuidePage({
      params: Promise.resolve({ slug: data.slug }),
    }));
    if (data.country === "JP") {
      expect(html.match(/Cek persyaratan jalur/g)).toHaveLength(11);
      expect(html).toContain("Tanggal verifikasi template sebelumnya");
      expect(html).toContain("Kelola ceklis pribadi Anda");
      expect(html).not.toMatch(/>Wajib<|[0-9] wajib/);
    } else {
      expect(html).toContain(">Wajib<");
      expect(html).not.toContain("Cek persyaratan jalur");
    }
    expect(html).not.toMatch(/Jika memakai poin C2|Syarat dasar EP/);
  }
});
