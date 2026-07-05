import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { axe } from "vitest-axe";

import { FileInput, FileUploadTrigger } from "./FileInput";

function getFileInput(container: HTMLElement): HTMLInputElement {
  const input = container.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) throw new Error("file input not found");
  return input;
}

/** The filename segment = the readOnly display input's wrapper div. */
function getSegment(container: HTMLElement): HTMLElement {
  const display = container.querySelector<HTMLInputElement>("input[readonly]");
  if (!display?.parentElement) throw new Error("filename segment not found");
  return display.parentElement;
}

describe("FileInput", () => {
  it("associates the label with the focusable readOnly filename field; the real file input stays hidden", () => {
    const { container } = render(<FileInput label="Upload" />);
    const display = screen.getByLabelText("Upload") as HTMLInputElement;
    expect(display).toHaveProperty("readOnly", true);
    expect(display.className).toContain("cursor-pointer");
    expect(display).not.toHaveAttribute("tabindex", "-1"); // tab-focusable

    const file = getFileInput(container);
    expect(file).toHaveAttribute("aria-hidden", "true");
    expect(file).toHaveAttribute("tabindex", "-1");
    expect(file.className).toContain("sr-only");
  });

  it("shows the UUI default placeholder + button label, then the selected filename", async () => {
    const user = userEvent.setup();
    const { container } = render(<FileInput label="Upload" />);
    expect(screen.getByPlaceholderText("Choose a file")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Upload" })).toBeInTheDocument();

    await user.upload(getFileInput(container), new File(["x"], "resume.pdf", { type: "application/pdf" }));
    expect((screen.getByLabelText("Upload") as HTMLInputElement).value).toBe("resume.pdf");
  });

  it("summarizes multiple files", async () => {
    const user = userEvent.setup();
    const { container } = render(<FileInput label="Upload" multiple />);
    await user.upload(getFileInput(container), [new File(["a"], "a.png"), new File(["b"], "b.png")]);
    expect((screen.getByLabelText("Upload") as HTMLInputElement).value).toBe("2 files selected");
  });

  it("clicking the filename field opens the dialog and clears first (re-selecting the same file re-fires)", async () => {
    const user = userEvent.setup();
    const { container } = render(<FileInput label="Upload" />);
    const file = getFileInput(container);
    await user.upload(file, new File(["x"], "resume.pdf"));
    expect(file.value).not.toBe("");

    const click = vi.spyOn(file, "click");
    await user.click(screen.getByLabelText("Upload"));
    expect(click).toHaveBeenCalledOnce();
    expect(file.value).toBe(""); // cleared before .click() — UUI handleClick
  });

  it("renders the trigger as a full-size attached secondary Button per size", () => {
    for (const [size, h] of [
      ["sm", "h-9"],
      ["md", "h-10"],
      ["lg", "h-11"],
    ] as const) {
      const { container, unmount } = render(<FileInput label="Upload" size={size} />);
      expect(getSegment(container).className).toContain(h);
      const trigger = screen.getByRole("button", { name: "Upload" });
      expect(trigger.className).toContain(h); // full field size, not two below
      expect(trigger.className).toContain("-ml-px");
      expect(trigger.className).toContain("rounded-l-none");
      unmount();
    }
  });

  it("scopes the focus ring to the filename segment (error ring when invalid)", () => {
    const { container, rerender } = render(<FileInput label="Upload" />);
    const segment = getSegment(container);
    expect(segment.className).toContain("focus-within:ring-2");
    expect(segment.className).toContain("ring-border-strong");
    expect(segment.className).toContain("focus-within:ring-ring");

    rerender(<FileInput label="Upload" invalid />);
    expect(getSegment(container).className).toContain("ring-border-error");
    expect(getSegment(container).className).toContain("focus-within:ring-ring-error");
  });

  it("loading: spinner + pr-9 + aria-busy, but NOTHING is disabled or faded (UUI)", () => {
    const { container } = render(<FileInput label="Upload" loading />);
    const spinner = container.querySelector("svg.pointer-events-none");
    expect(spinner).not.toBeNull();
    expect(spinner!.getAttribute("class")).toContain("text-fg-quaternary");

    const display = screen.getByLabelText("Upload") as HTMLInputElement;
    expect(display).toHaveAttribute("aria-busy", "true");
    expect(display.className).toContain("pr-9");
    expect(display).not.toBeDisabled();
    expect(screen.getByRole("button", { name: "Upload" })).not.toBeDisabled();
    expect(getSegment(container).className).not.toContain("opacity-50");
  });

  it("disabled: each segment fades once; the trigger neutralizes its own opacity", () => {
    const { container } = render(<FileInput label="Upload" disabled />);
    const segment = getSegment(container);
    expect(segment.className).toContain("opacity-50");
    expect(segment.className).toContain("cursor-not-allowed");

    const trigger = screen.getByRole("button", { name: "Upload" });
    expect(trigger).toBeDisabled();
    expect(trigger.className).toContain("disabled:opacity-100"); // no double-fade
    expect(trigger.parentElement!.className).toContain("opacity-50"); // wrapper fades once
  });

  it("error: renders the message, hides the hint, marks invalid, and reddens the asterisk", () => {
    render(<FileInput label="Upload" required hint="Max 2MB" error="Required" />);
    expect(screen.getByText("Required")).toBeInTheDocument();
    expect(screen.queryByText("Max 2MB")).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Upload/)).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("*").className).toContain("text-fg-error");
  });

  it("invalid alone keeps the hint visible", () => {
    render(<FileInput label="Upload" invalid hint="Max 2MB" />);
    expect(screen.getByText("Max 2MB")).toBeInTheDocument();
    expect(screen.getByLabelText("Upload")).toHaveAttribute("aria-invalid", "true");
  });

  it("forwards name/required/accept/multiple to the real file input (form integration)", () => {
    const { container } = render(<FileInput label="Upload" name="attachment" required accept="image/*" multiple />);
    const file = getFileInput(container);
    expect(file).toHaveAttribute("name", "attachment");
    expect(file).toBeRequired();
    expect(file).toHaveAttribute("accept", "image/*");
    expect(file).toHaveAttribute("multiple");
  });

  it("has no axe violations (valid + invalid + loading)", async () => {
    const { container } = render(
      <div>
        <FileInput label="Avatar" accept="image/*" hint="PNG or JPG" />
        <FileInput label="Doc" error="Required" />
        <FileInput label="Busy" loading />
      </div>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("FileUploadTrigger", () => {
  it("opens the hidden file input from any trigger and reports the selection", async () => {
    const user = userEvent.setup();
    const onFilesChange = vi.fn();
    const { container } = render(<FileUploadTrigger onFilesChange={onFilesChange}>Pick</FileUploadTrigger>);

    const file = getFileInput(container);
    const click = vi.spyOn(file, "click");
    await user.click(screen.getByRole("button", { name: "Pick" }));
    expect(click).toHaveBeenCalledOnce();

    await user.upload(file, new File(["x"], "a.png", { type: "image/png" }));
    expect(onFilesChange).toHaveBeenCalledWith([expect.objectContaining({ name: "a.png" })]);
  });

  it("forwards accept/multiple/defaultCamera/acceptDirectory to the hidden input", () => {
    const { container } = render(
      <FileUploadTrigger accept="image/*" multiple defaultCamera="environment" acceptDirectory>
        Pick
      </FileUploadTrigger>
    );
    const file = getFileInput(container);
    expect(file).toHaveAttribute("accept", "image/*");
    expect(file).toHaveAttribute("multiple");
    expect(file).toHaveAttribute("capture", "environment");
    expect(file).toHaveAttribute("webkitdirectory");
  });

  it("supports the render prop (no `as`)", () => {
    render(<FileUploadTrigger render={<button data-testid="custom" />}>Pick</FileUploadTrigger>);
    expect(screen.getByTestId("custom")).toHaveTextContent("Pick");
  });
});
