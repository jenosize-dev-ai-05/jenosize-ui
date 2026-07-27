// Foundation
export { cn } from "./lib/cn";

// Shared option vocabulary for the data-first list controls (Select / Combobox /
// RadioGroup / TagGroup). See docs/api-policy.md + AGENTS §11.
export type { Option, OptionGroup, OptionOrGroup } from "./components/field/options";
export { isOptionGroup } from "./components/field/options";

// The library's semantic COLOR axis — the six tones shared by Badge / Button /
// Indicator (`color` prop). See src/lib/color.ts + AGENTS §7.
export type { SemanticColor } from "./lib/color";
export { SEMANTIC_COLORS, isSemanticColor } from "./lib/color";

// Phase 1 — pilots
export * from "./components/button/Button";
export * from "./components/input/Input";

// Phase 2 — form controls
export * from "./components/number-input/NumberInput";
export * from "./components/textarea/Textarea";
export * from "./components/select/Select";
export * from "./components/combobox/Combobox";
export * from "./components/checkbox/Checkbox";
export * from "./components/radio/Radio";
export * from "./components/switch/Switch";

// Phase 5 — specialized inputs
export * from "./components/file-input/FileInput";
export * from "./components/payment-input/PaymentInput";
export * from "./components/payment-input/detect-card-type";
export * from "./components/date-input/DateInput";
export * from "./components/tag-input/TagInput";
export * from "./components/tag-input/TagInputOuter";

// Phase 3 — overlays & navigation
export * from "./components/dialog/Dialog";
export * from "./components/dropdown-menu/DropdownMenu";
export * from "./components/tooltip/Tooltip";
export * from "./components/tabs/Tabs";

// Phase 4 — display & feedback
export * from "./components/tag/Tag";
export * from "./components/badge/Badge";
export * from "./components/indicator/Indicator";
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
