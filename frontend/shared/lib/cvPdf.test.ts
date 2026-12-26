import { jsPDF } from "jspdf";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { describe, expect, it, vi } from "vitest";
import { extractCv, extractPdfText, rasterizePdfPages } from "./cvExtract";
import { MAX_DOC_BYTES } from "./imageConvert";

// Observe the loading task while keeping the installed parser and worker.
vi.mock("pdfjs-dist/legacy/build/pdf.mjs", async (importOriginal) => {
  const api = await importOriginal<typeof import("pdfjs-dist/legacy/build/pdf.mjs")>();
  return { ...api, getDocument: vi.fn(api.getDocument) };
});

function fixture(pages: number, text = "") {
  const pdf = new jsPDF();
  for (let i = 1; i <= pages; i++) {
    if (i > 1) pdf.addPage();
    if (text) pdf.text(text, 15, 15, { maxWidth: 165 });
  }
  return new File([pdf.output("arraybuffer")], "cv.pdf", { type: "application/pdf" });
}

function expectReleased() {
  const task = vi.mocked(getDocument).mock.results.at(-1);
  expect(task?.type).toBe("return");
  expect(task?.value.destroyed).toBe(true);
}

describe("PDF import shared by CV and chat", () => {
  it("passes only local bytes and fixed resources to the display API", async () => {
    const result = await extractCv(fixture(1, "CareerPack 2026 " + "Software engineer ".repeat(15)));
    expect(result).toMatchObject({ kind: "text", verdict: "good", pageCount: 1 });
    expect(result.text).toContain("CareerPack 2026");
    expect(getDocument).toHaveBeenLastCalledWith({
      data: expect.any(ArrayBuffer),
      standardFontDataUrl: "/standard_fonts/",
      cMapUrl: "/cmaps/",
      cMapPacked: true,
      enableXfa: false,
    });
    expectReleased();
  });

  it("limits text extraction to 30 pages and leaves scans for explicit OCR", async () => {
    const progress = vi.fn();
    const result = await extractCv(fixture(31), progress);
    expect(result).toMatchObject({ kind: "text", pageCount: 30, verdict: "thin", text: "" });
    expect(result.pages).toBeUndefined();
    expect(progress).toHaveBeenCalledTimes(30);
    expect(progress).toHaveBeenLastCalledWith(30, 30);
    expectReleased();
  });

  it("releases the worker on invalid data and can read the next document", async () => {
    const invalid = new File(["invalid"], "invalid.pdf");
    await expect(extractPdfText(invalid)).rejects.toMatchObject({ name: "InvalidPDFException" });
    expectReleased();
    await expect(extractPdfText(fixture(1))).resolves.toBe("");
    expectReleased();
  });

  it("releases the worker if the OCR consumer stops", async () => {
    await expect(rasterizePdfPages(fixture(4), (page, total) => {
      expect([page, total]).toEqual([1, 3]);
      throw new Error("Stopped by test");
    })).rejects.toThrow("Stopped by test");
    expectReleased();
  });

  it.each([0, MAX_DOC_BYTES + 1])("rejects %i bytes before reading or opening a worker", async (size) => {
    const file = new File([], "cv.pdf");
    Object.defineProperty(file, "size", { value: size });
    const read = vi.spyOn(file, "arrayBuffer");
    const before = vi.mocked(getDocument).mock.calls.length;
    await expect(extractCv(file)).rejects.toThrow(size ? /50 MB/ : /kosong/);
    await expect(rasterizePdfPages(file)).rejects.toThrow(size ? /50 MB/ : /kosong/);
    expect(read).not.toHaveBeenCalled();
    expect(getDocument).toHaveBeenCalledTimes(before);
  });
});
