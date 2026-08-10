import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { FileList } from "./FileList";

import type { UploadFile } from "./shared";

const uploading: UploadFile = { id: "1", name: "report.pdf", size: 1_992_294, status: "uploading", progress: 37, type: "application/pdf" };
const complete: UploadFile = { id: "2", name: "photo.png", size: 720_896, status: "complete", type: "image/png" };
const failed: UploadFile = { id: "3", name: "archive.zip", size: 5000, status: "failed", type: "application/zip" };

const tokens = (el: Element) => (el.getAttribute("class") ?? "").split(/\s+/);
const rows = () => screen.getAllByRole("listitem");

afterEach(() => {
  vi.restoreAllMocks();
});

describe("FileList — the shell", () => {
  // #1 — the Dropzone above is already the empty state
  it("renders NOTHING for an empty list — no `<ul>`, no placeholder", () => {
    const { container } = render(<FileList files={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it("renders a real `<ul>` of `<li>`s, not a div with role=list", () => {
    const { container } = render(<FileList files={[uploading, complete]} />);
    expect(container.firstElementChild?.tagName).toBe("UL");
    expect(rows()).toHaveLength(2);
    expect(rows()[0]?.tagName).toBe("LI");
  });

  // #15
  it("puts `className` on the `<ul>`, never on a row", () => {
    const { container } = render(<FileList files={[uploading]} className="mt-6" />);
    expect(container.firstElementChild?.className).toContain("mt-6");
    expect(rows()[0]?.className).not.toContain("mt-6");
  });

  // #13 — keyed on `id`: a reorder must MOVE a row, not remount it
  it("keys rows on `id`, so reordering does not remount them", () => {
    const { rerender } = render(<FileList files={[uploading, complete]} />);
    const first = rows()[0];

    rerender(<FileList files={[complete, uploading]} />);
    expect(rows()[1]).toBe(first);
  });

  // #14 — a `border` grows the box 2px; match WHOLE tokens, since "ring-2" contains "ring-"
  it("draws its edge with `ring-*`, never `border-*`", () => {
    render(<FileList files={[uploading, failed]} />);
    for (const row of rows()) {
      expect(tokens(row)).toContain("ring-inset");
      expect(tokens(row).some((t) => /^border(-|$)/.test(t))).toBe(false);
    }
  });
});

describe("FileList — the affordance table", () => {
  // #2 — the contradiction test. The reference derives `isComplete = progress === 100`, so a file
  //      the server rejected at 100% renders as complete AND failed.
  it("reads STATUS and only status — `progress: 100` while uploading still shows Cancel", async () => {
    const onCancel = vi.fn();
    const onRemove = vi.fn();
    const pinned: UploadFile = { ...uploading, progress: 100 };

    render(<FileList files={[pinned]} onCancel={onCancel} onRemove={onRemove} />);

    expect(screen.getByText("Uploading…")).toBeInTheDocument();
    expect(screen.queryByText("Complete")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /cancel/i }));
    expect(onCancel).toHaveBeenCalledWith(pinned);
    expect(onRemove).not.toHaveBeenCalled();
  });

  // #3
  it("omits the affordance entirely when its callback is absent — never a disabled ghost", () => {
    render(<FileList files={[uploading, complete, failed]} />);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });

  // #4 — five rows must not announce five identical buttons
  it("puts the file name in every affordance's accessible name", () => {
    render(<FileList files={[uploading, complete, failed]} onCancel={vi.fn()} onRemove={vi.fn()} />);

    const names = screen.getAllByRole("button").map((b) => b.getAttribute("aria-label"));
    expect(names).toEqual(["Cancel report.pdf", "Remove photo.png", "Remove archive.zip"]);
    expect(new Set(names).size).toBe(3);
  });

  // #5
  it("routes cancel to the uploading row and remove to the others", async () => {
    const onCancel = vi.fn();
    const onRemove = vi.fn();
    render(<FileList files={[uploading, complete]} onCancel={onCancel} onRemove={onRemove} />);

    await userEvent.click(screen.getByRole("button", { name: "Cancel report.pdf" }));
    expect(onCancel).toHaveBeenCalledWith(uploading);
    expect(onRemove).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Remove photo.png" }));
    expect(onRemove).toHaveBeenCalledWith(complete);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("offers no cancel on a complete row, and no remove on an uploading one", () => {
    render(<FileList files={[uploading, complete]} onCancel={vi.fn()} onRemove={vi.fn()} />);
    expect(screen.queryByRole("button", { name: "Cancel photo.png" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Remove report.pdf" })).not.toBeInTheDocument();
  });

  // #6
  it("shows Try again only on a failed row, and calls onRetry with THAT row", async () => {
    const onRetry = vi.fn();
    render(<FileList files={[uploading, complete, failed]} onRetry={onRetry} />);

    const retry = screen.getAllByRole("button", { name: "Try again" });
    expect(retry).toHaveLength(1);

    await userEvent.click(retry[0]!);
    expect(onRetry).toHaveBeenCalledWith(failed);
  });

  it("omits Try again when onRetry is absent", () => {
    render(<FileList files={[failed]} />);
    expect(screen.queryByRole("button", { name: "Try again" })).not.toBeInTheDocument();
  });
});

describe("FileList — treatments", () => {
  // #7
  it("renders exactly one `<Progress>` per uploading row in `bar`, and none in `fill`", () => {
    const { rerender } = render(<FileList files={[uploading, complete, failed]} />);
    // The bar treatment's only progressbar is the uploading row's.
    expect(screen.getAllByRole("progressbar")).toHaveLength(1);
    expect(screen.getByRole("progressbar")).toHaveAccessibleName("Uploading report.pdf");

    rerender(<FileList files={[uploading, complete, failed]} treatment="fill" />);
    // `fill` has one per ROW — the wash itself — and never a `<Progress>` track.
    const bars = screen.getAllByRole("progressbar");
    expect(bars).toHaveLength(3);
    // The wash is NEUTRAL. Token-matched, not `includes()` — "bg-secondary" is a substring of
    // "bg-secondary-solid", so a substring probe would pass on the wrong role.
    expect(bars.every((b) => b.className.split(/\s+/).includes("bg-secondary"))).toBe(true);
  });

  // #8
  it("puts the ARIA value trio on the fill layer, which is the only thing carrying it", () => {
    render(<FileList files={[uploading]} treatment="fill" />);
    const wash = screen.getByRole("progressbar");

    expect(wash).toHaveAttribute("aria-valuenow", "37");
    expect(wash).toHaveAttribute("aria-valuemin", "0");
    expect(wash).toHaveAttribute("aria-valuemax", "100");
    expect(wash.style.transform).toBe("translateX(-63%)");
  });

  it("reads a COMPLETE row as 100% in `fill`, even with no `progress` on the row", () => {
    // A finished upload is 100% by arithmetic. Without that, a complete row carrying no `progress`
    // read "0%" next to a check mark.
    render(<FileList files={[complete]} treatment="fill" />);
    expect(screen.getByText("100%")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "100");
  });

  it("reads a bare percentage in `fill` and the status word in `bar`", () => {
    const { rerender } = render(<FileList files={[uploading]} />);
    expect(screen.getByText("Uploading…")).toBeInTheDocument();

    rerender(<FileList files={[uploading]} treatment="fill" />);
    expect(screen.getByText("37%")).toBeInTheDocument();
    expect(screen.queryByText("Uploading…")).not.toBeInTheDocument();
  });

  // #9 — `<Progress>` dev-warns without an accessible name
  it("gives its `<Progress>` a name, so no dev warning fires", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<FileList files={[uploading]} />);
    expect(warn).not.toHaveBeenCalled();
  });
});

describe("FileList — the failed row", () => {
  // #10
  it("replaces the size line with `error`, and restores the size when it clears", () => {
    const { rerender } = render(<FileList files={[{ ...failed, error: "Server refused the upload." }]} />);
    expect(screen.getByText("Server refused the upload.")).toBeInTheDocument();
    expect(screen.queryByText("5 KB")).not.toBeInTheDocument();

    rerender(<FileList files={[failed]} />);
    expect(screen.getByText("Upload failed")).toBeInTheDocument();

    rerender(<FileList files={[{ ...failed, status: "complete" }]} />);
    expect(screen.getByText("5 KB")).toBeInTheDocument();
  });

  it("rings a failed row in error, and a healthy one in the default edge", () => {
    render(<FileList files={[complete, failed]} />);
    expect(tokens(rows()[0]!)).toContain("ring-secondary");
    // `ring-error_subtle`, not `ring-error` — only the former is a DECLARED role. This assertion
    // can only prove the string; that it names a real token is what theme.css has to hold up.
    expect(tokens(rows()[1]!)).toContain("ring-error_subtle");
  });
});

describe("FileList — the glyph", () => {
  // #11 — the caller's node is never `aria-hidden`-wrapped; that is a one-way door
  it("hands `fileIcon` the row and leaves its return reachable", () => {
    const fileIcon = vi.fn((f) => <span>glyph for {f.name}</span>);
    render(<FileList files={[uploading]} fileIcon={fileIcon} />);

    expect(fileIcon).toHaveBeenCalledWith(uploading);
    const node = screen.getByText(/glyph for report\.pdf/);
    expect(node.closest("[aria-hidden]")).toBeNull();
  });

  // #12 — our OWN chrome hides itself: the row's `<p>` already says the file name
  it("hides the default glyph from the accessibility tree", () => {
    render(<FileList files={[uploading]} />);
    expect(rows()[0]?.querySelector('[aria-hidden="true"]')).toBeInTheDocument();
  });

  it("reads the file NAME when the MIME is a vendor subtree, not the literal subtype", () => {
    // `application/vnd.ms-excel` is what a browser reports for an .xlsx. Reading it literally
    // printed a `VND.` chip in the neutral tone on every Office file.
    render(<FileList files={[{ id: "x", name: "q3-forecast.xlsx", size: 1024, status: "complete", type: "application/vnd.ms-excel" }]} />);
    expect(screen.getByText("xlsx")).toBeInTheDocument();
    expect(screen.queryByText(/vnd/i)).not.toBeInTheDocument();
  });
});

describe("FileList — accessibility", () => {
  const every = [uploading, complete, failed];

  // #16
  it.each([["bar"], ["fill"]] as const)("has no axe violations in the %s treatment across all three states", async (treatment) => {
    const { container } = render(<FileList files={every} treatment={treatment} onCancel={vi.fn()} onRemove={vi.fn()} onRetry={vi.fn()} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("has no axe violations with no callbacks at all", async () => {
    const { container } = render(<FileList files={every} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
