// Foundation
export { cn } from "./lib/cn";

// Phase 1 — pilots
export * from "./components/button/Button";
export * from "./components/input/Input";

// Phase 2 — form controls
export * from "./components/textarea/Textarea";
export * from "./components/select/Select";
export * from "./components/combobox/Combobox";
export * from "./components/checkbox/Checkbox";
export * from "./components/radio/Radio";
export * from "./components/switch/Switch";

// Phase 3 — overlays & navigation
export * from "./components/dialog/Dialog";
export * from "./components/dropdown-menu/DropdownMenu";
export * from "./components/tooltip/Tooltip";
export * from "./components/tabs/Tabs";
export * from "./components/command/Command";

// Phase 4 — display & feedback
export * from "./components/badge/Badge";
export * from "./components/avatar/Avatar";
export * from "./components/avatar/AvatarGroup";
export * from "./components/avatar/AvatarLabelGroup";
export * from "./components/avatar/AvatarProfilePhoto";
export * from "./components/toast/Toast";

// Theming — ThemeProvider / useTheme / ThemeScript / ThemeToggle (mount inside a
// client boundary in your app; see docs/install.md).
export * from "./theme";

// Form adapter (React Hook Form + Zod) ships on a separate subpath to keep RHF
// optional — import from "jenosizeui/form", not the main entry.
