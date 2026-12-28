import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { DOCUMENT_SEED_BY_COUNTRY } from "../../../convex/_seeds/documents";
import { SG_DOCS } from "../../../convex/_seeds/documents/sg";
import { singaporeGuide } from "./singaporeGuide";

const guide = () => ({ ...structuredClone(SG_DOCS), isSystem: true });

describe("Singapore public guide", () => {
  it("scopes four labels to the reviewed copy and counts every checklist item once", () => {
    const row = guide();
    const original = structuredClone(row);
    // Review labels again when changing the SG seed, including its sources.
    expect(createHash("sha256").update(JSON.stringify(SG_DOCS)).digest("hex")).toBe(
      "ef8ddf0bc157250d4dbc471128c773f6b50cf64f88df3d9170c4fd6c39f3b3f1",
    );
    const display = singaporeGuide(row)!;
    expect(display.reviewed).toBe(true);
    expect([...display.labels]).toEqual([
      ["sg-employment-pass", "Syarat dasar EP"],
      ["sg-cocsa-points", "Jika tidak dikecualikan"],
      ["sg-degree", "Jika memakai poin C2"],
      ["sg-medical-check", "Jika diminta dalam IPA"],
    ]);
    expect(display.counts.map(({ count }) => count)).toEqual([1, 3, 5, 1]);
    expect(display.documents).toEqual(original.documents);
    expect(row.documents[0].description.split("\n\n")).toHaveLength(2);
    expect(row.documents.filter((d) => d.required)).toHaveLength(9);
    expect(row).toEqual(original);
  });

  it("compares values independently of object key order", () => {
    const row = guide();
    row.documents = row.documents.map(({ id, ...rest }) => ({ ...rest, id }));
    expect(singaporeGuide(row)?.reviewed).toBe(true);
  });

  it("leaves all other countries outside the SG rules", () => {
    const others = DOCUMENT_SEED_BY_COUNTRY.filter((row) => row.country !== "SG");
    expect(others).toHaveLength(14);
    for (const row of others) expect(singaporeGuide(row)).toBeNull();
    expect(singaporeGuide({ ...guide(), country: "JP" })).toBeNull();
  });

  it("withholds stale or mixed EP facts even with the same IDs, flags and date", () => {
    for (const index of [0, 1, 2, 4]) {
      const row = guide();
      row.documents[index].description = "old";
      const display = singaporeGuide(row)!;
      expect(display.reviewed).toBe(false);
      expect(display.labels.size).toBe(0);
      expect(display.counts).toEqual([]);
      expect(display.documents.map((d) => d.id)).toEqual([
        "sg-passport", "sg-fin", "sg-resume-english", "sg-cpf", "sg-tax", "sg-employment-contract",
      ]);
    }
  });

  it("does not trust custom or incomplete templates or duplicate IDs", () => {
    const row = guide();
    expect(singaporeGuide({ ...row, isSystem: false })?.documents).toHaveLength(0);
    expect(singaporeGuide({ ...row, isSystem: undefined })?.reviewed).toBe(false);
    expect(singaporeGuide({ ...row, sources: [] })?.reviewed).toBe(false);
    expect(singaporeGuide({ ...row, description: "old" })?.reviewed).toBe(false);
    expect(singaporeGuide({ ...row, documents: row.documents.slice(1) })?.reviewed).toBe(false);
    row.documents.push(row.documents[3]);
    const duplicate = singaporeGuide(row)!;
    expect(duplicate.reviewed).toBe(false);
    expect(duplicate.documents.some((doc) => doc.id === "sg-passport")).toBe(false);
  });
});
