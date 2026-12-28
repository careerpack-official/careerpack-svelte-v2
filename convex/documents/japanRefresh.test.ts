import { it, expect } from "vitest";
import { convexTest } from "convex-test";
import schema from "../schema";
import { api, internal } from "../_generated/api";
import { JP_DOCS } from "../_seeds/documents/jp";
import { KR_DOCS } from "../_seeds/documents/kr";
import type { Id } from "../_generated/dataModel";

declare global {
  interface ImportMeta {
    glob(
      pattern: string,
    ): Record<string, () => Promise<Record<string, unknown>>>;
  }
}

// convex-test module graph: recursive glob misses this test's own dir, so add
// an explicit same-dir glob remapped to the `../documents/` root shape.
const recursive = import.meta.glob("../**/*.{ts,js}");
const sameDir = Object.fromEntries(
  Object.entries(import.meta.glob("./*.{ts,js}")).map(([path, mod]) => [
    path.replace(/^\.\//, "../documents/"),
    mod,
  ]),
);
const modules = Object.fromEntries(
  Object.entries({ ...recursive, ...sameDir }).filter(
    ([path]) => !path.endsWith(".d.ts") && !/\.(test|spec|config)\./.test(path),
  ),
);

// Inferred from `setup`, not `convexTest` directly — the bare
// `ReturnType<typeof convexTest>` drops the schema generic, and every
// `ctx.db.query("documentChecklists")` below then falls back to SystemIndexes.
function setup() {
  return convexTest(schema, modules);
}

type Tester = ReturnType<typeof setup>;

async function insertUser(t: Tester): Promise<Id<"users">> {
  return t.run((ctx) => ctx.db.insert("users", { email: "doc@x.com" }));
}

const identity = (userId: Id<"users">) => ({ subject: `${userId}|session` });

/** The static Indonesian baseline the frontend seeds on first mount. */
const BASELINE = [
  {
    id: "doc-1",
    name: "KTP",
    category: "local",
    subcategory: "identity",
    required: true,
  },
  {
    id: "doc-10",
    name: "Paspor",
    category: "international",
    subcategory: "travel",
    required: true,
  },
];

async function readChecklist(t: Tester, userId: Id<"users">) {
  const row = await t.run((ctx) =>
    ctx.db
      .query("documentChecklists")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .first(),
  );
  if (!row) throw new Error("checklist missing");
  return row;
}

const refresh = internal.admin.mutations.refreshJapanMaster;
const old: typeof JP_DOCS = {
  country: "JP",
  countryLabel: "Jepang",
  flag: "🇯🇵",
  description:
    "Dokumen untuk Specified Skilled Worker (SSW), Technical Intern (TITP — bertahap digantikan skema baru Ikusei Shuro mulai ±2027), atau Engineer/Specialist visa.",
  documents: [
    {
      id: "jp-ssw-cert",
      title: "Sertifikat SSW (lulus ujian keterampilan sektor)",
      description:
        "Lulus JFT-Basic atau JLPT N4 (bahasa) + Skill Specific Test bidang yang relevan — ujian keterampilan diselenggarakan per-sektor (konstruksi, caregiving, F&B, dll), bukan oleh JLPT.",
      category: "qualification",
      required: true,
      issuingAuthority:
        "SSW Portal (Kementerian Kehakiman Jepang) / badan uji per-sektor",
    },
    {
      id: "jp-jlpt-n4",
      title: "JLPT N4 atau JFT-Basic (setara)",
      description:
        "Sertifikat kemampuan bahasa Jepang minimum N4/JFT-Basic (A2). N3+ disarankan untuk Engineer visa.",
      category: "language",
      required: true,
      issuingAuthority: "JEES (JLPT) / Japan Foundation (JFT-Basic)",
      validityYears: 5,
    },
    {
      id: "jp-cert-of-eligibility",
      title: "Certificate of Eligibility (COE / 在留資格認定証明書)",
      description:
        "Diajukan sponsor di Jepang ke Imigrasi Jepang. WAJIB sebelum apply visa.",
      category: "visa",
      required: true,
      issuingAuthority: "Imigrasi Jepang",
      validityYears: 1,
    },
    {
      id: "jp-passport",
      title: "Paspor (validitas min 18 bulan)",
      description:
        "Paspor RI dengan masa berlaku lebih lama dari durasi kontrak kerja.",
      category: "travel",
      required: true,
      issuingAuthority: "Imigrasi RI",
    },
    {
      id: "jp-work-visa",
      title: "Visa Kerja (engineering / specialist / SSW)",
      description:
        "Tempel di paspor setelah COE keluar. Diajukan ke Kedutaan Jepang.",
      category: "visa",
      required: true,
      issuingAuthority: "Kedutaan Jepang",
    },
    {
      id: "jp-ijazah-eng",
      title: "Ijazah & Transkrip (English)",
      description:
        "Terjemahan resmi ijazah S1 untuk Engineer visa. Min 12 thn pendidikan / S1 STEM.",
      category: "education",
      required: true,
    },
    {
      id: "jp-medical-check",
      title: "Medical Check-up",
      description:
        "Pemeriksaan kesehatan dari rumah sakit yang direkomendasikan kedutaan.",
      category: "health",
      required: true,
    },
    {
      id: "jp-employment-contract",
      title: "Kontrak Kerja (雇用契約書)",
      description:
        "Kontrak resmi dari sponsor Jepang. Dasar pengajuan visa + COE.",
      category: "employment",
      required: true,
    },
    {
      id: "jp-resume-japanese",
      title: "Rirekisho (履歴書) + Shokumukeirekisho (職務経歴書)",
      description:
        "CV format Jepang. Format ketat — foto, hanko/cap nama, urut waktu mundur.",
      category: "career",
      required: true,
    },
    {
      id: "jp-skck-legalized",
      title: "SKCK Legalisir Kedutaan Jepang",
      description:
        "SKCK dari POLRI + apostille/legalisir Kemenlu + Kedutaan Jepang.",
      category: "legal",
      required: true,
      issuingAuthority: "POLRI + Kemlu RI + Kedutaan Jepang",
      validityYears: 1,
    },
    {
      id: "jp-bank-statement",
      title: "Rekening Koran (jika self-funded)",
      description:
        "Bukti dana minimal 1.5 juta JPY setara. Hanya untuk student / visa mandiri.",
      category: "financial",
      required: false,
    },
  ],
  sources: [
    {
      label: "Support Portal for SSW (ISA — Kementerian Kehakiman Jepang)",
      url: "https://www.ssw.go.jp/en/",
    },
    {
      label: "Immigration Services Agency of Japan (COE / visa)",
      url: "https://www.isa.go.jp/en/index.html",
    },
    { label: "JLPT resmi (JEES)", url: "https://www.jlpt.jp/e/" },
    {
      label: "JITCO — Technical Intern / Ikusei Shuro",
      url: "https://www.jitco.or.jp/en/",
    },
  ],
  lastVerified: "2026-08-31",
};

it("preserves JP invariants and seven untouched documents", () => {
  const key = ({
    id,
    required,
    category,
    subcategory,
  }: (typeof JP_DOCS.documents)[number]) => [
    id,
    required,
    category,
    subcategory,
  ];
  expect(old.documents.length).toBe(11);
  expect(JP_DOCS.documents.map(key)).toEqual(old.documents.map(key));
  expect(JP_DOCS.documents.slice(4)).toEqual(old.documents.slice(4));
  expect(JP_DOCS.lastVerified).toBe(old.lastVerified);
});
it("reimports corrected JP template retaining all personal fields", async () => {
  const t = setup(),
    uid = await insertUser(t),
    as = t.withIdentity(identity(uid)),
    m = api.documents.mutations;
  const id = await t.run((ctx) =>
    ctx.db.insert("documentTemplates", { ...old, isSystem: true }),
  );
  await as.mutation(m.seedDocumentChecklist, {
    type: "combined",
    template: BASELINE,
  });
  await as.mutation(m.instantiateFromTemplate, { country: "JP" });
  const initial = await readChecklist(t, uid);
  expect(initial.documents.length).toBe(13);
  for (const [i, d] of initial.documents.entries())
    await as.mutation(m.updateDocumentStatus, {
      documentId: d.id,
      completed: i % 2 === 0,
      notes: "fixture-" + i,
      expiryDate: "2030-02-01",
    });
  const before = await readChecklist(t, uid);
  expect(before.progress).toBe(54);
  const dry = await t.mutation(refresh, { dryRun: true });
  expect(dry).toMatchObject({
    writes: 0,
    count: 11,
    changedIds: [
      "jp-ssw-cert",
      "jp-jlpt-n4",
      "jp-cert-of-eligibility",
      "jp-passport",
    ],
  });
  expect(await t.mutation(refresh, { dryRun: true })).toEqual(dry);
  const apply = { dryRun: false, expectedRowHash: dry.rowHash };
  expect(await t.mutation(refresh, apply)).toMatchObject({
    ...dry,
    dryRun: false,
    writes: 1,
  });
  expect(await t.mutation(refresh, apply)).toMatchObject({
    writes: 0,
    before: dry.after,
    changedIds: [],
  });
  const actual = await t.run((ctx) => ctx.db.get(id));
  expect(actual).toEqual({
    ...JP_DOCS,
    isSystem: true,
    _id: id,
    _creationTime: actual?._creationTime,
  });
  expect(await readChecklist(t, uid)).toEqual(before);
  const snapshot = (row: typeof before) =>
    row.documents.map(
      ({
        id,
        completed,
        notes,
        expiryDate,
        required,
        category,
        subcategory,
      }) => [id, completed, notes, expiryDate, required, category, subcategory],
    );
  for (let i = 0; i < 2; i++) {
    await as.mutation(m.instantiateFromTemplate, { country: "JP" });
    const after = await readChecklist(t, uid);
    expect(after.progress).toBe(before.progress);
    expect(snapshot(after)).toEqual(snapshot(before));
    expect(after.documents.find((d) => d.id === "jp-passport")?.name).toBe(
      JP_DOCS.documents[3].title,
    );
  }
});
it.each([
  "missing",
  "duplicate",
  "custom",
  "missing id",
  "duplicate id",
  "flag",
  "category",
  "other doc",
  "metadata",
  "mixed",
  "wrong receipt",
  "no receipt",
  "replaced",
])("aborts without changing rows on %s", async (mode) => {
  const t = setup();
  const jp = { ...structuredClone(old), isSystem: true };
  const id = await t.run((ctx) => ctx.db.insert("documentTemplates", jp));
  await t.run((ctx) =>
    ctx.db.insert("documentTemplates", { ...KR_DOCS, isSystem: true }),
  );
  const dry = await t.mutation(refresh, { dryRun: true });
  if (mode === "missing id") jp.documents.pop();
  if (mode === "duplicate id") jp.documents[1].id = jp.documents[0].id;
  if (mode === "flag") jp.documents[0].required = !jp.documents[0].required;
  if (mode === "category") jp.documents[0].category = "other";
  if (mode === "other doc") jp.documents[7].title = "drift";
  if (mode === "metadata") jp.lastVerified = "2027-01-01";
  if (mode === "mixed") jp.documents[1] = JP_DOCS.documents[1];
  if (mode === "custom") jp.isSystem = false;
  await t.run(async (ctx) => {
    await ctx.db.patch(id, jp);
    if (mode === "missing" || mode === "replaced") await ctx.db.delete(id);
    if (mode === "duplicate" || mode === "replaced")
      await ctx.db.insert("documentTemplates", jp);
  });
  const read = () =>
    t.run((ctx) => ctx.db.query("documentTemplates").collect());
  const before = await read();
  const expectedRowHash =
    mode === "wrong receipt"
      ? "bad"
      : mode === "no receipt"
        ? undefined
        : dry.rowHash;
  await expect(
    t.mutation(refresh, { dryRun: false, expectedRowHash }),
  ).rejects.toThrow();
  expect(await read()).toEqual(before);
});
