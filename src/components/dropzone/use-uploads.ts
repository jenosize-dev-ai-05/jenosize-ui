/* The upload STATE MACHINE — everything between a picked `File` and a `<FileList>` row.
 *
 * The library owns the state; the caller owns the wire. That split is the whole design: a
 * {@link UploadTransport} is a function the CALLER supplies, so no URL, verb, multipart field name,
 * response shape, retry policy or error string ever enters `src/`. There is not one `fetch` or
 * `XMLHttpRequest` in this package and this file does not add one — it hands your transport an
 * `AbortSignal` and an `onProgress` callback and gets a promise back.
 *
 * What IS ours, because we invented `UploadFile` and the `STATUS` table that renders it: the
 * transitions. `FileList.tsx` warns that status must never be re-derived from `progress === 100`
 * (a file at 100% the server then rejects would render as both). Left to a `.map()` at every call
 * site, that bug is re-inventable at every call site — {@link reduceUpload} is the one place the
 * transition is written down, and {@link useUploads} is the one place it is driven.
 *
 * No JSX and no DOM: React only for `useState`/`useRef`/`useCallback`, so the reducer and the
 * batch-progress split unit-test as plain functions.
 */

import * as React from "react";

import { devWarn, warnPositiveInt, warnRange } from "../../lib/dev-warn";

import { toUploadFile, type UploadFile } from "./shared";

import type { FileListProps } from "./FileList";

/* ── The transition ────────────────────────────────────────────────────────── */

/**
 * What happened to one row.
 *
 * A closed set, so a future transition is a new MEMBER rather than a second callback, and every
 * behaviour derived from it lives in ONE table ({@link reduceUpload}).
 *
 * There is no `"remove"` member on purpose: removing a row is a LIST operation, not a transition of
 * a row, and `rows.filter(…)` is already its correct and obvious spelling.
 */
export type UploadEvent = { type: "progress"; percent: number } | { type: "complete" } | { type: "failed"; error: string } | { type: "retry" };

/**
 * Apply one {@link UploadEvent} to one row. The ONLY correct way to move an {@link UploadFile}
 * between states.
 *
 * Four invariants a hand-written `.map()` keeps getting wrong:
 *   · `progress` NEVER touches `status` — a batch that reaches 100% has not been accepted yet, and
 *     deriving `"complete"` from the percentage is the reference's own bug;
 *   · `complete` pins `progress` to 100, so a row that finished on a `lengthComputable: false`
 *     stream does not render a stalled bar next to the word "Complete";
 *   · `failed` KEEPS the progress it reached (the bar is hidden at that status anyway) and sets the
 *     message the row shows in place of its size;
 *   · `retry` clears `error` — forget it and a retrying row shows a stale failure under a moving bar.
 *
 * Returns the same array identity when nothing changed (unknown `id`, or a `progress` event that
 * repeats the percent already stored), so a `setFiles(reduceUpload(…))` cannot spin a render loop
 * on a transport that reports the same integer twice.
 *
 * Exported one layer below {@link useUploads}, for the caller whose rows live somewhere the hook
 * cannot own them — a `useForm` field, a store, or a list fetched from the server on page load.
 */
export function reduceUpload(rows: readonly UploadFile[], id: string, event: UploadEvent): UploadFile[] {
  const index = rows.findIndex((row) => row.id === id);
  if (index === -1) return rows as UploadFile[];

  const row = rows[index]!;
  const next = applyEvent(row, event);
  if (next === row) return rows as UploadFile[];

  const copy = [...rows];
  copy[index] = next;
  return copy;
}

/** ONE table. Every status/progress/error write in the library goes through this switch. */
function applyEvent(row: UploadFile, event: UploadEvent): UploadFile {
  switch (event.type) {
    case "progress": {
      /* Clamp rather than trust: a transport computing `loaded / total` on a body it also gzips can
       * report 103. The bar is a `<Progress>` and would render past its own track.
       *
       * And WARN as well as clamp, which is the half this was missing. AGENTS §4 is explicit that a
       * clamp HIDES the mistake where a warning reports it — the clamp keeps the UI correct, and
       * without the warning the caller never learns their transport is reporting 103. `percent` is an
       * open `number` on the public surface, so it owes the tripwire by the same rule. */
      warnRange("Dropzone", "onUploadProgress percent", event.percent, 0, 100);
      const percent = Math.max(0, Math.min(100, Math.round(event.percent)));
      if (row.progress === percent && row.status === "uploading") return row;
      // Status is deliberately NOT set here. A late progress event arriving after a `failed` must
      // not resurrect the row into `uploading`.
      return row.status === "uploading" ? { ...row, progress: percent } : row;
    }
    case "complete": {
      return { ...row, status: "complete", progress: 100, error: undefined };
    }
    case "failed": {
      return { ...row, status: "failed", error: event.error };
    }
    case "retry": {
      return { ...row, status: "uploading", progress: 0, error: undefined };
    }
  }
}

/* ── Batch progress ────────────────────────────────────────────────────────── */

/**
 * One batch byte count → a percent per file, by multipart write order.
 *
 * A request carrying M files reports ONE `loaded` for the whole body, so per-file progress has to be
 * attributed rather than measured. Multipart writes its parts sequentially in the order they were
 * appended, so the cumulative byte count maps onto the prefix sums of the sizes: everything before
 * the write head is 100, the part straddling it is partial, everything after is 0.
 *
 * Part headers and boundary delimiters are ignored — they are tens of bytes against a payload
 * measured in megabytes, and counting them would require knowing the boundary string, which belongs
 * to the caller's transport.
 *
 * A zero-byte file reads 100 as soon as the head reaches it: it has no bytes left to send.
 */
export function splitBatchProgress(sizes: readonly number[], loaded: number): number[] {
  let head = Math.max(0, loaded);

  return sizes.map((size) => {
    const bytes = Math.max(0, size);
    if (bytes === 0) return 100;
    const done = Math.min(head, bytes);
    head -= done;
    return Math.round((done / bytes) * 100);
  });
}

/* ── The transport seam ────────────────────────────────────────────────────── */

/** What a transport is handed. `onProgress` takes 0–100 for the whole request. */
export interface UploadContext {
  /** Aborted by `listProps.onCancel`, by {@link UseUploadsResult.clear}, and on unmount. */
  signal: AbortSignal;
  /**
   * Report the request's progress, 0–100.
   *
   * With `batchSize: 1` this IS the row's percentage. Above 1 it is split across the batch's rows by
   * size, via {@link splitBatchProgress} — pass the whole request's percentage and the hook
   * attributes it. Pass `fileIndex` to address one file of the batch directly instead.
   */
  onProgress: (percent: number, fileIndex?: number) => void;
}

/**
 * The caller's wire, and the ONLY thing {@link useUploads} cannot supply.
 *
 * Receives exactly `batchSize` files (one by default) and resolves with **one result per file, in
 * the same order** — that array is what {@link UseUploadsResult.results} is keyed from, and it is
 * what a form actually submits. Reject to fail the request; reject with an `AbortError` (which
 * `AbortController` and `fetch` both produce) and the hook treats it as a cancel rather than a
 * failure, so no red row is left behind.
 */
export type UploadTransport<T = unknown> = (files: File[], ctx: UploadContext) => Promise<readonly T[]>;

/* ── The hook ──────────────────────────────────────────────────────────────── */

export interface UseUploadsOptions<T = unknown> {
  /** **Required.** Your wire. @see UploadTransport */
  transport: UploadTransport<T>;
  /**
   * Files per request.
   *
   * Leave it at 1 unless the payloads are tiny and numerous — a batch endpoint costs you the three
   * per-row affordances `<FileList>` renders. Above 1, `listProps.onCancel` is **withheld** (one
   * request cannot cancel one of its files, and a button that kills the siblings would be lying),
   * a rejected request fails **every** row it carried, and a retry re-sends that ONE file alone
   * rather than re-uploading its healthy siblings. @default 1
   */
  batchSize?: number;
  /**
   * Requests in flight at once; the rest queue.
   *
   * Unlimited is worse than it looks. HTTP/1.1 browsers cap ~6 connections per origin, so anything
   * above that only queues where you cannot see it; on HTTP/2 they all multiplex over one connection
   * and share the same uplink, so twenty uploads each run at a twentieth of the speed and *all
   * twenty* finish late, where three lets seventeen finish early. @default 3
   */
  concurrency?: number;
}

export interface UseUploadsResult<T = unknown> {
  /** The rows, in pick order. */
  files: UploadFile[];
  /**
   * Spread onto `<FileList>`.
   *
   * A nested bag rather than the top level, because spreading the whole result would push `add` and
   * `clear` onto the `<ul>` as unknown DOM attributes. Override any member after the spread
   * (`<FileList {...uploads.listProps} onRemove={mine} />`) to add your own side-effect.
   */
  listProps: Pick<FileListProps, "files" | "onCancel" | "onRemove" | "onRetry">;
  /** Hand this straight to `<Dropzone onFilesChange>` — the signatures match. */
  add: (files: File[]) => void;
  /** Abort everything in flight and empty the list. */
  clear: () => void;
  /** Rows still uploading, queued ones included. `> 0` is the disable condition for a Save button. */
  activeCount: number;
  /** What your transport resolved with, per completed row. Keyed by `UploadFile.id`. */
  results: ReadonlyMap<string, T>;
}

/** One queued request: the rows it carries, already in `files`. */
interface Job {
  ids: string[];
}

/**
 * Own an upload list: rows, progress, cancel, retry, a concurrency queue, and the results your
 * transport resolved with.
 *
 * ```tsx
 * const uploads = useUploads({
 *   transport: ([file], { signal, onProgress }) =>
 *     xhrUpload(file, { url: "/api/attachments", signal, onProgress }).then((r) => [r]),
 * });
 *
 * <Dropzone accept="image/*" fileCount={uploads.files.length} onFilesChange={uploads.add} />
 * <FileList {...uploads.listProps} />
 * ```
 */
export function useUploads<T = unknown>({ transport, batchSize = 1, concurrency = 3 }: UseUploadsOptions<T>): UseUploadsResult<T> {
  const [files, setFiles] = React.useState<UploadFile[]>([]);
  const [results, setResults] = React.useState<ReadonlyMap<string, T>>(() => new Map());

  // The `File` behind each row. An `UploadFile` is scalar so it can also describe an attachment
  // fetched after a reload, so the blob has to live beside it — and a retry needs it.
  const blobs = React.useRef(new Map<string, File>());
  // One controller per REQUEST, stored under every row that request carries.
  const controllers = React.useRef(new Map<string, AbortController>());
  const queue = React.useRef<Job[]>([]);
  const running = React.useRef(0);

  // Read through refs inside the pump: `transport` is almost always an inline arrow, so capturing it
  // would pin the queue to the render that enqueued the job.
  const latest = React.useRef({ transport, batchSize, concurrency });
  latest.current = { transport, batchSize, concurrency };

  // `warnPositiveInt` is already a no-op outside a dev build, and it probes `import.meta.env` first
  // — a hand-rolled `process.env` guard here is exactly what made every warning in this library dead
  // under Vite, which is the one place they exist to be read.
  warnPositiveInt("useUploads", "batchSize", batchSize);
  warnPositiveInt("useUploads", "concurrency", concurrency);

  const emit = React.useCallback((id: string, event: UploadEvent) => {
    setFiles((rows) => reduceUpload(rows, id, event));
  }, []);

  /* Start jobs until the concurrency budget is spent. Called on add, and again on every settle. */
  // Annotated, because the `finally` block calls `pump` from inside its own initializer and TS
  // cannot infer a type it is still resolving.
  const pump: () => void = React.useCallback(() => {
    while (running.current < Math.max(1, latest.current.concurrency) && queue.current.length > 0) {
      const job = queue.current.shift()!;
      // Every row of the job may have been removed while it waited.
      const ids = job.ids.filter((id) => blobs.current.has(id));
      if (ids.length === 0) continue;

      running.current += 1;
      void run(ids);
    }

    async function run(ids: string[]) {
      const batch = ids.map((id) => blobs.current.get(id)!);
      const controller = new AbortController();
      for (const id of ids) controllers.current.set(id, controller);

      const sizes = batch.map((file) => file.size);
      const onProgress = (percent: number, fileIndex?: number) => {
        if (fileIndex !== undefined) {
          const id = ids[fileIndex];
          if (id) emit(id, { type: "progress", percent });
          return;
        }
        if (ids.length === 1) {
          emit(ids[0]!, { type: "progress", percent });
          return;
        }
        // One byte count for M files — attribute it by multipart write order.
        const total = sizes.reduce((sum, size) => sum + size, 0);
        const split = splitBatchProgress(sizes, (Math.max(0, Math.min(100, percent)) / 100) * total);
        for (const [i, id] of ids.entries()) emit(id, { type: "progress", percent: split[i] ?? 0 });
      };

      try {
        const settled = await latest.current.transport(batch, { signal: controller.signal, onProgress });
        // A cancel that lands between the transport resolving and this line must not mark the row
        // complete — the row is already gone, and `reduceUpload` would no-op, but `results` would
        // keep an entry for a row nobody can see.
        if (controller.signal.aborted) return;

        setResults((prev) => {
          const next = new Map(prev);
          for (const [i, id] of ids.entries()) {
            const value = settled[i];
            if (value !== undefined) next.set(id, value);
          }
          return next;
        });
        for (const id of ids) emit(id, { type: "complete" });
      } catch (error) {
        // A cancel is not a failure. `AbortController.abort()` produces a `DOMException` named
        // "AbortError"; a transport that rejects with its own is honoured too.
        if (controller.signal.aborted || (error as Error | undefined)?.name === "AbortError") return;
        const message = error instanceof Error && error.message ? error.message : "Upload failed.";
        for (const id of ids) emit(id, { type: "failed", error: message });
      } finally {
        for (const id of ids) {
          if (controllers.current.get(id) === controller) controllers.current.delete(id);
        }
        running.current -= 1;
        pump();
      }
    }
  }, [emit]);

  const enqueue = React.useCallback(
    (ids: string[]) => {
      const size = Math.max(1, Math.floor(latest.current.batchSize));
      for (let i = 0; i < ids.length; i += size) queue.current.push({ ids: ids.slice(i, i + size) });
      pump();
    },
    [pump]
  );

  const add = React.useCallback(
    (picked: File[]) => {
      if (picked.length === 0) return;
      const rows = picked.map(toUploadFile);
      for (const [i, row] of rows.entries()) blobs.current.set(row.id, picked[i]!);
      setFiles((prev) => [...prev, ...rows]);
      enqueue(rows.map((row) => row.id));
    },
    [enqueue]
  );

  /** Drop a row: abort its request if one is in flight, forget its blob and its result. */
  const drop = React.useCallback((id: string) => {
    controllers.current.get(id)?.abort();
    controllers.current.delete(id);
    blobs.current.delete(id);
    // A queued job holding only this row is skipped by the `blobs` filter in `pump`.
    setFiles((rows) => rows.filter((row) => row.id !== id));
    setResults((prev) => {
      if (!prev.has(id)) return prev;
      const next = new Map(prev);
      next.delete(id);
      return next;
    });
  }, []);

  const retry = React.useCallback(
    (id: string) => {
      if (!blobs.current.has(id)) {
        devWarn(`useUploads cannot retry "${id}" — its File is gone. A row restored from an API has no blob to resend.`);
        return;
      }
      emit(id, { type: "retry" });
      // ONE file, even in batch mode: re-sending the whole batch would re-upload healthy siblings.
      queue.current.push({ ids: [id] });
      pump();
    },
    [emit, pump]
  );

  const clear = React.useCallback(() => {
    queue.current = [];
    new Set(controllers.current.values()).forEach((controller) => controller.abort());
    controllers.current.clear();
    blobs.current.clear();
    setFiles([]);
    setResults(new Map());
  }, []);

  // Unmount cancels. A request outliving its list has nowhere to report to, and the row it would
  // have updated no longer exists.
  React.useEffect(
    () => () => {
      new Set(controllers.current.values()).forEach((controller) => controller.abort());
    },
    []
  );

  const listProps = React.useMemo<UseUploadsResult<T>["listProps"]>(
    () => ({
      files,
      // Withheld above 1: one request cannot cancel one of its files, and `<FileList>` renders no
      // affordance at all for an absent callback — never a disabled ghost.
      onCancel: batchSize > 1 ? undefined : (file: UploadFile) => drop(file.id),
      onRemove: (file: UploadFile) => drop(file.id),
      onRetry: (file: UploadFile) => retry(file.id),
    }),
    [files, batchSize, drop, retry]
  );

  return {
    files,
    listProps,
    add,
    clear,
    activeCount: files.reduce((count, row) => count + (row.status === "uploading" ? 1 : 0), 0),
    results,
  };
}
