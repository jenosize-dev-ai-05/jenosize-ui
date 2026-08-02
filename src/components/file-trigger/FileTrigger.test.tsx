import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, it, expect, vi } from "vitest";
import { axe } from "vitest-axe";

import { Button } from "../button/Button";
import { Input } from "../input/Input";

import { FileTrigger } from "./FileTrigger";

function getFileInput(container: HTMLElement): HTMLInputElement {
  const input = container.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) throw new Error("file input not found");
  return input;
}

/** The composition that replaces the old FileInput: a readOnly Input whose whole surface
 *  picks, plus a seamless add-on Button — BOTH calling the same open(). */
function FilePickerField({ onFilesChange }: { onFilesChange?: (files: File[]) => void }) {
  const [files, setFiles] = React.useState<File[]>([]);
  return (
    <FileTrigger
      accept=".pdf"
      onFilesChange={(picked) => {
        setFiles(picked);
        onFilesChange?.(picked);
      }}
    >
      {({ open }) => (
        <Input
          label="Attachment"
          readOnly
          value={files[0]?.name ?? ""}
          placeholder="Choose a file"
          onClick={open}
          trailingAddon={
            <Button variant="secondary" seamless onClick={open}>
              Upload
            </Button>
          }
          fullWidth
        />
      )}
    </FileTrigger>
  );
}

describe("FileTrigger", () => {
  it("opens the hidden file input from any trigger and reports the selection", async () => {
    const user = userEvent.setup();
    const onFilesChange = vi.fn();
    const { container } = render(<FileTrigger onFilesChange={onFilesChange}>Pick</FileTrigger>);

    const file = getFileInput(container);
    const click = vi.spyOn(file, "click");
    await user.click(screen.getByRole("button", { name: "Pick" }));
    expect(click).toHaveBeenCalledOnce();

    await user.upload(file, new File(["x"], "a.png", { type: "image/png" }));
    expect(onFilesChange).toHaveBeenCalledWith([expect.objectContaining({ name: "a.png" })]);
  });

  it("clears the input before each open, so re-picking the SAME file fires again", async () => {
    const user = userEvent.setup();
    const { container } = render(<FileTrigger>Pick</FileTrigger>);
    const file = getFileInput(container);

    await user.upload(file, new File(["x"], "resume.pdf"));
    expect(file.value).not.toBe("");

    await user.click(screen.getByRole("button", { name: "Pick" }));
    expect(file.value).toBe(""); // cleared before .click() — UUI handleClick
  });

  it("forwards accept/multiple/defaultCamera/acceptDirectory to the hidden input", () => {
    const { container } = render(
      <FileTrigger accept="image/*" multiple defaultCamera="environment" acceptDirectory>
        Pick
      </FileTrigger>
    );
    const file = getFileInput(container);
    expect(file).toHaveAttribute("accept", "image/*");
    expect(file).toHaveAttribute("multiple");
    expect(file).toHaveAttribute("capture", "environment");
    expect(file).toHaveAttribute("webkitdirectory");
  });

  it("hides the real file input from the a11y tree and the tab order", () => {
    const { container } = render(<FileTrigger>Pick</FileTrigger>);
    const file = getFileInput(container);
    expect(file).toHaveAttribute("aria-hidden", "true");
    expect(file).toHaveAttribute("tabindex", "-1");
  });

  it("supports the render prop (no `as`)", () => {
    render(<FileTrigger render={<button data-testid="custom" />}>Pick</FileTrigger>);
    expect(screen.getByTestId("custom")).toHaveTextContent("Pick");
  });

  describe("the open() render-fn form", () => {
    it("renders no trigger of its own — only what the fn returns", () => {
      const { container } = render(<FileTrigger>{() => <span data-testid="mine">mine</span>}</FileTrigger>);
      expect(screen.getByTestId("mine")).toBeInTheDocument();
      expect(screen.queryByRole("button")).not.toBeInTheDocument();
      expect(getFileInput(container)).toBeInTheDocument(); // the hidden input still ships
    });

    it("opens from EVERY surface wired to open() — the field and its add-on button", async () => {
      const user = userEvent.setup();
      const { container } = render(<FilePickerField />);
      const click = vi.spyOn(getFileInput(container), "click");

      await user.click(screen.getByLabelText("Attachment"));
      expect(click).toHaveBeenCalledTimes(1);

      await user.click(screen.getByRole("button", { name: "Upload" }));
      expect(click).toHaveBeenCalledTimes(2);
    });

    it("shows the picked filename in the field", async () => {
      const user = userEvent.setup();
      const { container } = render(<FilePickerField />);
      await user.upload(getFileInput(container), new File(["x"], "resume.pdf", { type: "application/pdf" }));
      expect((screen.getByLabelText("Attachment") as HTMLInputElement).value).toBe("resume.pdf");
    });

    it("has no axe violations as a field composition", async () => {
      const { container } = render(<FilePickerField />);
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
