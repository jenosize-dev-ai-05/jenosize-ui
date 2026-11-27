import { Progress } from './chunk-DCKVNHV5.js';
import { FileTrigger } from './chunk-DJSXIAFH.js';
import { Separator } from './chunk-7OFGPDYJ.js';
import { Button } from './chunk-3ZZZPT5G.js';
import { ButtonUtility } from './chunk-MVF7FA4D.js';
import { SOLID } from './chunk-6T3QAO5K.js';
import { useFieldValidity, FieldFrame } from './chunk-HB6UA6EF.js';
import { UploadCloudIcon, FileIcon, CircleXIcon, CircleCheckIcon, Trash2Icon, XIcon } from './chunk-KBI442IB.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { useLabels } from './chunk-ZIEGUI25.js';
import { warnNonNegativeInt, devWarn, warnRange } from './chunk-SF3HCW4G.js';
import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import * as React from 'react';
import { jsx, jsxs, Fragment } from 'react/jsx-runtime';

// src/components/dropzone/shared.ts
var SIZE_SUFFIX = ["B", "KB", "MB", "GB", "TB", "PB", "EB", "ZB", "YB"];
function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), SIZE_SUFFIX.length - 1);
  const value = bytes / 1024 ** exponent;
  const rounded = exponent >= 2 ? Math.round(value * 10) / 10 : Math.round(value);
  return `${rounded} ${SIZE_SUFFIX[exponent]}`;
}
var idCounter = 0;
function toUploadFile(file) {
  const uuid = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `file-${++idCounter}`;
  return {
    id: uuid,
    name: file.name,
    size: file.size,
    status: "uploading",
    progress: 0,
    type: file.type || void 0
  };
}
function isFileTypeAccepted(file, accept) {
  if (!accept || !accept.trim()) return true;
  const patterns = accept.split(",").map((entry) => entry.trim().toLowerCase()).filter(Boolean);
  if (patterns.length === 0) return true;
  const name = file.name.toLowerCase();
  const mime = (file.type || "").toLowerCase();
  return patterns.some((pattern) => {
    if (pattern.startsWith(".")) return name.endsWith(pattern);
    if (pattern.endsWith("/*")) return mime.startsWith(pattern.slice(0, -1));
    return mime === pattern;
  });
}
function invalidAcceptEntries(accept) {
  return accept.split(",").map((entry) => entry.trim()).filter((entry) => entry.length > 0 && !entry.startsWith(".") && !entry.includes("/"));
}
function bucketFiles(files, rules = {}) {
  const { accept, multiple = true, maxSize, maxFiles, existingCount = 0 } = rules;
  const accepted = [];
  const rejections = [];
  const ceiling = multiple ? maxFiles ?? Infinity : 1;
  let room = Math.max(0, ceiling - (multiple ? existingCount : 0));
  for (const file of files) {
    if (room <= 0) {
      rejections.push({ file, reason: "count" });
      continue;
    }
    if (maxSize !== void 0 && file.size > maxSize) {
      rejections.push({ file, reason: "size" });
      continue;
    }
    if (!isFileTypeAccepted(file, accept)) {
      rejections.push({ file, reason: "type" });
      continue;
    }
    accepted.push(file);
    room -= 1;
  }
  return { accepted, rejections };
}
function fileExtension(nameOrType) {
  const raw = nameOrType.trim().toLowerCase();
  if (!raw) return "";
  if (raw.includes("/")) {
    const subtype = raw.slice(raw.lastIndexOf("/") + 1);
    const base = subtype.split("+", 1)[0] ?? "";
    if (base === "octet-stream" || base === "*" || base.includes(".")) return "";
    return base;
  }
  const dot = raw.lastIndexOf(".");
  if (dot === -1) return raw;
  return dot === 0 || dot === raw.length - 1 ? "" : raw.slice(dot + 1);
}
var FILE_TONE = {
  // Documents
  pdf: "error",
  doc: "info",
  docx: "info",
  txt: "info",
  rtf: "info",
  md: "info",
  pages: "info",
  // Sheets
  xls: "success",
  xlsx: "success",
  csv: "success",
  numbers: "success",
  // Images
  png: "brand",
  jpg: "brand",
  jpeg: "brand",
  gif: "brand",
  svg: "brand",
  webp: "brand",
  avif: "brand",
  heic: "brand",
  // Archives
  zip: "warning",
  rar: "warning",
  "7z": "warning",
  tar: "warning",
  gz: "warning"
};
function extensionTone(extension) {
  return FILE_TONE[extension] ?? "neutral";
}
var FILE_TONE_BUCKETS = [
  { tone: "error", label: "Documents", extensions: ["pdf"] },
  { tone: "info", label: "Text", extensions: ["doc", "docx", "txt", "rtf", "md", "pages"] },
  { tone: "success", label: "Sheets", extensions: ["xls", "xlsx", "csv", "numbers"] },
  { tone: "brand", label: "Images", extensions: ["png", "jpg", "jpeg", "gif", "svg", "webp", "avif", "heic"] },
  { tone: "warning", label: "Archives", extensions: ["zip", "rar", "7z", "tar", "gz"] },
  { tone: "neutral", label: "Everything else", extensions: ["exe", "bin", "unknown"] }
];
function fileTone(nameOrType) {
  if (!nameOrType) return "neutral";
  return extensionTone(fileExtension(nameOrType));
}
function fileGlyphSource(file) {
  return file.type && fileExtension(file.type) ? file.type : file.name;
}
var GLYPH_BOX = "relative size-10 shrink-0";

// src/components/dropzone/entries.ts
var readEntryFromItem = (item) => {
  const get = item.webkitGetAsEntry;
  if (typeof get !== "function") return null;
  try {
    return get.call(item) ?? null;
  } catch {
    return null;
  }
};
function entryFile(entry) {
  return new Promise((resolve) => {
    try {
      entry.file(
        (file) => resolve(file),
        () => resolve(null)
      );
    } catch {
      resolve(null);
    }
  });
}
function readBatch(reader) {
  return new Promise((resolve) => {
    try {
      reader.readEntries(
        (entries) => resolve(entries),
        () => resolve([])
      );
    } catch {
      resolve([]);
    }
  });
}
var MAX_DEPTH = 32;
async function walkDirectory(entry, depth) {
  if (depth > MAX_DEPTH) return [];
  const reader = entry.createReader();
  const out = [];
  for (; ; ) {
    const batch = await readBatch(reader);
    if (batch.length === 0) break;
    for (const child of batch) {
      if (child.isDirectory) {
        out.push(...await walkDirectory(child, depth + 1));
      } else {
        const file = await entryFile(child);
        if (file) out.push(file);
      }
    }
  }
  return out;
}
async function readDropContents(dt, recursive, readEntry = readEntryFromItem) {
  const items = dt.items ? [...dt.items] : [];
  const entries = items.filter((item) => item.kind === "file").map((item) => readEntry(item));
  if (entries.every((entry) => entry === null)) {
    return { files: dt.files ? [...dt.files] : [], directories: [] };
  }
  const files = [];
  const directories = [];
  for (const [index, entry] of entries.entries()) {
    if (!entry) {
      const fallback = items[index]?.getAsFile();
      if (fallback) files.push(fallback);
      continue;
    }
    if (entry.isDirectory) {
      if (recursive) files.push(...await walkDirectory(entry, 1));
      else directories.push(entry.name);
      continue;
    }
    const file = await entryFile(entry);
    if (file) files.push(file);
  }
  return { files, directories };
}

// src/components/dropzone/labels.ts
var DROPZONE_LABELS = {
  /** The bright half of the prompt — a real `<button>`, which is why it is its own key. */
  clickToUpload: "Click to upload",
  /**
   * The muted remainder of the same sentence.
   *
   * The two halves are ONE sentence split across an element boundary for styling, and the styled
   * action always comes first. A language that cannot keep that order sets `clickToUpload` to the
   * whole phrase and `dragAndDrop` to `""` (or the reverse) — deliberately a documented workaround
   * rather than a third "whole sentence" key, because interpolating a styled NODE would mean a ctx
   * carrying markup, which this layer does not do.
   */
  dragAndDrop: "or drag and drop",
  /** Appended to the zone's accessible name when the field is required. */
  required: ", required"
};
var FILE_LIST_LABELS = {
  /** The three status words, visible beside each row's glyph. */
  statusUploading: "Uploading\u2026",
  statusComplete: "Complete",
  statusFailed: "Failed",
  /** The row affordance's verb, which also composes into its accessible name. */
  cancel: "Cancel",
  remove: "Remove",
  /** The retry link under a failed row. */
  retry: "Try again",
  /** The fallback failure line, when the upload reported no error of its own. */
  uploadFailed: "Upload failed",
  /** A bare "Remove" makes a five-row list announce five identical buttons, so the file's name is
   *  part of the name. */
  actionForFile: (ctx) => `${ctx.verb} ${ctx.name}`,
  /** The progress bar's name while a row uploads. */
  uploading: (ctx) => `Uploading ${ctx.name}`
};
var SURFACE = "group flex w-full cursor-pointer flex-col items-center gap-3 rounded-xl bg-primary px-6 py-4 text-center ring-1 ring-secondary ring-inset transition duration-100 ease-linear outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2";
var SURFACE_IDLE = "hover:bg-secondary";
var SURFACE_DRAGGING = "bg-brand-primary ring-2 ring-brand";
var SURFACE_INVALID = "ring-error_subtle";
var SURFACE_DISABLED = "cursor-not-allowed bg-secondary";
var HERO_TILE = "flex items-center justify-center rounded-lg bg-primary ring-1 ring-primary ring-inset";
function Dropzone(props) {
  const {
    accept,
    multiple = true,
    maxSize,
    maxFiles,
    fileCount = 0,
    acceptDirectory = false,
    onFilesChange,
    onReject,
    label,
    tooltip,
    tooltipDescription,
    hint,
    required = false,
    hideRequiredIndicator = false,
    invalid = false,
    error,
    disabled = false,
    fullWidth = true,
    labels,
    className,
    render,
    _readEntry,
    ...rest
  } = props;
  const t = useLabels("dropzone", DROPZONE_LABELS, labels);
  const { isInvalid, showError } = useFieldValidity(invalid, error);
  const [dragging, setDragging] = React.useState(false);
  const labelId = React.useId();
  const textId = React.useId();
  const hintId = React.useId();
  const errorId = React.useId();
  const depth = React.useRef(0);
  warnNonNegativeInt("Dropzone", "fileCount", fileCount);
  React.useEffect(() => {
    if (!accept) return;
    const bad = invalidAcceptEntries(accept);
    if (bad.length > 0) {
      devWarn(
        `<Dropzone> \`accept\` entr${bad.length === 1 ? "y" : "ies"} ${bad.map((e) => `\`${e}\``).join(", ")} match nothing \u2014 an extension needs a leading dot (\`.pdf\`) and a MIME type needs a slash (\`application/pdf\`).`
      );
    }
  }, [accept]);
  const commit = React.useCallback(
    (files, directories = []) => {
      const { accepted, rejections } = bucketFiles(files, { accept, multiple, maxSize, maxFiles, existingCount: fileCount });
      const all = [...directories.map((name) => ({ file: new File([], name), reason: "directory" })), ...rejections];
      if (accepted.length > 0) onFilesChange?.(accepted);
      if (all.length > 0) onReject?.(all);
    },
    [accept, multiple, maxSize, maxFiles, fileCount, onFilesChange, onReject]
  );
  const endDrag = React.useCallback(() => {
    depth.current = 0;
    setDragging(false);
  }, []);
  const handleDragEnter = (event) => {
    if (disabled) return;
    event.preventDefault();
    depth.current += 1;
    setDragging(true);
  };
  const handleDragOver = (event) => {
    if (disabled) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
  };
  const handleDragLeave = (event) => {
    if (disabled) return;
    event.preventDefault();
    depth.current = Math.max(0, depth.current - 1);
    if (depth.current === 0) setDragging(false);
  };
  const handleDrop = (event) => {
    if (disabled) return;
    event.preventDefault();
    endDrag();
    const dt = event.dataTransfer;
    if (!dt) return;
    void readDropContents(dt, acceptDirectory, _readEntry).then(({ files, directories }) => commit(files, directories));
  };
  const surfaceClass = cn(
    SURFACE,
    !disabled && !dragging && SURFACE_IDLE,
    dragging && SURFACE_DRAGGING,
    isInvalid && !dragging && SURFACE_INVALID,
    disabled && SURFACE_DISABLED
  );
  return /* @__PURE__ */ jsx(
    FieldFrame,
    {
      label,
      labelId,
      messageId: { hint: hintId, error: errorId },
      tooltip,
      tooltipDescription,
      hint,
      required,
      hideRequiredIndicator,
      error,
      isInvalid,
      showError,
      disabled,
      fullWidth,
      className,
      children: /* @__PURE__ */ jsx(FileTrigger, { accept, multiple, acceptDirectory, onFilesChange: (files) => commit(files), children: ({ open }) => /* @__PURE__ */ jsx(
        DropSurface,
        {
          render,
          ...mergeProps(
            {
              type: "button",
              className: surfaceClass,
              disabled,
              // Spread rather than written inline: an excess `data-*` key fails mergeProps'
              // prop type, which is the same reason `Button` spells `data-loading` this way.
              ...dragging && { "data-dragging": "" },
              // The label names the surface ALONGSIDE its own text ("Attachments — Click to
              // upload…"); `aria-labelledby` alone would replace the content name with the label.
              "aria-labelledby": label ? `${labelId} ${textId}` : void 0,
              "aria-describedby": showError ? errorId : hint ? hintId : void 0,
              "aria-invalid": isInvalid || void 0,
              onClick: open,
              onDragEnter: handleDragEnter,
              onDragOver: handleDragOver,
              onDragLeave: handleDragLeave,
              onDrop: handleDrop,
              children: /* @__PURE__ */ jsxs(Fragment, { children: [
                /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: cn(GLYPH_BOX, HERO_TILE, disabled && "opacity-50"), children: /* @__PURE__ */ jsx(UploadCloudIcon, { className: "size-5 text-fg-secondary" }) }),
                /* @__PURE__ */ jsxs("span", { id: textId, className: cn("flex flex-col gap-1", disabled && "opacity-50"), children: [
                  /* @__PURE__ */ jsxs("span", { className: "text-sm text-tertiary", children: [
                    /* @__PURE__ */ jsx("span", { className: "font-semibold text-brand-secondary group-hover:underline", children: t.clickToUpload }),
                    " ",
                    t.dragAndDrop
                  ] }),
                  required ? /* @__PURE__ */ jsx("span", { className: "sr-only", children: t.required }) : null
                ] })
              ] })
            },
            rest
          )
        }
      ) })
    }
  );
}
function DropSurface({ render, ...props }) {
  return useRender({ defaultTagName: "button", render, props });
}
var CHIP = "absolute bottom-1.5 left-0.5 rounded-sm px-0.75 text-[8px] leading-[12px] font-bold tracking-tight uppercase";
var MAX_CHIP_LENGTH = 4;
function FileTypeGlyph({ extension, className }) {
  const tone = extensionTone(extension);
  return /* @__PURE__ */ jsxs("div", { "aria-hidden": "true", className: cn(GLYPH_BOX, className), children: [
    /* @__PURE__ */ jsx(FileIcon, { className: "absolute inset-0 size-10 fill-bg-secondary text-border-primary", strokeWidth: 0.6 }),
    extension ? /* @__PURE__ */ jsx("span", { className: cn(CHIP, SOLID[tone]), children: extension.slice(0, MAX_CHIP_LENGTH) }) : null
  ] });
}
var LIST = "flex flex-col gap-3";
var ROW = "relative flex gap-3 rounded-xl bg-primary p-4 ring-inset transition-shadow duration-100 ease-linear";
var ROW_RING = "ring-1 ring-secondary";
var ROW_RING_FAILED = "ring-2 ring-error_subtle";
var FILL_ROW = "relative flex gap-3 overflow-hidden rounded-xl bg-primary p-4";
var FILL_RING = "pointer-events-none absolute inset-0 size-full rounded-[inherit] ring-inset transition duration-100 ease-linear";
var FILL_WASH = "pointer-events-none absolute inset-0 size-full bg-secondary transition duration-75 ease-linear";
var NAME = "truncate text-sm font-medium text-secondary";
var META_ROW = "mt-0.5 flex items-center gap-2";
var META_TEXT = "text-sm text-tertiary";
var SIZE_TEXT = `${META_TEXT} truncate whitespace-nowrap`;
var ERROR_TEXT = `${META_TEXT} break-words`;
var STATUS = {
  uploading: { key: "statusUploading", glyph: UploadCloudIcon, glyphClass: "text-fg-quaternary", wordClass: "text-quaternary", action: "cancel" },
  complete: { key: "statusComplete", glyph: CircleCheckIcon, glyphClass: "text-fg-success-primary", wordClass: "text-success-primary", action: "remove" },
  failed: { key: "statusFailed", glyph: CircleXIcon, glyphClass: "text-fg-error-primary", wordClass: "text-error-primary", action: "remove" }
};
var ACTION = {
  cancel: { key: "cancel", glyph: XIcon },
  remove: { key: "remove", glyph: Trash2Icon }
};
function Row({ file, treatment, onRemove, onCancel, onRetry, fileIcon, t }) {
  const status = STATUS[file.status];
  const action = ACTION[status.action];
  const statusWord = t[status.key];
  const actionVerb = t[action.key];
  const StatusGlyph = status.glyph;
  const ActionGlyph = action.glyph;
  const handler = status.action === "cancel" ? onCancel : onRemove;
  warnRange("FileList", "progress", file.progress, 0, 100);
  const progress = file.status === "complete" ? 100 : Math.min(100, Math.max(0, file.progress ?? 0));
  const failed = file.status === "failed";
  const fill = treatment === "fill";
  const affordance = handler ? /* @__PURE__ */ jsx(
    ButtonUtility,
    {
      variant: "tertiary",
      size: "xs",
      icon: /* @__PURE__ */ jsx(ActionGlyph, {}),
      tooltip: actionVerb,
      "aria-label": t.actionForFile({ verb: actionVerb, name: file.name }),
      className: "-mt-2 -mr-2 self-start",
      onClick: () => handler(file)
    }
  ) : null;
  const retry = failed && onRetry ? /* @__PURE__ */ jsx(Button, { variant: "link", color: "error", size: "sm", className: "mt-1.5", onClick: () => onRetry(file), children: t.retry }) : null;
  const glyph = fileIcon ? fileIcon(file) : /* @__PURE__ */ jsx(FileTypeGlyph, { extension: fileExtension(fileGlyphSource(file)) });
  const meta = /* @__PURE__ */ jsxs("div", { className: META_ROW, children: [
    /* @__PURE__ */ jsx("p", { className: failed ? ERROR_TEXT : SIZE_TEXT, children: failed ? file.error ?? t.uploadFailed : formatFileSize(file.size) }),
    fill && failed ? null : /* @__PURE__ */ jsxs(Fragment, { children: [
      /* @__PURE__ */ jsx(Separator, { orientation: "vertical", length: "sm", tone: "strong", decorative: true }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1", children: [
        /* @__PURE__ */ jsx(StatusGlyph, { "aria-hidden": "true", className: cn("size-4", status.glyphClass) }),
        fill ? (
          // No `<Progress>` in this treatment, so the readout is the wash's only number.
          /* @__PURE__ */ jsx("p", { className: cn("text-sm tabular-nums", failed ? status.wordClass : "text-tertiary"), children: failed ? statusWord : `${progress}%` })
        ) : /* @__PURE__ */ jsx("p", { className: cn("text-sm font-medium", status.wordClass), children: statusWord })
      ] })
    ] })
  ] });
  const body = /* @__PURE__ */ jsxs("div", { className: "relative flex min-w-0 flex-1 flex-col items-start", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex w-full min-w-0 flex-1", children: [
      /* @__PURE__ */ jsxs("div", { className: "min-w-0 flex-1", children: [
        /* @__PURE__ */ jsx("p", { className: NAME, children: file.name }),
        meta
      ] }),
      affordance
    ] }),
    !fill && file.status === "uploading" ? /* @__PURE__ */ jsx("div", { className: "mt-1 w-full", children: /* @__PURE__ */ jsx(Progress, { value: progress, valuePosition: "right", "aria-label": t.uploading({ name: file.name }) }) }) : null,
    retry
  ] });
  if (!fill) {
    return /* @__PURE__ */ jsxs("li", { className: cn(ROW, failed ? ROW_RING_FAILED : ROW_RING), children: [
      glyph,
      body
    ] });
  }
  return /* @__PURE__ */ jsxs("li", { className: FILL_ROW, children: [
    /* @__PURE__ */ jsx(
      "div",
      {
        role: "progressbar",
        "aria-valuenow": progress,
        "aria-valuemin": 0,
        "aria-valuemax": 100,
        "aria-label": t.uploading({ name: file.name }),
        style: { transform: `translateX(-${100 - progress}%)` },
        className: cn(FILL_WASH, file.status === "complete" && "opacity-0")
      }
    ),
    /* @__PURE__ */ jsx("div", { "aria-hidden": "true", className: cn(FILL_RING, failed ? ROW_RING_FAILED : ROW_RING) }),
    /* @__PURE__ */ jsx("div", { className: "relative", children: glyph }),
    body
  ] });
}
function FileList(props) {
  const { files, treatment = "bar", onRemove, onCancel, onRetry, fileIcon, labels, className, ...rest } = props;
  const t = useLabels("fileList", FILE_LIST_LABELS, labels);
  if (files.length === 0) return null;
  return /* @__PURE__ */ jsx("ul", { ...rest, className: cn(LIST, className), children: files.map((file) => (
    // Keyed on `id`, never the index — reordering must move a row, not remount it.
    /* @__PURE__ */ jsx(Row, { file, treatment, onRemove, onCancel, onRetry, fileIcon, t }, file.id)
  )) });
}

export { Dropzone, FILE_TONE, FILE_TONE_BUCKETS, FileList, FileTypeGlyph, GLYPH_BOX, bucketFiles, extensionTone, fileExtension, fileGlyphSource, fileTone, formatFileSize, invalidAcceptEntries, isFileTypeAccepted, toUploadFile };
//# sourceMappingURL=chunk-TDXHBS2C.js.map
//# sourceMappingURL=chunk-TDXHBS2C.js.map