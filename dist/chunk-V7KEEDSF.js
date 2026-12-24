import { toUploadFile } from './chunk-TDXHBS2C.js';
import { warnRange, warnPositiveInt, devWarn } from './chunk-SF3HCW4G.js';
import * as React from 'react';

function reduceUpload(rows, id, event) {
  const index = rows.findIndex((row2) => row2.id === id);
  if (index === -1) return rows;
  const row = rows[index];
  const next = applyEvent(row, event);
  if (next === row) return rows;
  const copy = [...rows];
  copy[index] = next;
  return copy;
}
function applyEvent(row, event) {
  switch (event.type) {
    case "progress": {
      warnRange("Dropzone", "onUploadProgress percent", event.percent, 0, 100);
      const percent = Math.max(0, Math.min(100, Math.round(event.percent)));
      if (row.progress === percent && row.status === "uploading") return row;
      return row.status === "uploading" ? { ...row, progress: percent } : row;
    }
    case "complete": {
      return { ...row, status: "complete", progress: 100, error: void 0 };
    }
    case "failed": {
      return { ...row, status: "failed", error: event.error };
    }
    case "retry": {
      return { ...row, status: "uploading", progress: 0, error: void 0 };
    }
  }
}
function splitBatchProgress(sizes, loaded) {
  let head = Math.max(0, loaded);
  return sizes.map((size) => {
    const bytes = Math.max(0, size);
    if (bytes === 0) return 100;
    const done = Math.min(head, bytes);
    head -= done;
    return Math.round(done / bytes * 100);
  });
}
function useUploads({ transport, batchSize = 1, concurrency = 3 }) {
  const [files, setFiles] = React.useState([]);
  const [results, setResults] = React.useState(() => /* @__PURE__ */ new Map());
  const blobs = React.useRef(/* @__PURE__ */ new Map());
  const controllers = React.useRef(/* @__PURE__ */ new Map());
  const queue = React.useRef([]);
  const running = React.useRef(0);
  const latest = React.useRef({ transport, batchSize, concurrency });
  latest.current = { transport, batchSize, concurrency };
  warnPositiveInt("useUploads", "batchSize", batchSize);
  warnPositiveInt("useUploads", "concurrency", concurrency);
  const emit = React.useCallback((id, event) => {
    setFiles((rows) => reduceUpload(rows, id, event));
  }, []);
  const pump = React.useCallback(() => {
    while (running.current < Math.max(1, latest.current.concurrency) && queue.current.length > 0) {
      const job = queue.current.shift();
      const ids = job.ids.filter((id) => blobs.current.has(id));
      if (ids.length === 0) continue;
      running.current += 1;
      void run(ids);
    }
    async function run(ids) {
      const batch = ids.map((id) => blobs.current.get(id));
      const controller = new AbortController();
      for (const id of ids) controllers.current.set(id, controller);
      const sizes = batch.map((file) => file.size);
      const onProgress = (percent, fileIndex) => {
        if (fileIndex !== void 0) {
          const id = ids[fileIndex];
          if (id) emit(id, { type: "progress", percent });
          return;
        }
        if (ids.length === 1) {
          emit(ids[0], { type: "progress", percent });
          return;
        }
        const total = sizes.reduce((sum, size) => sum + size, 0);
        const split = splitBatchProgress(sizes, Math.max(0, Math.min(100, percent)) / 100 * total);
        for (const [i, id] of ids.entries()) emit(id, { type: "progress", percent: split[i] ?? 0 });
      };
      try {
        const settled = await latest.current.transport(batch, { signal: controller.signal, onProgress });
        if (controller.signal.aborted) return;
        setResults((prev) => {
          const next = new Map(prev);
          for (const [i, id] of ids.entries()) {
            const value = settled[i];
            if (value !== void 0) next.set(id, value);
          }
          return next;
        });
        for (const id of ids) emit(id, { type: "complete" });
      } catch (error) {
        if (controller.signal.aborted || error?.name === "AbortError") return;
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
    (ids) => {
      const size = Math.max(1, Math.floor(latest.current.batchSize));
      for (let i = 0; i < ids.length; i += size) queue.current.push({ ids: ids.slice(i, i + size) });
      pump();
    },
    [pump]
  );
  const add = React.useCallback(
    (picked) => {
      if (picked.length === 0) return;
      const rows = picked.map(toUploadFile);
      for (const [i, row] of rows.entries()) blobs.current.set(row.id, picked[i]);
      setFiles((prev) => [...prev, ...rows]);
      enqueue(rows.map((row) => row.id));
    },
    [enqueue]
  );
  const drop = React.useCallback((id) => {
    controllers.current.get(id)?.abort();
    controllers.current.delete(id);
    blobs.current.delete(id);
    setFiles((rows) => rows.filter((row) => row.id !== id));
    setResults((prev) => {
      if (!prev.has(id)) return prev;
      const next = new Map(prev);
      next.delete(id);
      return next;
    });
  }, []);
  const retry = React.useCallback(
    (id) => {
      if (!blobs.current.has(id)) {
        devWarn(`useUploads cannot retry "${id}" \u2014 its File is gone. A row restored from an API has no blob to resend.`);
        return;
      }
      emit(id, { type: "retry" });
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
    setResults(/* @__PURE__ */ new Map());
  }, []);
  React.useEffect(
    () => () => {
      new Set(controllers.current.values()).forEach((controller) => controller.abort());
    },
    []
  );
  const listProps = React.useMemo(
    () => ({
      files,
      // Withheld above 1: one request cannot cancel one of its files, and `<FileList>` renders no
      // affordance at all for an absent callback — never a disabled ghost.
      onCancel: batchSize > 1 ? void 0 : (file) => drop(file.id),
      onRemove: (file) => drop(file.id),
      onRetry: (file) => retry(file.id)
    }),
    [files, batchSize, drop, retry]
  );
  return {
    files,
    listProps,
    add,
    clear,
    activeCount: files.reduce((count, row) => count + (row.status === "uploading" ? 1 : 0), 0),
    results
  };
}

export { reduceUpload, splitBatchProgress, useUploads };
//# sourceMappingURL=chunk-V7KEEDSF.js.map
//# sourceMappingURL=chunk-V7KEEDSF.js.map