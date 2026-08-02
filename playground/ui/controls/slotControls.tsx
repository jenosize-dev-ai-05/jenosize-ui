import * as React from "react";

import { Button, InputAddon } from "../../../src";

/**
 * The shared slot axis for every bar control's kitchen-sink playground.
 *
 * WHY THIS IS SHARED. `leading`/`trailing`/`leadingAddon`/`trailingAddon` are ONE contract across
 * the whole input family (`src/components/field/shell.tsx`), so the control that exercises them
 * should be one thing too — otherwise each page invents its own subset and the playground stops
 * proving the contract is uniform. It also means adding a fifth slot later is one edit here, not
 * six edits across six pages.
 *
 * The preview and the generated code both come from THIS module, so they cannot drift: the same
 * `choice` picks the props and the snippet line.
 */
export const SLOT_OPTIONS = [
  { value: "none", label: "None" },
  { value: "leadingIcon", label: "leading (icon)" },
  { value: "trailingIcon", label: "trailing (icon)" },
  { value: "leadingText", label: "leading (text)" },
  { value: "trailingText", label: "trailing (text)" },
  { value: "leadingAddon", label: "leadingAddon" },
  { value: "trailingAddon", label: "trailingAddon" },
] as const;

export type SlotChoice = (typeof SLOT_OPTIONS)[number]["value"];

export interface SlotDemoConfig {
  /** The icon node used by the two icon choices. */
  icon: React.ReactNode;
  /** How that icon is spelled in the generated snippet, e.g. `"<Lock />"`. */
  iconCode: string;
  /** Text for the leading string affix. @default "https://" */
  leadingText?: string;
  /** Text for the trailing string affix. @default "USD" */
  trailingText?: string;
  /** Static content of the `<InputAddon>` used by the leading add-on. @default "USD" */
  addonText?: string;
  /** Label of the `<Button seamless>` used by the trailing add-on. @default "Go" */
  buttonLabel?: string;
}

/** The props to spread onto the previewed control. */
export function slotProps(choice: SlotChoice, cfg: SlotDemoConfig) {
  const { icon, leadingText = "https://", trailingText = "USD", addonText = "USD", buttonLabel = "Go" } = cfg;
  switch (choice) {
    case "leadingIcon": {
      return { leading: icon };
    }
    case "trailingIcon": {
      return { trailing: icon };
    }
    case "leadingText": {
      return { leading: leadingText };
    }
    case "trailingText": {
      return { trailing: trailingText };
    }
    case "leadingAddon": {
      return { leadingAddon: <InputAddon>{addonText}</InputAddon> };
    }
    case "trailingAddon": {
      return {
        trailingAddon: (
          <Button variant="secondary" seamless>
            {buttonLabel}
          </Button>
        ),
      };
    }
    default: {
      return {};
    }
  }
}

/** The matching snippet line, or `null` for "none". Serialized from the SAME choice as the preview. */
export function slotCode(choice: SlotChoice, cfg: SlotDemoConfig): string | null {
  const { iconCode, leadingText = "https://", trailingText = "USD", addonText = "USD", buttonLabel = "Go" } = cfg;
  switch (choice) {
    case "leadingIcon": {
      return `leading={${iconCode}}`;
    }
    case "trailingIcon": {
      return `trailing={${iconCode}}`;
    }
    case "leadingText": {
      return `leading="${leadingText}"`;
    }
    case "trailingText": {
      return `trailing="${trailingText}"`;
    }
    case "leadingAddon": {
      return `leadingAddon={<InputAddon>${addonText}</InputAddon>}`;
    }
    case "trailingAddon": {
      return `trailingAddon={<Button variant="secondary" seamless>${buttonLabel}</Button>}`;
    }
    default: {
      return null;
    }
  }
}
