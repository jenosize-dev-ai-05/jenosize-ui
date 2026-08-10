import * as React from "react";

import { Badge } from "../../src/components/badge/Badge";
import { readEntryFromItem } from "../../src/components/dropzone/entries";
import { FileTypeGlyph } from "../../src/components/dropzone/FileTypeGlyph";
import { GLYPH_BOX, fileExtension } from "../../src/components/dropzone/shared";
import { FolderIcon } from "../../src/components/icons/core";
import { cn } from "../../src/lib/cn";
import { useDrag } from "../../src/lib/drag";

import type { DropDirectoryEntry, DropEntry, DropFileEntry, EntryReader } from "../../src/components/dropzone/entries";

/* ---------------------------------------------------------------------------
 * A tray of fake droppables you can DRAG onto a `<Dropzone>` — a demo device,
 * not a library component.
 *
 * Ported in spirit from Untitled UI's `file-upload/draggable.tsx` (MIT), which
 * exists for the same reason: a docs page cannot show the drag-over state,
 * because a reader has no file handy and a screenshot cannot hold a gesture.
 * Three deliberate divergences:
 *
 *  1. NO `motion/react`. The house drag layer (`src/lib/drag.ts`) already owns
 *     threshold arbitration, touch long-press, listener lifetime and Escape —
 *     the reference pulls a whole animation library for a translate.
 *  2. A REAL `<button>`, so the keyboard reaches it. Theirs is a `tabIndex={0}`
 *     div with no key handler at all: focusable, and then a dead end. Pressing
 *     ours drops the file without a gesture.
 *  3. THE TARGET IS PASSED IN, not `document.querySelector("[data-dropzone]")`.
 *     A global query means two zones on one page fight over one selector, which
 *     is why theirs then needs a `[data-drag-constraint]` tiebreaker.
 *
 * Three chip kinds, because a drop is not always one loose file:
 *
 *   · a {@link MockFile}   — one file, one item on the transfer;
 *   · a {@link MockBundle} — N files in ONE gesture, so `multiple={false}`,
 *     `maxFiles` and a mixed accept/reject batch have something to bounce off;
 *   · a {@link MockFolder} — a folder, which needs {@link mockEntryReader}.
 *     See that export for why a folder cannot simply be added to a transfer.
 * ------------------------------------------------------------------------- */

export interface MockFile {
  /** Displayed on the chip and carried into the synthesized `File`. */
  name: string;
  /** MIME type. Empty string models a file the platform cannot type. */
  type: string;
  /** Bytes. Really allocated, so `maxSize` and `formatFileSize` see the truth. */
  size: number;
}

/** Several files dropped in ONE gesture — exactly what selecting a few in Finder and dragging them
 *  produces. Renders as a stack, and every file rides on a single `DataTransfer`. */
export interface MockBundle {
  /** The chip's caption. Names the batch ("3 receipts"), since there is no one file name to show. */
  label: string;
  files: readonly MockFile[];
}

/** A folder, with its tree. Nests, so the recursive walk is genuinely exercised. */
export interface MockFolder {
  name: string;
  contents: readonly MockNode[];
}

/** One node inside a {@link MockFolder}. */
export type MockNode = MockFile | MockFolder;

/** Anything the tray can offer as one chip. */
export type MockDrop = MockFile | MockBundle | MockFolder;

const isBundle = (drop: MockDrop): drop is MockBundle => "files" in drop;
const isFolder = (node: MockDrop | MockNode): node is MockFolder => "contents" in node;

/** Every real file a chip carries, in drop order. A folder's files never travel this way — the
 *  platform doesn't put them on the transfer either (see {@link mockEntryReader}). */
function filesOf(drop: MockDrop): readonly MockFile[] {
  if (isFolder(drop)) return [];
  return isBundle(drop) ? drop.files : [drop];
}

/** How many real files a chip stands for, folders walked. Drives the count badge. */
function countOf(node: MockDrop | MockNode): number {
  if (isFolder(node)) return node.contents.reduce((sum, child) => sum + countOf(child), 0);
  return isBundle(node) ? node.files.length : 1;
}

const chipName = (drop: MockDrop): string => (isBundle(drop) ? drop.label : drop.name);

/* ── The folder seam ───────────────────────────────────────────────────────── */

/* A folder cannot be synthesized onto a `DataTransfer` at all: `items.add()` takes a `File` and
 * nothing else, and Chromium answers `webkitGetAsEntry()` with `null` for anything a script built —
 * measured, in `tests/visual/dropzone-drop.spec.ts`. So a folder drop has exactly one demonstrable
 * path: hand `<Dropzone>` a fake reader through its internal `_readEntry` seam, and mock the shape
 * the platform WOULD have handed it (`FileSystemDirectoryEntry` — a `createReader()` whose
 * `readEntries` pages until it answers empty).
 *
 * Scoped two ways so the demo never lies about the real platform:
 *   · the fake answers only the item this tray is dropping RIGHT NOW (`pending`), and
 *   · anything else falls through to `readEntryFromItem`, so a genuine OS folder dragged onto the
 *     same zone still walks for real. */

/** The folder currently mid-drop. Read synchronously — `readDropContents` maps every item through
 *  the reader before its first `await`, inside the `drop` dispatch. */
let pending: MockFolder | null = null;

function fileEntry(file: MockFile): DropFileEntry {
  return {
    isFile: true,
    name: file.name,
    // Zero-filled, never random bytes: the content is never read, and this page's baseline is
    // sampled by the visual gate.
    file: (onSuccess) => onSuccess(new File([new ArrayBuffer(file.size)], file.name, { type: file.type })),
  };
}

function directoryEntry(folder: MockFolder): DropDirectoryEntry {
  return {
    isDirectory: true,
    name: folder.name,
    createReader: () => {
      // The real API PAGES — Chrome hands back at most 100 entries per call and the walk keeps
      // asking until it answers empty. A reader that returned its children forever would spin
      // `walkDirectory` in an infinite loop, so this models the termination too.
      let drained = false;
      return {
        readEntries: (onSuccess) => {
          onSuccess(drained ? [] : folder.contents.map(entryOf));
          drained = true;
        },
      };
    },
  };
}

const entryOf = (node: MockNode): DropEntry => (isFolder(node) ? directoryEntry(node) : fileEntry(node));

/**
 * The reader to hand a demo `<Dropzone>` as `_readEntry` for a {@link MockFolder} chip to work.
 *
 * Falls through to the platform reader for every item it did not synthesize, so wiring it costs the
 * zone nothing: a real OS folder drop behaves exactly as it would without it.
 */
export const mockEntryReader: EntryReader = (item) => {
  if (pending && item.getAsFile()?.name === pending.name) return directoryEntry(pending);
  return readEntryFromItem(item);
};

/* ── Dispatch ──────────────────────────────────────────────────────────────── */

/** The surface a drop must be dispatched AT: `<Dropzone>`'s own `<button>`. Dispatching at the
 *  wrapper would never reach it — DOM events bubble up, not down. */
function surfaceOf(container: HTMLElement | null): HTMLElement | null {
  return container?.querySelector<HTMLElement>("button") ?? null;
}

function contains(rect: DOMRect, x: number, y: number): boolean {
  return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
}

/** Synthesize the drop a real OS drag would have produced.
 *
 *  For files, a constructed `DataTransfer` carries them but NO filesystem entries — so
 *  `readDropContents` takes its documented `dataTransfer.files` fallback, which is the path a
 *  loose-file drop takes in a real browser too. A folder instead rides a zero-byte SENTINEL item
 *  named after it, which {@link mockEntryReader} recognises and answers with the fake tree. */
function dispatchDrop(surface: HTMLElement, drop: MockDrop): void {
  if (typeof DataTransfer === "undefined" || typeof DragEvent === "undefined") return;

  const data = new DataTransfer();
  if (isFolder(drop)) {
    data.items.add(new File([], drop.name));
  } else {
    for (const file of filesOf(drop)) data.items.add(new File([new ArrayBuffer(file.size)], file.name, { type: file.type }));
  }

  pending = isFolder(drop) ? drop : null;
  try {
    surface.dispatchEvent(new DragEvent("drop", { dataTransfer: data, bubbles: true, cancelable: true }));
  } finally {
    // The reader has already run — `readDropContents` maps every item before its first `await` —
    // so the registration must not survive the gesture that owns it.
    pending = null;
  }
}

/* ── The chip ──────────────────────────────────────────────────────────────── */

interface Draft {
  /** Travel from the pointer origin, in px — the chip's transform. */
  dx: number;
  dy: number;
  /** Whether the pointer is currently inside the target surface. */
  over: boolean;
}

const CHIP =
  "group relative flex w-32 cursor-grab flex-col items-center gap-1 rounded-lg px-2 py-2 text-center select-none " +
  "hover:bg-secondary outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2";

const CHIP_DRAGGING = "z-20 cursor-grabbing bg-secondary shadow-lg";

/** The chip's artwork. A bundle stacks its own glyphs behind the front one; a folder borrows
 *  `FileTypeGlyph`'s geometry (the same 40px tile, the same hairline edge tone) so the three chip
 *  kinds sit on one baseline. */
function DropGlyph({ drop, active }: { drop: MockDrop; active: boolean }) {
  // `block` is load-bearing: `GLYPH_BOX`'s `size-10` does nothing on an inline `<span>`, and the
  // tile collapsed to zero height with the label riding up over the glyph. (`FileTypeGlyph`'s own
  // root is a `<div>`, so it never needed it.)
  const grow = cn("pointer-events-none block", active && "scale-110 transition-transform");

  if (isFolder(drop)) {
    return (
      <span aria-hidden="true" className={cn(GLYPH_BOX, grow)}>
        <FolderIcon className="absolute inset-0 size-10 text-border-primary" strokeWidth={0.6} />
      </span>
    );
  }

  if (isBundle(drop)) {
    // Back to front, so the first file reads as the top of the pile. Two behind is the whole
    // vocabulary — a third adds nothing but a wider chip. The ones behind take an EMPTY extension,
    // so they draw the page silhouette alone: a second tinted type chip peeking out from under the
    // front one read as a smear rather than as depth, and the count badge already says how many.
    const [front, ...behind] = drop.files;
    return (
      <span aria-hidden="true" className={cn(GLYPH_BOX, grow)}>
        {behind.slice(0, 2).map((file, index) => (
          <FileTypeGlyph
            key={file.name}
            extension=""
            className={cn("absolute inset-0 opacity-70", index === 0 ? "translate-x-1.5 -translate-y-1 rotate-6" : "-translate-x-1.5 -rotate-6")}
          />
        ))}
        {front ? <FileTypeGlyph extension={fileExtension(front.name)} className="absolute inset-0" /> : null}
      </span>
    );
  }

  return <FileTypeGlyph extension={fileExtension(drop.name)} className={grow} />;
}

function DropChip({ drop, zoneRef }: { drop: MockDrop; zoneRef: React.RefObject<HTMLElement | null> }) {
  // Mirrors the surface's own enter/leave depth: dispatch a boundary event only when the answer
  // CHANGES, or `<Dropzone>`'s counter climbs once per mousemove and never comes back to zero.
  const over = React.useRef(false);
  // A drag still ends in a `click` on mouseup. Without this, a gesture that let go OUTSIDE the
  // zone would drop the file anyway, through the keyboard path.
  const dragged = React.useRef(false);
  const origin = React.useRef({ x: 0, y: 0 });

  const setOver = (next: boolean) => {
    if (next === over.current) return;
    over.current = next;
    if (typeof DragEvent === "undefined") return;
    surfaceOf(zoneRef.current)?.dispatchEvent(new DragEvent(next ? "dragenter" : "dragleave", { bubbles: true, cancelable: true }));
  };

  const drop_ = () => {
    const surface = surfaceOf(zoneRef.current);
    if (surface) dispatchDrop(surface, drop);
  };

  const { handlers, draft } = useDrag<Draft>({
    onStart: (pt) => {
      dragged.current = true;
      origin.current = pt;
      return { dx: 0, dy: 0, over: false };
    },
    onMove: (state, pt) => {
      const surface = surfaceOf(zoneRef.current);
      const inside = surface ? contains(surface.getBoundingClientRect(), pt.x, pt.y) : false;
      setOver(inside);
      return { dx: pt.x - origin.current.x, dy: pt.y - origin.current.y, over: inside };
    },
    onEnd: (state) => {
      if (state.over) {
        // The surface's own `drop` resets its depth unconditionally, so no `dragleave` is owed.
        over.current = false;
        drop_();
      } else {
        setOver(false);
      }
    },
    onCancel: () => setOver(false),
  });

  const count = countOf(drop);
  const name = chipName(drop);
  const label = isFolder(drop)
    ? `Drop the folder ${name} — ${count} file${count === 1 ? "" : "s"} — onto the upload zone`
    : isBundle(drop)
      ? `Drop ${count} files onto the upload zone`
      : `Drop ${name} onto the upload zone`;

  return (
    <button
      type="button"
      {...handlers}
      onClick={() => {
        if (dragged.current) {
          dragged.current = false;
          return;
        }
        drop_();
      }}
      aria-label={label}
      className={cn(CHIP, draft && CHIP_DRAGGING)}
      style={draft ? { transform: `translate3d(${draft.dx}px, ${draft.dy}px, 0)` } : undefined}
    >
      {/* `flex`, not a bare inline span: the badge anchors to this box, and an inline parent gives it
          the text line's box rather than the tile's. */}
      <span className="relative flex">
        <DropGlyph drop={drop} active={draft?.over ?? false} />
        {/* A single file needs no count — the name already says one. */}
        {count > 1 ? (
          <Badge size="sm" shape="pill" color="neutral" className="pointer-events-none absolute -top-1 -right-2">
            {count}
          </Badge>
        ) : null}
      </span>
      <span className="line-clamp-2 text-xs font-medium break-words text-secondary">{name}</span>
    </button>
  );
}

export interface DragFileTrayProps {
  /** The fake droppables to offer, left to right — a file, a bundle of files, or a folder. */
  items: readonly MockDrop[];
  /** Wrapper around the `<Dropzone>` whose surface receives the synthesized events. */
  zoneRef: React.RefObject<HTMLElement | null>;
  /** The line above the chips. `null` drops it — for a block whose own description already says
   *  what the chips are. */
  caption?: React.ReactNode;
  /** Layout/spacing only. */
  className?: string;
}

export function DragFileTray({ items, zoneRef, caption = "Drag one onto the zone, or press it", className }: DragFileTrayProps) {
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      {caption ? <p className="text-xs text-tertiary">{caption}</p> : null}
      <div className="flex flex-wrap items-start gap-1">
        {items.map((drop) => (
          <DropChip key={chipName(drop)} drop={drop} zoneRef={zoneRef} />
        ))}
      </div>
    </div>
  );
}
