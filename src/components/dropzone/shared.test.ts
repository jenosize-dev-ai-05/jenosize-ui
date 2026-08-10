import { describe, expect, it } from "vitest";

import { bucketFiles, fileExtension, fileGlyphSource, fileTone, formatFileSize, invalidAcceptEntries, isFileTypeAccepted, toUploadFile } from "./shared";

/** A `File` with a chosen size — jsdom computes `size` from the parts, so a byte count that big
 *  would mean allocating it. `Object.defineProperty` is the only way to state one cheaply.
 *
 *  NOTE: never put the returned `File` in an `it.each` TABLE. Vitest formats each row into the test
 *  title, and walking a jsdom `File` there dies with
 *  `Dynamic access of "import.meta.env" is not supported` — a suite-level failure that collects zero
 *  tests and names no cause. Tables below carry scalars and build the file inside the callback. */
function file(name: string, { size = 1024, type = "" } = {}): File {
  const f = new File([""], name, { type });
  Object.defineProperty(f, "size", { value: size });
  return f;
}

describe("formatFileSize", () => {
  it.each([
    // #1 — zero is zero BYTES; the reference prints "0 KB"
    [0, "0 B"],
    [1, "1 B"],
    [999, "999 B"],
    // #3 — no decimal below MB
    [1024, "1 KB"],
    [720_896, "704 KB"],
    // #2 — rounds, does not truncate. The reference prints "1 MB" for this exact number.
    [1_992_294, "1.9 MB"],
    [1_048_576, "1 MB"],
    [5_368_709_120, "5 GB"],
  ])("formats %i as %s", (bytes, expected) => {
    expect(formatFileSize(bytes)).toBe(expected);
  });

  // #4 — the reference returns "NaN undefined" for all three
  it.each([[-1], [NaN], [Infinity]])("returns 0 B for the degenerate input %p", (bytes) => {
    expect(formatFileSize(bytes)).toBe("0 B");
  });

  it("clamps to the largest suffix rather than running off the table", () => {
    expect(formatFileSize(Number.MAX_SAFE_INTEGER)).toMatch(/\bPB\b/);
  });
});

describe("isFileTypeAccepted", () => {
  // #5 — one row per grammar form, plus case-insensitivity in both directions
  it.each([
    ["report.pdf", "application/pdf", ".pdf", true],
    ["report.PDF", "application/pdf", ".pdf", true],
    ["report.pdf", "application/pdf", ".PDF", true],
    ["report.pdf", "application/pdf", ".doc", false],
    ["photo.png", "image/png", "image/*", true],
    ["photo.png", "IMAGE/PNG", "image/*", true],
    ["clip.mp4", "video/mp4", "image/*", false],
    ["report.pdf", "application/pdf", "application/pdf", true],
    ["report.pdf", "application/pdf", "application/msword", false],
    ["photo.png", "image/png", ".pdf,image/*", true],
  ])("matches %s (%s) against %s", (name, type, accept, expected) => {
    expect(isFileTypeAccepted(file(name, { type }), accept)).toBe(expected);
  });

  // #6
  it.each([[undefined], [""], [" ".repeat(3)], [" , "]])("accepts everything when accept is %p", (accept) => {
    expect(isFileTypeAccepted(file("anything.xyz"), accept)).toBe(true);
  });
});

describe("invalidAcceptEntries", () => {
  it("names the entries that can never match — a bare extension with no dot is the common one", () => {
    expect(invalidAcceptEntries("pdf, .doc, image/*")).toEqual(["pdf"]);
  });

  it("is empty for a well-formed grammar", () => {
    expect(invalidAcceptEntries(".pdf,image/*,application/msword")).toEqual([]);
  });
});

describe("bucketFiles", () => {
  // #7 — the ordering test. An oversized .exe against accept=".pdf" fails BOTH rules; it must
  //      report as "size", which is what the reference does and what the user can act on.
  it("checks size BEFORE type", () => {
    const big = file("virus.exe", { size: 5000 });
    const { accepted, rejections } = bucketFiles([big], { accept: ".pdf", maxSize: 1000 });

    expect(accepted).toEqual([]);
    expect(rejections).toEqual([{ file: big, reason: "size" }]);
  });

  // #8
  it("accepts exactly one under multiple:false and rejects the rest as count", () => {
    const files = [file("a.pdf"), file("b.pdf"), file("c.pdf")];
    const { accepted, rejections } = bucketFiles(files, { multiple: false });

    expect(accepted).toEqual([files[0]]);
    expect(rejections.map((r) => r.reason)).toEqual(["count", "count"]);
  });

  // #9 — maxFiles bounds the LIST, not one drop
  it.each([
    [0, 4, 2, 2, 0],
    [3, 4, 2, 1, 1],
    [4, 4, 2, 0, 2],
    [9, 4, 2, 0, 2],
  ])("with %i held and maxFiles %i, dropping %i accepts %i and rejects %i", (existingCount, maxFiles, dropped, expectAccepted, expectRejected) => {
    const files = Array.from({ length: dropped }, (_, i) => file(`f${i}.pdf`));
    const { accepted, rejections } = bucketFiles(files, { maxFiles, existingCount });

    expect(accepted).toHaveLength(expectAccepted);
    expect(rejections).toHaveLength(expectRejected);
    expect(rejections.every((r) => r.reason === "count")).toBe(true);
  });

  // #10 — the one that actually bites: no file may be counted against two rules
  it("reports every rejected file exactly once, with exactly one reason", () => {
    const files = [
      file("ok.pdf", { size: 10, type: "application/pdf" }),
      file("huge.pdf", { size: 9999, type: "application/pdf" }),
      file("wrong.exe", { size: 10, type: "application/x-msdownload" }),
      file("extra.pdf", { size: 10, type: "application/pdf" }),
    ];
    const { accepted, rejections } = bucketFiles(files, { accept: ".pdf", maxSize: 100, maxFiles: 1 });

    const seen = rejections.map((r) => r.file);
    expect(new Set(seen).size).toBe(seen.length);
    expect(new Set([...accepted, ...seen]).size).toBe(files.length);
  });

  it("routes a mixed drop to the right reason per file", () => {
    const files = [
      file("ok.pdf", { size: 10, type: "application/pdf" }),
      file("huge.pdf", { size: 9999, type: "application/pdf" }),
      file("wrong.exe", { size: 10, type: "application/x-msdownload" }),
    ];
    const { accepted, rejections } = bucketFiles(files, { accept: ".pdf", maxSize: 100 });

    expect(accepted).toEqual([files[0]]);
    expect(rejections).toEqual([
      { file: files[1], reason: "size" },
      { file: files[2], reason: "type" },
    ]);
  });

  // #11
  it("returns two empty arrays for an empty drop", () => {
    expect(bucketFiles([], { accept: ".pdf", maxFiles: 2 })).toEqual({ accepted: [], rejections: [] });
    expect(bucketFiles([])).toEqual({ accepted: [], rejections: [] });
  });

  it("accepts everything with no rules at all", () => {
    const files = [file("a.exe"), file("b.zip", { size: 10_000_000 })];
    expect(bucketFiles(files).accepted).toEqual(files);
  });
});

describe("toUploadFile", () => {
  // #12
  it("gives two files with the SAME name distinct ids", () => {
    const a = toUploadFile(file("report.pdf"));
    const b = toUploadFile(file("report.pdf"));
    expect(a.id).not.toBe(b.id);
  });

  // #13
  it("starts a file at uploading / 0%", () => {
    const row = toUploadFile(file("report.pdf", { size: 2048, type: "application/pdf" }));
    expect(row).toMatchObject({ name: "report.pdf", size: 2048, status: "uploading", progress: 0, type: "application/pdf" });
  });

  it("leaves `type` undefined rather than empty when the platform gives none", () => {
    expect(toUploadFile(file("mystery")).type).toBeUndefined();
  });
});

describe("fileExtension", () => {
  // #14
  it.each([
    ["report.PDF", "pdf"],
    ["application/pdf", "pdf"],
    ["image/svg+xml", "svg"],
    ["pdf", "pdf"],
    ["archive.tar.gz", "gz"],
    ["", ""],
    ["mystery", "mystery"],
    ["noext.", ""],
    [".env", ""],
    ["application/octet-stream", ""],
    // A VENDOR subtree is not an extension. Reading it literally is what printed a "VND." chip on
    // every Office file — `application/vnd.ms-excel` is exactly what a browser reports for an .xlsx.
    ["application/vnd.ms-excel", ""],
    ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", ""],
  ])("reads %s as %s", (input, expected) => {
    expect(fileExtension(input)).toBe(expected);
  });
});

describe("fileGlyphSource", () => {
  it("prefers the MIME when it names a type a reader recognises", () => {
    expect(fileGlyphSource({ name: "report.bin", type: "application/pdf" })).toBe("application/pdf");
  });

  it("falls back to the NAME when the MIME is a vendor subtree", () => {
    expect(fileGlyphSource({ name: "q3-forecast.xlsx", type: "application/vnd.ms-excel" })).toBe("q3-forecast.xlsx");
    expect(fileTone(fileGlyphSource({ name: "q3-forecast.xlsx", type: "application/vnd.ms-excel" }))).toBe("success");
  });

  it("falls back to the NAME when there is no type at all", () => {
    expect(fileGlyphSource({ name: "report.pdf" })).toBe("report.pdf");
  });
});

describe("fileTone", () => {
  // #15
  it.each([
    ["report.pdf", "error"],
    ["application/pdf", "error"],
    ["notes.docx", "info"],
    ["budget.xlsx", "success"],
    ["photo.png", "brand"],
    ["image/png", "brand"],
    ["bundle.zip", "warning"],
    ["installer.exe", "neutral"],
    [undefined, "neutral"],
    ["", "neutral"],
  ])("tones %p as %s", (input, expected) => {
    expect(fileTone(input)).toBe(expected);
  });
});
