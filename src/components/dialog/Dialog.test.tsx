import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import { axe } from "vitest-axe";

import { Button } from "../button/Button";

import { AlertDialog } from "./AlertDialog";
import { Dialog } from "./Dialog";

function renderDialog(ui?: {
  size?: "sm" | "md" | "lg";
  showClose?: boolean;
  dismissible?: boolean;
  description?: boolean;
  onOpenChange?: (open: boolean, event: Event) => void;
}) {
  const { size, showClose, dismissible, description = true, onOpenChange } = ui ?? {};
  return render(
    <Dialog.Root defaultOpen dismissible={dismissible} onOpenChange={onOpenChange}>
      <Dialog.Trigger render={<Button variant="secondary">Open</Button>} />
      <Dialog.Content size={size} showClose={showClose}>
        <Dialog.Header>
          <Dialog.Title>Edit profile</Dialog.Title>
          {description ? <Dialog.Description>Make changes to your profile.</Dialog.Description> : null}
        </Dialog.Header>
        <Dialog.Body>
          <p>Body content</p>
        </Dialog.Body>
        <Dialog.Footer>
          <Dialog.Close render={<Button variant="secondary">Cancel</Button>} />
          <Button>Save</Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Root>
  );
}

describe("Dialog", () => {
  it("renders role=dialog and wires aria-labelledby / aria-describedby", () => {
    renderDialog();
    // Modality (focus trap + inert background) comes from the Base UI primitive.
    const dialog = screen.getByRole("dialog", { name: "Edit profile" });
    expect(dialog).toHaveAttribute("aria-labelledby");
    expect(dialog).toHaveAttribute("aria-describedby");
    expect(dialog).toHaveAccessibleDescription("Make changes to your profile.");
  });

  it("omitting Dialog.Description leaves aria-describedby off (optional slot)", () => {
    renderDialog({ description: false });
    expect(screen.getByRole("dialog", { name: "Edit profile" })).not.toHaveAttribute("aria-describedby");
  });

  it("popup carries the fixed surface recipe and the default md width", () => {
    renderDialog();
    const popup = screen.getByRole("dialog");
    for (const cls of ["rounded-2xl", "bg-bg", "p-6", "shadow-xl", "ring-1", "ring-inset", "ring-border-alt", "max-w-lg"]) {
      expect(popup.className).toContain(cls);
    }
  });

  it.each([
    ["sm", "max-w-sm"],
    ["lg", "max-w-2xl"],
  ] as const)("size=%s caps the popup at %s", (size, cls) => {
    renderDialog({ size });
    expect(screen.getByRole("dialog").className).toContain(cls);
  });

  it("renders the scrim backdrop (fixed inset-0 bg-bg-overlay)", () => {
    renderDialog();
    const backdrop = document.querySelector(".bg-bg-overlay");
    expect(backdrop).not.toBeNull();
    expect((backdrop as HTMLElement).className).toContain("fixed");
    expect((backdrop as HTMLElement).className).toContain("inset-0");
  });

  it("close icon: UUI CloseButton recipe (36px hit, quaternary rest, subtle hover, outset outline focus, no active restyle)", () => {
    renderDialog();
    const close = screen.getByRole("button", { name: "Close" });
    for (const cls of [
      "size-9",
      "rounded-md",
      "cursor-pointer",
      "text-fg-quaternary",
      "hover:bg-bg-subtle",
      "hover:text-fg-subtle",
      "duration-100",
      "ease-linear",
      "outline-ring",
      "focus-visible:outline-2",
      "focus-visible:outline-offset-2",
    ]) {
      expect(close.className).toContain(cls);
    }
    expect(close.className).not.toContain("active:");
    expect(close.className).not.toContain("ring-offset");
  });

  it("clicking the close icon closes the dialog", async () => {
    const user = userEvent.setup();
    renderDialog();
    await user.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("showClose={false} removes the icon and the header drops its reserved padding", () => {
    renderDialog({ showClose: false });
    expect(screen.queryByRole("button", { name: "Close" })).not.toBeInTheDocument();
    const header = screen.getByText("Edit profile").parentElement as HTMLElement;
    expect(header.className).not.toContain("pr-10");
  });

  it("header reserves pr-10 for the 36px close icon when it shows", () => {
    renderDialog();
    const header = screen.getByText("Edit profile").parentElement as HTMLElement;
    expect(header.className).toContain("pr-10");
  });

  it("Esc closes when dismissible (default)", async () => {
    const user = userEvent.setup();
    renderDialog();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("dismissible={false} cancels Esc but Dialog.Close still closes", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    renderDialog({ dismissible: false, onOpenChange });
    await user.keyboard("{Escape}");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("layout slots: header column, scrollable body, right-aligned footer", () => {
    renderDialog();
    const header = screen.getByText("Edit profile").parentElement as HTMLElement;
    expect(header.className).toContain("flex-col");
    expect(header.className).toContain("gap-1.5");
    const body = screen.getByText("Body content").parentElement as HTMLElement;
    for (const cls of ["min-h-0", "flex-1", "overflow-y-auto"]) expect(body.className).toContain(cls);
    const footer = screen.getByRole("button", { name: "Save" }).parentElement as HTMLElement;
    expect(footer.className).toContain("justify-end");
    expect(footer.className).toContain("gap-3");
  });

  it("has no axe violations while open", async () => {
    const { baseElement } = renderDialog();
    expect(await axe(baseElement)).toHaveNoViolations();
  });
});

function renderAlert(onOpenChange?: (open: boolean, event: Event) => void) {
  return render(
    <AlertDialog.Root defaultOpen onOpenChange={onOpenChange}>
      <AlertDialog.Trigger render={<Button variant="secondary">Delete project</Button>} />
      <AlertDialog.Content size="sm">
        <AlertDialog.Header>
          <AlertDialog.Title>Delete project</AlertDialog.Title>
          <AlertDialog.Description>This action cannot be undone.</AlertDialog.Description>
        </AlertDialog.Header>
        <AlertDialog.Footer>
          <AlertDialog.Close render={<Button variant="secondary">Cancel</Button>} />
          <AlertDialog.Close render={<Button variant="destructive">Delete</Button>} />
        </AlertDialog.Footer>
      </AlertDialog.Content>
    </AlertDialog.Root>
  );
}

describe("AlertDialog", () => {
  it("renders role=alertdialog with the same styled surface as Dialog", () => {
    renderAlert();
    const dialog = screen.getByRole("alertdialog", { name: "Delete project" });
    for (const cls of ["rounded-2xl", "bg-bg", "p-6", "shadow-xl", "ring-border-alt", "max-w-sm"]) {
      expect(dialog.className).toContain(cls);
    }
  });

  it("hides the close icon by default (blocking confirm)", () => {
    renderAlert();
    expect(screen.queryByRole("button", { name: "Close" })).not.toBeInTheDocument();
  });

  it("AlertDialog.Close closes it", async () => {
    const user = userEvent.setup();
    renderAlert();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
  });

  it("has no axe violations while open", async () => {
    const { baseElement } = renderAlert();
    expect(await axe(baseElement)).toHaveNoViolations();
  });
});
