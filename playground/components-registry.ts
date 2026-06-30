import { AvatarPage } from "./pages/AvatarPage";
import { ButtonPage } from "./pages/ButtonPage";
import { CheckboxPage } from "./pages/CheckboxPage";
import { ComboboxPage } from "./pages/ComboboxPage";
import { ComingSoon } from "./pages/ComingSoon";
import { CommandPage } from "./pages/CommandPage";
import { DialogPage } from "./pages/DialogPage";
import { DropdownMenuPage } from "./pages/DropdownMenuPage";
import { FormPage } from "./pages/FormPage";
import { InputPage } from "./pages/InputPage";
import { RadioPage } from "./pages/RadioPage";
import { SelectPage } from "./pages/SelectPage";
import { SwitchPage } from "./pages/SwitchPage";
import { TabsPage } from "./pages/TabsPage";
import { TextareaPage } from "./pages/TextareaPage";
import { TooltipPage } from "./pages/TooltipPage";

import type { ComponentType } from "react";

export type ComponentStatus = "ready" | "todo";

export interface RegistryEntry {
  /** URL slug → `#/components/<slug>`. */
  slug: string;
  title: string;
  page: ComponentType;
  status: ComponentStatus;
}

export interface RegistryGroup {
  label: string;
  items: RegistryEntry[];
}

/** Helper for not-yet-ported components — renders the ComingSoon placeholder. */
function todo(slug: string, title: string): RegistryEntry {
  return { slug, title, page: ComingSoon, status: "todo" };
}

/** Groups mirror the phase comments in `src/index.ts`. The single source for
 *  both the sidebar nav and the route table. */
export const REGISTRY: RegistryGroup[] = [
  {
    label: "Pilots",
    items: [
      { slug: "button", title: "Button", page: ButtonPage, status: "ready" },
      { slug: "input", title: "Input", page: InputPage, status: "ready" },
    ],
  },
  {
    label: "Form controls",
    items: [
      { slug: "textarea", title: "Textarea", page: TextareaPage, status: "ready" },
      { slug: "select", title: "Select", page: SelectPage, status: "ready" },
      { slug: "combobox", title: "Combobox", page: ComboboxPage, status: "ready" },
      { slug: "checkbox", title: "Checkbox", page: CheckboxPage, status: "ready" },
      { slug: "radio", title: "Radio", page: RadioPage, status: "ready" },
      { slug: "switch", title: "Switch", page: SwitchPage, status: "ready" },
    ],
  },
  {
    label: "Overlays & navigation",
    items: [
      { slug: "dialog", title: "Dialog", page: DialogPage, status: "ready" },
      { slug: "dropdown-menu", title: "Dropdown menu", page: DropdownMenuPage, status: "ready" },
      { slug: "tooltip", title: "Tooltip", page: TooltipPage, status: "ready" },
      { slug: "tabs", title: "Tabs", page: TabsPage, status: "ready" },
      { slug: "command", title: "Command", page: CommandPage, status: "ready" },
    ],
  },
  {
    label: "Display & feedback",
    items: [todo("badge", "Badge"), { slug: "avatar", title: "Avatar", page: AvatarPage, status: "ready" }, todo("toast", "Toast")],
  },
  {
    label: "Forms",
    items: [{ slug: "form", title: "Form", page: FormPage, status: "ready" }],
  },
];

export const bySlug = new Map<string, RegistryEntry>(REGISTRY.flatMap((g) => g.items.map((i) => [i.slug, i] as const)));
