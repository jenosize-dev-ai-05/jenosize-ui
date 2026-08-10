import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { reduceUpload, splitBatchProgress, useUploads, type UploadContext, type UploadTransport } from "./use-uploads";

import type { UploadFile } from "./shared";

/* The upload state layer, asserted WITHOUT a wire.
 *
 * Every test below drives a fake transport, because the whole point of the seam is that the library
 * owns no network: if any of this needed an XHR to prove, the split would be in the wrong place. */

afterEach(cleanup);

const row = (over: Partial<UploadFile> = {}): UploadFile => ({
  id: "a",
  name: "report.pdf",
  size: 1000,
  status: "uploading",
  progress: 10,
  ...over,
});

/* ── reduceUpload ──────────────────────────────────────────────────────────── */

describe("reduceUpload", () => {
  it("never lets progress touch status — 100% is not acceptance", () => {
    const [next] = reduceUpload([row()], "a", { type: "progress", percent: 100 });
    expect(next).toMatchObject({ status: "uploading", progress: 100 });
  });

  it("pins progress to 100 on complete, so a lengthComputable:false stream shows no stalled bar", () => {
    const [next] = reduceUpload([row({ progress: 0 })], "a", { type: "complete" });
    expect(next).toMatchObject({ status: "complete", progress: 100 });
  });

  it("clears the error on retry — a stale message under a moving bar is the classic bug", () => {
    const failed = row({ status: "failed", progress: 42, error: "Server said 500." });
    const [next] = reduceUpload([failed], "a", { type: "retry" });
    expect(next).toMatchObject({ status: "uploading", progress: 0, error: undefined });
  });

  it("keeps the reached progress on failure and shows the message instead", () => {
    const [next] = reduceUpload([row({ progress: 42 })], "a", { type: "failed", error: "Connection dropped." });
    expect(next).toMatchObject({ status: "failed", progress: 42, error: "Connection dropped." });
  });

  it("does not resurrect a failed row when a late progress event lands", () => {
    const failed = row({ status: "failed", progress: 42, error: "boom" });
    const [next] = reduceUpload([failed], "a", { type: "progress", percent: 80 });
    expect(next).toBe(failed);
  });

  it("clamps a transport that reports past its own track", () => {
    const [over] = reduceUpload([row()], "a", { type: "progress", percent: 103 });
    const [under] = reduceUpload([row()], "a", { type: "progress", percent: -5 });
    expect(over?.progress).toBe(100);
    expect(under?.progress).toBe(0);
  });

  it("returns the SAME array for an unknown id and for a repeated percent", () => {
    const rows = [row({ progress: 30 })];
    expect(reduceUpload(rows, "nope", { type: "complete" })).toBe(rows);
    expect(reduceUpload(rows, "a", { type: "progress", percent: 30 })).toBe(rows);
  });

  it("leaves every sibling row untouched", () => {
    const rows = [row({ id: "a" }), row({ id: "b" })];
    const next = reduceUpload(rows, "a", { type: "complete" });
    expect(next[1]).toBe(rows[1]);
  });
});

/* ── splitBatchProgress ────────────────────────────────────────────────────── */

describe("splitBatchProgress", () => {
  it("attributes one byte count by multipart write order", () => {
    // 150 of 300 bytes sent: the first part is done, the second half-way, the third untouched.
    expect(splitBatchProgress([100, 100, 100], 150)).toEqual([100, 50, 0]);
  });

  it("reads a zero-byte file as done — it has no bytes left to send", () => {
    expect(splitBatchProgress([0, 100], 0)).toEqual([100, 0]);
  });

  it("saturates rather than overflowing when loaded exceeds the total", () => {
    expect(splitBatchProgress([100, 100], 999)).toEqual([100, 100]);
  });

  it("weights by size, not by count", () => {
    // Half the BYTES is not half the FILES when one file is 9× the other.
    expect(splitBatchProgress([100, 900], 500)).toEqual([100, 44]);
  });
});

/* ── useUploads ────────────────────────────────────────────────────────────── */

const file = (name: string, size = 100) => new File([new Uint8Array(size)], name, { type: "application/pdf" });

/** A transport whose every request is resolved/rejected by hand, so ordering is asserted not raced. */
function deferredTransport() {
  const calls: { files: File[]; ctx: UploadContext; resolve: (v: readonly string[]) => void; reject: (e: unknown) => void }[] = [];
  const transport: UploadTransport<string> = (files, ctx) =>
    new Promise<readonly string[]>((resolve, reject) => {
      calls.push({ files, ctx, resolve, reject });
    });
  return { transport, calls };
}

describe("useUploads", () => {
  it("holds the queue at `concurrency` and drains it as requests settle", async () => {
    const { transport, calls } = deferredTransport();
    const { result } = renderHook(() => useUploads({ transport, concurrency: 2 }));

    act(() => result.current.add([file("a"), file("b"), file("c"), file("d")]));

    // All four are rows immediately — a queued file is `uploading` at 0%, because `UploadStatus`
    // deliberately has no fourth "queued" member.
    expect(result.current.files).toHaveLength(4);
    expect(result.current.activeCount).toBe(4);
    expect(calls).toHaveLength(2);

    await act(async () => calls[0]!.resolve(["url-a"]));
    expect(calls).toHaveLength(3);

    await act(async () => calls[1]!.resolve(["url-b"]));
    await act(async () => calls[2]!.resolve(["url-c"]));
    await act(async () => calls[3]!.resolve(["url-d"]));

    await waitFor(() => expect(result.current.activeCount).toBe(0));
    expect(result.current.files.every((r) => r.status === "complete")).toBe(true);
  });

  it("keys the transport's results by row id, in order", async () => {
    const { transport, calls } = deferredTransport();
    const { result } = renderHook(() => useUploads({ transport, concurrency: 4 }));

    act(() => result.current.add([file("a"), file("b")]));
    await act(async () => {
      calls[0]!.resolve(["url-a"]);
      calls[1]!.resolve(["url-b"]);
    });

    const [rowA, rowB] = result.current.files;
    expect(result.current.results.get(rowA!.id)).toBe("url-a");
    expect(result.current.results.get(rowB!.id)).toBe("url-b");
  });

  it("routes a transport's progress to its own row", async () => {
    const { transport, calls } = deferredTransport();
    const { result } = renderHook(() => useUploads({ transport }));

    act(() => result.current.add([file("a")]));
    act(() => calls[0]!.ctx.onProgress(40));

    expect(result.current.files[0]).toMatchObject({ status: "uploading", progress: 40 });
  });

  it("cancel aborts the request, drops the row, and leaves NO failed row behind", async () => {
    const { transport, calls } = deferredTransport();
    const { result } = renderHook(() => useUploads({ transport }));

    act(() => result.current.add([file("a")]));
    const aborted = vi.fn();
    calls[0]!.ctx.signal.addEventListener("abort", aborted);

    act(() => result.current.listProps.onCancel!(result.current.files[0]!));
    expect(aborted).toHaveBeenCalled();
    expect(result.current.files).toHaveLength(0);

    // The transport rejects LATER, as a real aborted request does. The row must not come back.
    await act(async () => calls[0]!.reject(new DOMException("Aborted", "AbortError")));
    expect(result.current.files).toHaveLength(0);
  });

  it("ignores a transport that RESOLVES after its row was cancelled", async () => {
    const { transport, calls } = deferredTransport();
    const { result } = renderHook(() => useUploads({ transport }));

    act(() => result.current.add([file("a")]));
    act(() => result.current.listProps.onCancel!(result.current.files[0]!));

    // The request had already succeeded on the wire — the response just lands late. Without the
    // aborted guard this writes a `results` entry for a row nobody can see.
    await act(async () => calls[0]!.resolve(["url-a"]));
    expect(result.current.results.size).toBe(0);
    expect(result.current.files).toHaveLength(0);
  });

  it("skips a cancelled row as the queue drains, and keeps going past it", async () => {
    const { transport, calls } = deferredTransport();
    const { result } = renderHook(() => useUploads({ transport, concurrency: 1 }));

    act(() => result.current.add([file("a"), file("b"), file("c")]));
    expect(calls).toHaveLength(1);

    // Cancel the row that is QUEUED, not the one in flight.
    act(() => result.current.listProps.onCancel!(result.current.files[1]!));
    await act(async () => calls[0]!.resolve(["url-a"]));

    // Asserted by NAME, not by count: a count of 1 is also what a pump that CRASHED on the
    // cancelled job would leave behind, and that is a different bug wearing the same number.
    expect(calls.map((call) => call.files[0]!.name)).toEqual(["a", "c"]);

    await act(async () => calls[1]!.resolve(["url-c"]));
    expect(result.current.files.map((row) => row.name)).toEqual(["a", "c"]);
    expect(result.current.activeCount).toBe(0);
  });

  it("fails the row with the transport's own message", async () => {
    const { transport, calls } = deferredTransport();
    const { result } = renderHook(() => useUploads({ transport }));

    act(() => result.current.add([file("a")]));
    await act(async () => calls[0]!.reject(new Error("The server said 413.")));

    expect(result.current.files[0]).toMatchObject({ status: "failed", error: "The server said 413." });
    expect(result.current.activeCount).toBe(0);
  });

  it("retry resends and clears the failure", async () => {
    const { transport, calls } = deferredTransport();
    const { result } = renderHook(() => useUploads({ transport }));

    act(() => result.current.add([file("a")]));
    await act(async () => calls[0]!.reject(new Error("boom")));

    act(() => result.current.listProps.onRetry!(result.current.files[0]!));
    expect(calls).toHaveLength(2);
    expect(result.current.files[0]).toMatchObject({ status: "uploading", progress: 0, error: undefined });

    await act(async () => calls[1]!.resolve(["url-a"]));
    expect(result.current.files[0]).toMatchObject({ status: "complete", progress: 100 });
  });

  it("clear() aborts everything in flight and empties the list", async () => {
    const { transport, calls } = deferredTransport();
    const { result } = renderHook(() => useUploads({ transport, concurrency: 3 }));

    act(() => result.current.add([file("a"), file("b")]));
    const aborted = vi.fn();
    for (const call of calls) call.ctx.signal.addEventListener("abort", aborted);

    act(() => result.current.clear());
    expect(aborted).toHaveBeenCalledTimes(2);
    expect(result.current.files).toHaveLength(0);
    expect(result.current.results.size).toBe(0);
  });

  it("aborts in flight requests on unmount — a request outliving its list has nowhere to report", () => {
    const { transport, calls } = deferredTransport();
    const { result, unmount } = renderHook(() => useUploads({ transport }));

    act(() => result.current.add([file("a")]));
    const aborted = vi.fn();
    calls[0]!.ctx.signal.addEventListener("abort", aborted);

    unmount();
    expect(aborted).toHaveBeenCalled();
  });

  describe("batchSize", () => {
    it("packs the request and splits one byte count across its rows by size", () => {
      const { transport, calls } = deferredTransport();
      const { result } = renderHook(() => useUploads({ transport, batchSize: 3 }));

      act(() => result.current.add([file("a", 100), file("b", 100), file("c", 100)]));
      expect(calls).toHaveLength(1);
      expect(calls[0]!.files).toHaveLength(3);

      act(() => calls[0]!.ctx.onProgress(50));
      expect(result.current.files.map((r) => r.progress)).toEqual([100, 50, 0]);
    });

    it("addresses one file of the batch directly when given a fileIndex", () => {
      const { transport, calls } = deferredTransport();
      const { result } = renderHook(() => useUploads({ transport, batchSize: 2 }));

      act(() => result.current.add([file("a"), file("b")]));
      act(() => calls[0]!.ctx.onProgress(70, 1));

      expect(result.current.files.map((r) => r.progress)).toEqual([0, 70]);
    });

    it("WITHHOLDS onCancel — one request cannot cancel one of its files", () => {
      const { transport } = deferredTransport();
      const { result } = renderHook(() => useUploads({ transport, batchSize: 2 }));
      expect(result.current.listProps.onCancel).toBeUndefined();
      expect(result.current.listProps.onRemove).toBeTypeOf("function");
    });

    it("fails EVERY row the rejected request carried", async () => {
      const { transport, calls } = deferredTransport();
      const { result } = renderHook(() => useUploads({ transport, batchSize: 2 }));

      act(() => result.current.add([file("a"), file("b")]));
      await act(async () => calls[0]!.reject(new Error("The server said 500.")));

      expect(result.current.files.every((r) => r.status === "failed")).toBe(true);
    });

    it("retries ONE file alone rather than re-uploading its healthy siblings", async () => {
      const { transport, calls } = deferredTransport();
      const { result } = renderHook(() => useUploads({ transport, batchSize: 2 }));

      act(() => result.current.add([file("a"), file("b")]));
      await act(async () => calls[0]!.reject(new Error("boom")));

      act(() => result.current.listProps.onRetry!(result.current.files[0]!));
      expect(calls[1]!.files).toHaveLength(1);
      expect(calls[1]!.files[0]!.name).toBe("a");
    });
  });

  it("warns instead of silently doing nothing when a row has no blob to resend", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { transport } = deferredTransport();
    const { result } = renderHook(() => useUploads({ transport }));

    act(() => result.current.listProps.onRetry!(row({ id: "from-the-api", status: "failed" })));

    expect(warn).toHaveBeenCalledWith(expect.stringContaining("cannot retry"));
    warn.mockRestore();
  });
});
