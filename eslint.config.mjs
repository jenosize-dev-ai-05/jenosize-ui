// jenosize-ui — flat ESLint config.
//
// A curated FORK of @jenosize/eslint-config (jenosize-template), trimmed for a
// component LIBRARY: we keep the strict TS floor + import hygiene + a light
// unicorn pass, and DROP the app-only rules (i18next, feature boundaries,
// process.env ban, axios/fetch bans). On top we ADD three library guardrails
// scoped to src/components: no raw Tailwind color-ramp stops, no `as` prop
// (use Base UI's `render`), and className discipline (documented).
//
// Canonical source for the floor: jenosize-template/packages/eslint-config/src/base.mjs.

import eslintConfigPrettier from "eslint-config-prettier";
import { createTypeScriptImportResolver } from "eslint-import-resolver-typescript";
import importX from "eslint-plugin-import-x";
import reactHooks from "eslint-plugin-react-hooks";
import unicorn from "eslint-plugin-unicorn";
import unusedImports from "eslint-plugin-unused-imports";
import globals from "globals";
import tseslint from "typescript-eslint";

// --- guardrail vocabulary (shared, conceptually, with scripts/check-component.mjs
// and .claude/hooks/guard-visual-contract.mjs) -------------------------------
const RAMP =
  "(?:gray|brand|success|warning|error|slate|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)";
const PROP = "(?:bg|text|border|ring|from|via|to|fill|stroke|outline|divide|accent|caret|decoration|placeholder)";
const STOP = "(?:25|50|100|200|300|400|500|600|700|800|900|950)";
// Matches a raw ramp stop anywhere inside a class string, e.g. `bg-gray-600`,
// `text-brand-500`, `bg-gray-950/50`. Does NOT match our semantic roles
// (`bg-brand-solid`, `bg-success-solid`) because those have no numeric stop —
// and, usefully, does not match the `utility-<hue>-<stop>` ramp either, because
// PROP and RAMP must be ADJACENT and `bg-utility-brand-600` interposes `utility-`.
// That is what lets the tonal layer be stop-indexed while a typo that drops the
// namespace (`bg-brand-600`) is still caught.
const RAMP_RE = `${PROP}-${RAMP}-${STOP}`;
const RAMP_MSG =
  "Raw Tailwind ramp stop in a component. Use a semantic @theme role (bg-primary, text-secondary, border-secondary, outline-focus-ring, bg-utility-<hue>-<stop>) from src/styles/theme.css, or add a role there. Deliberate exception: annotate the line /* raw-ramp-ok: reason */ (eslint-disable-next-line no-restricted-syntax).";
const AS_MSG = "No `as` prop in jenosize-ui components. Use Base UI's polymorphic `render` prop via useRender (see src/components/button/Button.tsx).";

/** mof/4hw5 naming-convention, with trailingUnderscore allowed (for `className_`). */
const namingConvention = [
  "error",
  { selector: "default", format: ["camelCase", "UPPER_CASE", "PascalCase"], leadingUnderscore: "allow", trailingUnderscore: "allow" },
  { selector: "variable", format: ["camelCase", "UPPER_CASE", "PascalCase"], leadingUnderscore: "allow", trailingUnderscore: "allow" },
  { selector: "function", format: ["camelCase", "PascalCase"] },
  { selector: "parameter", modifiers: ["unused"], format: ["camelCase"], leadingUnderscore: "allow" },
  { selector: "objectLiteralProperty", format: ["camelCase", "UPPER_CASE", "PascalCase", "snake_case"], leadingUnderscore: "allowSingleOrDouble" },
  { selector: "objectLiteralProperty", modifiers: ["requiresQuotes"], format: null },
  { selector: "typeProperty", format: ["camelCase", "UPPER_CASE", "snake_case"], leadingUnderscore: "allow" },
  { selector: "typeProperty", modifiers: ["requiresQuotes"], format: null },
  { selector: "enumMember", format: ["UPPER_CASE", "PascalCase"] },
  { selector: "typeLike", format: ["PascalCase"] },
];

export default [
  // --- ignores -------------------------------------------------------------
  {
    ignores: [
      "dist/**",
      "build/**",
      "coverage/**",
      "node_modules/**",
      "**/*.min.{js,jsx,ts,tsx,mjs}",
      // The playground's build output. `build:play` writes it to `dist-play/` at the repo root
      // (`--outDir ../dist-play`), NOT to `playground/dist/`, and the older entry was never updated
      // when that moved — so the moment anything produced a bundle (`pnpm test:visual` boots the
      // playground, `pnpm gates full` runs it BEFORE lint) the next `pnpm lint` linted ~1,900
      // generated chunks and reported 19,000 errors that belong to Vite, not to this repo.
      "dist-play/**",
      "playground/dist/**",
      // build/dev tooling — linted loosely or not at all (uses console/fs by design)
      "scripts/**",
      ".claude/**",
      ".refs/**", // vendored reference clones (e.g. untitledui-react) — never lint these
      "tests/visual/**", // playwright specs + generated artifacts
    ],
  },

  // --- globals (browser + node) so window/document/navigator/process resolve --
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
  },

  // --- TS parser -----------------------------------------------------------
  {
    files: ["**/*.{ts,tsx,mts,cts}"],
    languageOptions: { parser: tseslint.parser, parserOptions: { sourceType: "module" } },
    plugins: { "@typescript-eslint": tseslint.plugin },
  },

  // --- import-x ------------------------------------------------------------
  importX.flatConfigs.recommended,
  {
    files: ["**/*.{js,jsx,ts,tsx,mjs}"],
    settings: { "import-x/resolver-next": [createTypeScriptImportResolver({ alwaysTryTypes: true })] },
    rules: {
      "import-x/prefer-default-export": "off",
      "import-x/no-default-export": "error",
      "import-x/order": [
        "error",
        {
          groups: ["builtin", "external", "internal", "parent", "sibling", "index", "object", "type"],
          alphabetize: { order: "asc", caseInsensitive: true },
          "newlines-between": "always",
        },
      ],
    },
  },

  // --- unused-imports ------------------------------------------------------
  {
    files: ["**/*.{js,jsx,ts,tsx,mjs}"],
    plugins: { "unused-imports": unusedImports },
    rules: {
      "no-unused-vars": "off",
      "unused-imports/no-unused-imports": "error",
      "unused-imports/no-unused-vars": ["error", { vars: "all", varsIgnorePattern: "^_", args: "after-used", argsIgnorePattern: "^_" }],
    },
  },

  // --- unicorn (recommended, not `all`, to keep single-author friction low) -
  unicorn.configs.recommended,
  {
    files: ["**/*.{js,jsx,ts,tsx,mjs}"],
    rules: {
      "unicorn/no-null": "off",
      "unicorn/prevent-abbreviations": "off",
      "unicorn/no-keyword-prefix": "off",
      "unicorn/no-nested-ternary": "off", // Button/Input/Command use them deliberately
      // These fight React/Base UI idioms head-on — disable for a component library:
      "unicorn/name-replacements": "off", // `props`, `ctx`, `ref`, `el` are idiomatic here
      "unicorn/consistent-boolean-name": "off", // `checked`/`open`/`disabled` are real prop names
      "unicorn/no-negated-condition": "off", // common in early-return guards
      "unicorn/no-top-level-assignment-in-function": "off", // Toast module-level mutable default
      "unicorn/no-array-callback-reference": "off", // `.filter(Boolean)` is idiomatic
      "unicorn/prefer-logical-operator-over-ternary": "off", // don't force-refactor existing ternaries
      "unicorn/no-unnecessary-global-this": "off", // explicit `globalThis.` is an accepted style here
      // PascalCase component files (Button.tsx), camelCase utils (cn.ts), kebab dirs (dropdown-menu/).
      "unicorn/filename-case": ["error", { cases: { pascalCase: true, camelCase: true, kebabCase: true } }],
    },
  },

  // --- TypeScript strict floor --------------------------------------------
  {
    files: ["**/*.{ts,tsx}"],
    rules: {
      "@typescript-eslint/naming-convention": namingConvention,
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/explicit-module-boundary-types": "off", // components return inferred JSX
      "@typescript-eslint/consistent-type-imports": ["error", { prefer: "type-imports", fixStyle: "inline-type-imports" }],
      "@typescript-eslint/no-non-null-assertion": "warn", // fights noUncheckedIndexedAccess in avatar/shared.ts
    },
  },

  // --- house generic rules -------------------------------------------------
  {
    files: ["**/*.{js,jsx,ts,tsx,mjs}"],
    rules: {
      "no-console": ["error", { allow: ["warn", "error"] }], // components use dev-only console.warn guards
      "no-underscore-dangle": "off",
    },
  },

  // --- react-hooks ---------------------------------------------------------
  {
    files: ["**/*.{ts,tsx}"],
    plugins: { "react-hooks": reactHooks },
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
    },
  },

  // ========================================================================
  // LIBRARY GUARDRAILS — scoped to component source only.
  // ========================================================================
  {
    files: ["src/components/**/*.{ts,tsx}"],
    ignores: ["src/components/**/*.test.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": [
        "error",
        { selector: `Literal[value=/${RAMP_RE}/]`, message: RAMP_MSG },
        { selector: `TemplateElement[value.raw=/${RAMP_RE}/]`, message: RAMP_MSG },
        { selector: "JSXAttribute[name.name='as']", message: AS_MSG },
        { selector: "TSPropertySignature[key.name='as']", message: AS_MSG },
      ],
    },
  },

  // --- config / declaration files: default export + free filename ----------
  {
    files: ["**/*.config.{js,ts,mjs,cjs}", "**/*.d.ts", "eslint.config.mjs"],
    rules: {
      "import-x/no-default-export": "off",
      "unicorn/filename-case": "off",
    },
  },

  // --- playground pages: carry JSX code-sample strings in `code={`…`}` props,
  //     whose literal `{s}` / `{p.img}` braces are source, not interpolation ---
  {
    files: ["playground/**/*.{ts,tsx}"],
    rules: {
      "unicorn/no-incorrect-template-string-interpolation": "off",
    },
  },

  // --- test files: relax structure + guardrails ----------------------------
  {
    files: ["**/*.test.{ts,tsx}", "**/*.spec.{ts,tsx}", "src/test/**/*.{ts,tsx}"],
    rules: {
      "no-console": "off",
      "no-restricted-syntax": "off",
      "import-x/no-default-export": "off",
      "@typescript-eslint/no-non-null-assertion": "off",
      "unicorn/no-global-object-property-assignment": "off", // jsdom polyfills in setup.ts
      "unicorn/no-useless-undefined": "off",
    },
  },

  // --- the dist-types interop fixtures: they import BUILD OUTPUT on purpose ---
  //
  // `tests/dist-types/*` type-checks the built `dist/*.d.ts` — the cross-entry interop `pnpm
  // typecheck` structurally cannot see — so its imports name `../../dist/<entry>` by design. That
  // path does not exist until `pnpm build` runs, and `build` is a FULL-only gate that comes AFTER
  // `lint`, so on a clean checkout the resolver is being asked about a file no earlier step has
  // produced.
  //
  // Locally it passed for the wrong reason: a stale `dist/` from a previous build was sitting there.
  // On CI there is none, so `pnpm lint` failed with two `import-x/no-unresolved` errors and took the
  // whole `gates ci` run down with it — which meant the `deploy` job (`needs: gates`) was SKIPPED and
  // GitHub Pages had never once published a new build. Three consecutive red runs, all of them this.
  //
  // Off rather than resolved: `pnpm dist-types:check` is what validates these files, against the real
  // built output, at the point in the suite where it exists. A linter guessing about build artifacts
  // adds nothing that gate does not already prove.
  {
    files: ["tests/dist-types/**/*.{ts,tsx}"],
    rules: {
      "import-x/no-unresolved": "off",
    },
  },

  // eslint-config-prettier LAST — turn off stylistic rules; prettier owns formatting.
  eslintConfigPrettier,
];
