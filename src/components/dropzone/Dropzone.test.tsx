import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { Dropzone } from "./Dropzone";

import type { DropEntry, EntryReader } from "./entries";

/* ── helpers ─────────────────────────────────────────────────────────────────────────────────
 *
 * jsdom has neither `DataTransfer` nor `webkitGetAsEntry`, so a drop has to be synthesised. Two
 * shapes are needed and they exercise different code paths:
 *   · `flatTransfer` has NO `items`, which is what a browser without the entries API looks like —
 *     `readDropContents` falls back to `dataTransfer.files`;
 *   · `entryTransfer` has `items`, and the test supplies its own `_readEntry` fake tree. */

function file(name: string, { size = 1024, type = "" } = {}): File {
  const f = new File([""], name, { type });
  Object.defineProperty(f, "size", { value: size });
  return f;
}

function flatTransfer(files: File[]) {
  return { files, items: undefined, dropEffect: "none" };
}

/** One `items` slot per entry, plus the reader that hands the fake tree back. */
function entryTransfer(entries: DropEntry[]): { dataTransfer: object; readEntry: EntryReader } {
  const items = entries.map(() => ({ kind: "file", getAsFile: () => null }));
  let cursor = 0;
  return {
    dataTransfer: { files: [], items, dropEffect: "none" },
    readEntry: () => entries[cursor++] ?? null,
  };
}

function fileEntry(name: string): DropEntry {
  return { isFile: true, name, file: (ok) => ok(file(name)) };
}

function directoryEntry(name: string, children: DropEntry[]): DropEntry {
  return {
    isDirectory: true,
    name,
    createReader: () => {
      let served = false;
      return {
        // The real API pages; a second call must come back empty or the walk never terminates.
        readEntries: (ok) => {
          ok(served ? [] : children);
          served = true;
        },
      };
    },
  };
}

const surface = () => screen.getByRole("button", { name: /click to upload/i });

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Dropzone — the frame contract", () => {
  // #1 — the 11 shared props are declared AND forwarded (`pnpm field:check` proves the source
  //      shape; this proves the rendered result)
  it("renders every piece of frame chrome it is given", () => {
    render(<Dropzone label="Attachments" tooltip="What to attach" hint="PDF up to 10 MB" required />);

    expect(screen.getByText("Attachments")).toBeInTheDocument();
    expect(screen.getByText("*")).toBeInTheDocument();
    expect(screen.getByText("PDF up to 10 MB")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "What to attach" })).toBeInTheDocument();
  });

  it("suppresses the visible asterisk under hideRequiredIndicator while keeping the semantics", () => {
    render(<Dropzone label="Attachments" required hideRequiredIndicator />);
    expect(screen.queryByText("*")).not.toBeInTheDocument();
    expect(surface()).toHaveAccessibleName(/required/i);
  });

  // #2
  it("treats a non-empty error as invalid without `invalid` being set", () => {
    render(<Dropzone label="Attachments" error="At least one file is required." />);
    expect(screen.getByText("At least one file is required.")).toBeInTheDocument();
    expect(surface()).toHaveAttribute("aria-invalid", "true");
    expect(surface().className).toContain("ring-error_subtle");
  });

  it("does NOT treat an empty error string as invalid", () => {
    render(<Dropzone label="Attachments" error="" />);
    expect(surface()).not.toHaveAttribute("aria-invalid");
  });

  // #3
  it("hides the hint while an error shows", () => {
    const { rerender } = render(<Dropzone label="A" hint="PDF up to 10 MB" />);
    expect(screen.getByText("PDF up to 10 MB")).toBeInTheDocument();

    rerender(<Dropzone label="A" hint="PDF up to 10 MB" error="Too big." />);
    expect(screen.queryByText("PDF up to 10 MB")).not.toBeInTheDocument();
    expect(screen.getByText("Too big.")).toBeInTheDocument();
  });

  it("points the surface at whichever message is showing", () => {
    const { rerender } = render(<Dropzone label="A" hint="PDF up to 10 MB" />);
    expect(surface().getAttribute("aria-describedby")).toBe(screen.getByText("PDF up to 10 MB").id);

    rerender(<Dropzone label="A" hint="PDF up to 10 MB" error="Too big." />);
    expect(surface().getAttribute("aria-describedby")).toBe(screen.getByText("Too big.").id);
  });

  it("names the surface from the label PLUS its own text, not one or the other", () => {
    render(<Dropzone label="Attachments" />);
    expect(surface()).toHaveAccessibleName(/Attachments/);
    expect(surface()).toHaveAccessibleName(/Click to upload/);
  });

  // #16
  it("puts `className` on the field column, never on the surface", () => {
    const { container } = render(<Dropzone label="A" className="max-w-56" />);
    expect(container.firstElementChild?.className).toContain("max-w-56");
    expect(surface().className).not.toContain("max-w-56");
  });

  // #17
  it("fills its column by default and opts out on `fullWidth={false}`", () => {
    const { container, rerender } = render(<Dropzone label="A" />);
    expect(container.firstElementChild?.className).toContain("w-full");

    rerender(<Dropzone label="A" fullWidth={false} />);
    expect(container.firstElementChild?.className).toContain("w-auto");
  });
});

describe("Dropzone — the target", () => {
  // #4 — the nested-button trap. The reference puts a real `<Button>` inside its `<label>`.
  it("is exactly ONE focusable element — nothing interactive is nested inside it", () => {
    render(<Dropzone />);
    expect(screen.getAllByRole("button")).toHaveLength(1);
  });

  // #5
  it.each([["{Enter}"], [" "]])("opens the picker on %s", async (key) => {
    const user = userEvent.setup();
    const click = vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(() => {});

    render(<Dropzone label="A" />);
    surface().focus();
    await user.keyboard(key);

    expect(click).toHaveBeenCalledTimes(1);
  });

  it("opens the picker on click", async () => {
    const user = userEvent.setup();
    const click = vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(() => {});

    render(<Dropzone label="A" />);
    await user.click(surface());

    expect(click).toHaveBeenCalledTimes(1);
  });

  // #15 — inherited from `FileTrigger`; assert it survives the composition
  it("re-fires onFilesChange when the SAME file is picked twice", () => {
    const onFilesChange = vi.fn();
    render(<Dropzone label="A" onFilesChange={onFilesChange} />);

    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    const picked = file("report.pdf");
    Object.defineProperty(input, "files", { value: [picked], configurable: true });

    fireEvent.change(input);
    fireEvent.change(input);

    expect(onFilesChange).toHaveBeenCalledTimes(2);
  });
});

describe("Dropzone — the drag counter", () => {
  // #6 — the one that actually bites. The reference clears its ring on every internal boundary.
  it("keeps the drag ring while the pointer crosses onto a CHILD", () => {
    render(<Dropzone label="A" />);
    const zone = surface();
    const child = zone.firstElementChild as HTMLElement;

    fireEvent.dragEnter(zone);
    expect(zone).toHaveAttribute("data-dragging");

    fireEvent.dragEnter(child);
    fireEvent.dragLeave(zone);
    expect(zone).toHaveAttribute("data-dragging");

    fireEvent.dragLeave(child);
    expect(zone).not.toHaveAttribute("data-dragging");
  });

  // #7
  it("resets the depth counter on drop, however unbalanced the enters were", () => {
    render(<Dropzone label="A" />);
    const zone = surface();

    fireEvent.dragEnter(zone);
    fireEvent.dragEnter(zone);
    fireEvent.dragEnter(zone);
    expect(zone).toHaveAttribute("data-dragging");

    fireEvent.drop(zone, { dataTransfer: flatTransfer([]) });
    expect(zone).not.toHaveAttribute("data-dragging");
  });

  // #8 — without this the browser navigates away to the dropped file
  it("preventDefaults dragover and asks for the copy cursor", () => {
    render(<Dropzone label="A" />);
    const dataTransfer = flatTransfer([]);
    const event = new Event("dragover", { bubbles: true, cancelable: true });
    Object.defineProperty(event, "dataTransfer", { value: dataTransfer });

    fireEvent(surface(), event);

    expect(event.defaultPrevented).toBe(true);
    expect(dataTransfer.dropEffect).toBe("copy");
  });
});

describe("Dropzone — what a drop reports", () => {
  // #9
  it("fires onFilesChange once and onReject NOT AT ALL for a clean drop", async () => {
    const onFilesChange = vi.fn();
    const onReject = vi.fn();
    render(<Dropzone label="A" accept=".pdf" onFilesChange={onFilesChange} onReject={onReject} />);

    fireEvent.drop(surface(), { dataTransfer: flatTransfer([file("a.pdf"), file("b.pdf")]) });
    await vi.waitFor(() => expect(onFilesChange).toHaveBeenCalledTimes(1));

    expect(onFilesChange.mock.calls[0]?.[0]).toHaveLength(2);
    expect(onReject).not.toHaveBeenCalled();
  });

  // #10 + #11
  it("fires BOTH once for a mixed drop, with no file in both", async () => {
    const onFilesChange = vi.fn();
    const onReject = vi.fn();
    render(<Dropzone label="A" accept=".pdf" onFilesChange={onFilesChange} onReject={onReject} />);

    const good = file("a.pdf");
    const bad = file("b.exe");
    fireEvent.drop(surface(), { dataTransfer: flatTransfer([good, bad]) });
    await vi.waitFor(() => expect(onReject).toHaveBeenCalledTimes(1));

    expect(onFilesChange).toHaveBeenCalledTimes(1);
    expect(onFilesChange.mock.calls[0]?.[0]).toEqual([good]);
    expect(onReject.mock.calls[0]?.[0]).toEqual([{ file: bad, reason: "type" }]);
  });

  it("never fires onReject with an empty array", async () => {
    const onFilesChange = vi.fn();
    const onReject = vi.fn();
    render(<Dropzone label="A" onFilesChange={onFilesChange} onReject={onReject} />);

    fireEvent.drop(surface(), { dataTransfer: flatTransfer([]) });
    fireEvent.drop(surface(), { dataTransfer: flatTransfer([file("a.pdf")]) });
    await vi.waitFor(() => expect(onFilesChange).toHaveBeenCalledTimes(1));

    expect(onReject).not.toHaveBeenCalled();
  });

  // #14
  it("counts `fileCount` against `maxFiles` — the bound is the LIST, not one drop", async () => {
    const onFilesChange = vi.fn();
    const onReject = vi.fn();
    render(<Dropzone label="A" maxFiles={4} fileCount={3} onFilesChange={onFilesChange} onReject={onReject} />);

    fireEvent.drop(surface(), { dataTransfer: flatTransfer([file("a.pdf"), file("b.pdf")]) });
    await vi.waitFor(() => expect(onReject).toHaveBeenCalledTimes(1));

    expect(onFilesChange.mock.calls[0]?.[0]).toHaveLength(1);
    expect(onReject.mock.calls[0]?.[0]).toEqual([{ file: expect.anything(), reason: "count" }]);
  });

  it("re-checks `accept` on drop, because a drop bypasses the picker dialog entirely", async () => {
    const onReject = vi.fn();
    render(<Dropzone label="A" accept="image/*" onReject={onReject} />);

    fireEvent.drop(surface(), { dataTransfer: flatTransfer([file("a.pdf", { type: "application/pdf" })]) });
    await vi.waitFor(() => expect(onReject).toHaveBeenCalledTimes(1));

    expect(onReject.mock.calls[0]?.[0][0].reason).toBe("type");
  });

  // #12
  it("blocks click, keyboard AND drop while disabled", async () => {
    const user = userEvent.setup();
    const onFilesChange = vi.fn();
    const click = vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(() => {});

    render(<Dropzone label="A" disabled onFilesChange={onFilesChange} />);
    const zone = screen.getByRole("button", { name: /click to upload/i });

    await user.click(zone);
    zone.focus();
    await user.keyboard("{Enter}");
    fireEvent.dragEnter(zone);
    fireEvent.drop(zone, { dataTransfer: flatTransfer([file("a.pdf")]) });

    expect(click).not.toHaveBeenCalled();
    expect(onFilesChange).not.toHaveBeenCalled();
    expect(zone).not.toHaveAttribute("data-dragging");
    expect(zone).toBeDisabled();
  });
});

describe("Dropzone — folders", () => {
  // #13 — a dropped folder must never be SILENCE
  it("rejects a dropped folder as `directory` when acceptDirectory is off", async () => {
    const onReject = vi.fn();
    const onFilesChange = vi.fn();
    const { dataTransfer, readEntry } = entryTransfer([directoryEntry("invoices", [fileEntry("a.pdf")])]);

    render(<Dropzone label="A" onReject={onReject} onFilesChange={onFilesChange} _readEntry={readEntry} />);
    fireEvent.drop(surface(), { dataTransfer });
    await vi.waitFor(() => expect(onReject).toHaveBeenCalledTimes(1));

    expect(onReject.mock.calls[0]?.[0]).toEqual([{ file: expect.objectContaining({ name: "invoices" }), reason: "directory" }]);
    expect(onFilesChange).not.toHaveBeenCalled();
  });

  it("walks a folder recursively when acceptDirectory is on", async () => {
    const onFilesChange = vi.fn();
    const onReject = vi.fn();
    const tree = directoryEntry("invoices", [fileEntry("a.pdf"), directoryEntry("2026", [fileEntry("b.pdf"), fileEntry("c.pdf")])]);
    const { dataTransfer, readEntry } = entryTransfer([tree]);

    render(<Dropzone label="A" acceptDirectory onFilesChange={onFilesChange} onReject={onReject} _readEntry={readEntry} />);
    fireEvent.drop(surface(), { dataTransfer });
    await vi.waitFor(() => expect(onFilesChange).toHaveBeenCalledTimes(1));

    expect(onFilesChange.mock.calls[0]?.[0].map((f: File) => f.name)).toEqual(["a.pdf", "b.pdf", "c.pdf"]);
    expect(onReject).not.toHaveBeenCalled();
  });

  it("still applies every rule to the files a walk produced", async () => {
    const onFilesChange = vi.fn();
    const onReject = vi.fn();
    const tree = directoryEntry("mixed", [fileEntry("a.pdf"), fileEntry("b.exe")]);
    const { dataTransfer, readEntry } = entryTransfer([tree]);

    render(<Dropzone label="A" acceptDirectory accept=".pdf" onFilesChange={onFilesChange} onReject={onReject} _readEntry={readEntry} />);
    fireEvent.drop(surface(), { dataTransfer });
    await vi.waitFor(() => expect(onReject).toHaveBeenCalledTimes(1));

    expect(onFilesChange.mock.calls[0]?.[0].map((f: File) => f.name)).toEqual(["a.pdf"]);
    expect(onReject.mock.calls[0]?.[0][0].reason).toBe("type");
  });
});

describe("Dropzone — dev warnings", () => {
  it("warns on an `accept` entry that can never match, instead of absorbing it", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Dropzone label="A" accept="pdf" />);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("`pdf`"));
  });

  it("stays quiet for a well-formed grammar", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Dropzone label="A" accept=".pdf,image/*" />);
    expect(warn).not.toHaveBeenCalled();
  });
});

describe("Dropzone — accessibility", () => {
  // #18
  it("has no axe violations when idle", async () => {
    const { container } = render(<Dropzone label="Attachments" hint="PDF up to 10 MB" />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no axe violations while disabled", async () => {
    const { container } = render(<Dropzone label="Attachments" disabled />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no axe violations while invalid with an error", async () => {
    const { container } = render(<Dropzone label="Attachments" error="At least one file is required." required />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no axe violations with a label and a tooltip", async () => {
    const { container } = render(<Dropzone label="Attachments" tooltip="What to attach" tooltipDescription="PDF or images" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
