/* The directory-walk SEAM.
 *
 * `DataTransferItem.webkitGetAsEntry()` is non-standard and **absent in jsdom** — there is no
 * `DataTransfer` there either — so a recursive folder drop cannot be unit-tested at all. That is
 * why the traversal lives behind one function with an injectable entry reader: `bucketFiles` and
 * `isFileTypeAccepted` stay pure and testable in Vitest, a fake tree exercises this file's logic,
 * and the REAL path is proven in `tests/visual/dropzone-drop.spec.ts` against a real browser.
 *
 * Not public. `Dropzone` takes an internal `__readEntry` override rather than a prop, because a
 * public seam here would be a second data channel into the same drop.
 */

/* The `FileSystem*Entry` DOM types are only present when a TS `lib` includes them, and they are
 * non-standard besides. Declaring the two shapes we actually touch keeps this file honest about how
 * little of that API it uses, and keeps the fake tree in the tests trivial to write. */

export interface DropFileEntry {
  isFile: true;
  isDirectory?: false;
  name: string;
  file: (onSuccess: (file: File) => void, onError?: (error: unknown) => void) => void;
}

export interface DropDirectoryEntry {
  isFile?: false;
  isDirectory: true;
  name: string;
  createReader: () => { readEntries: (onSuccess: (entries: DropEntry[]) => void, onError?: (error: unknown) => void) => void };
}

export type DropEntry = DropFileEntry | DropDirectoryEntry;

/** Reads the filesystem entry behind one dragged item, or `null` where the platform has no such API. */
export type EntryReader = (item: DataTransferItem) => DropEntry | null;

/** What one drop turned out to contain. */
export interface DropContents {
  /** Every real file, in drop order, with a walked folder's files inlined after their folder's slot. */
  files: File[];
  /** Folders that were dropped but NOT walked, by name. A dropped folder is never silently
   *  swallowed: `Dropzone` turns each of these into a `"directory"` rejection so the caller can say
   *  "folders aren't supported" instead of showing nothing at all. */
  directories: string[];
}

/** The platform reader. Guarded because the method is absent in jsdom and in older engines. */
export const readEntryFromItem: EntryReader = (item) => {
  const get = (item as DataTransferItem & { webkitGetAsEntry?: () => DropEntry | null }).webkitGetAsEntry;
  if (typeof get !== "function") return null;
  try {
    return get.call(item) ?? null;
  } catch {
    return null;
  }
};

function entryFile(entry: DropFileEntry): Promise<File | null> {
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

/** ONE `readEntries()` call. The API is deliberately paginated — Chrome returns at most 100 entries
 *  per call — so a caller must keep asking until it answers with an empty array. */
function readBatch(reader: ReturnType<DropDirectoryEntry["createReader"]>): Promise<DropEntry[]> {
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

/** Depth ceiling. A symlink loop or a pathological tree would otherwise never terminate, and no real
 *  attachment folder is 32 deep. */
const MAX_DEPTH = 32;

async function walkDirectory(entry: DropDirectoryEntry, depth: number): Promise<File[]> {
  if (depth > MAX_DEPTH) return [];

  const reader = entry.createReader();
  const out: File[] = [];

  // `readEntries` pages. Loop until a call comes back empty.
  for (;;) {
    const batch = await readBatch(reader);
    if (batch.length === 0) break;

    for (const child of batch) {
      if (child.isDirectory) {
        out.push(...(await walkDirectory(child as DropDirectoryEntry, depth + 1)));
      } else {
        const file = await entryFile(child as DropFileEntry);
        if (file) out.push(file);
      }
    }
  }

  return out;
}

/**
 * Flatten a `DataTransfer` into files, walking directories when `recursive`.
 *
 * Falls back to `dataTransfer.files` whenever the entries API is unavailable — which is what jsdom,
 * and any browser without `webkitGetAsEntry`, gets. In that mode a dropped folder is invisible to
 * us (the platform reports no files for it), so `directories` comes back empty rather than guessed.
 */
export async function readDropContents(dt: DataTransfer, recursive: boolean, readEntry: EntryReader = readEntryFromItem): Promise<DropContents> {
  const items = dt.items ? [...dt.items] : [];
  const entries = items.filter((item) => item.kind === "file").map((item) => readEntry(item));

  // No entries API at all (jsdom, older Safari): the flat list is everything we can know.
  // `[].every()` is `true`, so an items-less drop takes this path too — which is the point: it is
  // exactly the shape a browser without the entries API (and jsdom) presents.
  if (entries.every((entry) => entry === null)) {
    return { files: dt.files ? [...dt.files] : [], directories: [] };
  }

  const files: File[] = [];
  const directories: string[] = [];

  for (const [index, entry] of entries.entries()) {
    if (!entry) {
      // A mixed drop where ONE item had no entry — take the plain file for that slot.
      const fallback = items[index]?.getAsFile();
      if (fallback) files.push(fallback);
      continue;
    }
    if (entry.isDirectory) {
      if (recursive) files.push(...(await walkDirectory(entry as DropDirectoryEntry, 1)));
      else directories.push(entry.name);
      continue;
    }
    const file = await entryFile(entry as DropFileEntry);
    if (file) files.push(file);
  }

  return { files, directories };
}
