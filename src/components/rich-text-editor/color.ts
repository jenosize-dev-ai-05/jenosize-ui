/**
 * **Colour and highlight — a stored run names a COLOUR, it never carries one.**
 *
 * The whole design is one sentence: `<span class="jz-color jz-color--blue">` and
 * `<mark class="jz-mark jz-mark--amber">`, with `@utility jz-prose` binding each name to a
 * `--color-prose-*` role. Three consequences, and every one of them is why the alternative was
 * rejected rather than a nice-to-have:
 *
 * - **It repaints for dark.** The roles flip by ramp stop (`theme.css`), so a document written in
 *   light reads correctly in dark with no `.dark` class of its own and no second copy of the value.
 *   An inline `style="color:#175CD3"` beats every rule in the sheet and could never do this.
 * - **A site owns the palette after the fact.** `:root { --color-prose-blue: … }` recolours every
 *   blue run ever written — and the picker's chip with it, because the chip reads the same role.
 * - **No literal can reach saved content**, because there is no surface that accepts one. The end
 *   user picks a chip; an app developer edits CSS. That is decision 12 in the plan, intact.
 *
 * ── The 2026-08-16 reversal: a run may ALSO carry a value ─────────────────────────────────────────
 *
 * Decision 12 ("swatches, never a hex picker") was **reversed by the owner**, who asked for the
 * editor's colour tool to be as powerful as `<ColorPicker>`. It is now a HYBRID, and the three
 * paragraphs above still describe the DEFAULT half exactly:
 *
 * | What was picked | What is stored | Repaints for dark |
 * | --- | --- | --- |
 * | a palette chip | `<span class="jz-color jz-color--blue">` | **yes** — the name is late-bound |
 * | a custom colour | `<span class="jz-color jz-color--custom" style="--jz-color:#175cd3">` | no |
 * | a gradient | `<span class="jz-color jz-color--gradient" style="--jz-color-gradient:…">` | no |
 *
 * **The literal rides a CUSTOM PROPERTY, never `color:` itself**, and that is the one thing that
 * keeps the reversal from being a rewrite: the declaration that paints a run still lives in
 * `@utility jz-prose` (`.jz-color, .jz-color * { color: var(--jz-color) }`), so the inline style
 * supplies a VALUE to a mechanism the stylesheet still owns. A run therefore keeps working through
 * the `.jz-color *` descendant arm, through `code`, through a link — every decision in the block
 * below is untouched, because none of them ever read the colour.
 *
 * What the caller loses by picking a custom colour is stated once, here and in the prop doc, and is
 * unavoidable rather than an implementation gap: **a value cannot be theme-aware.** `--jz-color:
 * #175cd3` is the same blue on a black page. That is why the named grid is still FIRST in the
 * popover, still the one-click path, and still the default answer.
 *
 * `custom` and `gradient` are therefore RESERVED modifier names — a `colors` slot may not claim
 * either (see {@link resolveProseColors}), because the class is the discriminator the parser reads.
 */
import { devWarn } from "../../lib/dev-warn";

import { Mark } from "./engine";

import type { Editor } from "./engine";
import type { StringLabelKey } from "./tools";

/**
 * The eight colours the library ships, in grid order.
 *
 * Eight rather than the six hues `utility-*` happens to declare: six is thin for a text editor, and
 * the palette is not the badge ramp (see the `--color-prose-*` block in `theme.css` for why it is
 * its own role family). `brand` is in the set because it is the one name whose whole point is that
 * it is late-bound — a document coloured "brand" follows the site through a rebrand.
 *
 * **`orange` was measured and cut, and the reason is the chip rather than the colour.** At the text
 * stop it and `amber` are both burnt orange (`orange-700` and `amber-700` differ by a few degrees of
 * hue), and their `-50` washes are both pale peach — so the grid rendered two adjacent circles a
 * user could not tell apart, which is a picker offering a choice that is not one. `amber` stayed
 * because it is the house's own warning hue and because a highlighter is yellow. A ninth colour that
 * is genuinely distinguishable is a `colors` entry away; a ninth that is not is worse than eight.
 */
export const PROSE_COLOR_NAMES = ["neutral", "brand", "red", "amber", "green", "blue", "purple", "pink"] as const;

/** One of the eight names the library ships a role for. */
export type ProseColorName = (typeof PROSE_COLOR_NAMES)[number];

/**
 * A colour the caller adds beyond the eight — the escape hatch that keeps the default palette bounded
 * without hard-capping it.
 *
 * `name` is **open by design** (`OPEN_BY_DESIGN` in `scripts/check-prop-types.mjs`): it is a CSS
 * class fragment and a custom-property suffix that only the consuming app's own stylesheet can
 * define, so nothing in this library could enumerate it. That openness is exactly why it owes a
 * dev-mode warning rather than silent absorption — see {@link resolveProseColors}. Everything else
 * about the slot is closed: there is no colour VALUE here, because the value lives in the app's CSS
 * and is therefore written once.
 *
 * ```css
 * :root { --color-prose-teal: #0e7490 }
 * .jz-prose .jz-color--teal { --jz-color: var(--color-prose-teal) }
 * .jz-prose .jz-mark--teal  { --jz-mark:  var(--color-prose-teal) }
 * ```
 */
export interface ProseColorSlot {
  /** The stored name. Becomes `jz-color--<name>` in the document and `--color-prose-<name>` in CSS,
   *  so it must be a bare CSS identifier: letters, digits, `-` and `_`. */
  name: string;
  /** What the chip announces. Per-instance CONTENT, so it is a prop rather than a `labels` key —
   *  the library cannot have a default for a colour it does not ship. */
  label: string;
}

/** A member of the `colors` prop: one of ours by name, or one of the caller's own. */
export type RichTextColor = ProseColorName | ProseColorSlot;

/** The default palette — every name the library ships a role for, in declaration order. */
export const DEFAULT_RICH_TEXT_COLORS: readonly RichTextColor[] = PROSE_COLOR_NAMES;

/**
 * Which label key a shipped name announces itself with.
 *
 * A `Record`, so a name added to {@link PROSE_COLOR_NAMES} fails to compile until it has copy —
 * the same exhaustiveness `SELECT_TOOL_SET` buys in `tools.ts`. The values are keys rather than
 * strings because the words are translatable and the NAME is not: `blue` is a class fragment inside
 * a stored document, so translating it would change every document that used it.
 */
export const PROSE_COLOR_LABELS: Record<ProseColorName, StringLabelKey> = {
  neutral: "colorNeutral",
  brand: "colorBrand",
  red: "colorRed",
  amber: "colorAmber",
  green: "colorGreen",
  blue: "colorBlue",
  purple: "colorPurple",
  pink: "colorPink",
};

/** The mark names, exported so the tools, the tests and `Code`'s exclusion list cannot drift on the
 *  spelling. */
export const TEXT_COLOR_MARK = "textColor";
export const HIGHLIGHT_MARK = "highlight";

/** The base classes. The MODIFIER (`jz-color--blue`) is the storage; the base class is what carries
 *  the `color:` declaration that reads it. Both are public API — a consuming site's own CSS names
 *  them — which is why they are constants here and documented in the spec. */
export const COLOR_CLASS = "jz-color";
const MARK_CLASS = "jz-mark";

/** A bare CSS identifier fragment. Anything else would either not match a rule (a space, a dot) or
 *  break out of the class attribute, so it is refused rather than escaped. */
const VALID_NAME = /^[A-Za-z][\w-]*$/;

/** The two modifiers the library owns. A `colors` slot may not claim either — they are the
 *  discriminator {@link readProseValue} reads, so a caller's `custom` would be parsed as a literal
 *  whose value is missing. */
export const RESERVED_PROSE_NAMES = new Set(["custom", "gradient"]);

/**
 * What one coloured run carries — **exactly one of three answers, never a combination.**
 *
 * A union rather than a `name` / `custom` / `gradient` triple of nullable attributes (AGENTS §4,
 * "mutually exclusive ⇒ ONE union"): the triple can express two answers at once, which would then
 * need a rule about which wins, and every reader would have to know it. Here the parser produces one
 * member and the serializer consumes one member.
 *
 * The `kind` is DECLARED, never sniffed off the string's shape. A `gradient` is not "a `color` that
 * happens to start with `linear-gradient(`" — that is the `separators?: string[]` mistake AGENTS §4
 * names, and it would make a CSS function name load-bearing in the storage format.
 */
export type ProseColorValue =
  /** One of the palette names — late-bound through `--color-prose-<name>`, so it repaints for dark. */
  | { readonly kind: "name"; readonly name: string }
  /** A literal CSS colour. Theme-fixed, by nature: a value cannot follow a palette it is not in. */
  | { readonly kind: "solid"; readonly color: string }
  /** A literal CSS gradient, as `toCss()` writes it. Painted through `background-clip: text`. */
  | { readonly kind: "gradient"; readonly gradient: string };

/** The palette half, spelled once — `applyProseColor(editor, mark, proseName("blue"))` reads better
 *  at eight call sites than the object literal does. */
export function proseName(name: string): ProseColorValue {
  return { kind: "name", name };
}

/**
 * The literals a stored document may carry, as patterns.
 *
 * **Validated on the way IN, not merely on the way out**, because a `value` prop is a string from
 * the caller's database and it reaches the DOM as a `style` attribute. A `style` cannot execute
 * script in any browser that ships today, but it can still fetch (`background-image: url(…)`), so
 * the grammar is narrowed to what a colour and a gradient actually need: no `:`, no `;`, no quote,
 * no angle bracket — which is what makes a URL unspellable — plus an explicit `url(` refusal so the
 * relative form cannot sneak through the character class.
 *
 * **`sanitize.ts` repeats these deliberately**, exactly as it repeats the Link protocol list: the
 * two run in different processes and a document can reach `<RichTextContent>` without ever passing
 * through the editor. `color.test.ts` asserts the two agree.
 */
export const CSS_COLOR = /^#[\da-f]{3,8}$|^(rgb|hsl)a?\([\d\s.,%/-]+\)$/i;
export const CSS_GRADIENT = /^(?!.*url\()(linear|radial|conic)-gradient\([\w\s.,%()#/-]*\)$/i;

/** Is this literal safe to write into a `style` attribute, and to read back out of one? */
export function isProseLiteral(value: string, kind: "solid" | "gradient"): boolean {
  if (/url\(/i.test(value)) return false;
  return (kind === "solid" ? CSS_COLOR : CSS_GRADIENT).test(value.trim());
}

/** Read the modifier off `class="jz-color jz-color--blue"`.
 *
 *  **The class IS the storage**, so there is no second `data-color` attribute to disagree with it.
 *  That differs from `mention.ts`, which parses a marker attribute precisely because its class is
 *  only paint — here the class is the document's own vocabulary and a stored run that has lost it
 *  has lost the colour, not merely the styling. */
function readName(element: HTMLElement, base: string): string | null {
  const prefix = `${base}--`;
  for (const cls of element.classList) if (cls.startsWith(prefix)) return cls.slice(prefix.length);
  return null;
}

/** The custom property a literal travels on: `--jz-color` / `--jz-mark`, and the `-gradient` pair. */
const property = (base: string, gradient: boolean) => `--${base}${gradient ? "-gradient" : ""}`;

/**
 * Parse one element into a {@link ProseColorValue}, or `null` when it is not one of ours.
 *
 * `null` is what makes a foreign colour **unrepresentable inbound**: a `<font color>` or a
 * `style="color:#f00"` carries no `jz-color--*` modifier, so nothing maps a value onto a run. That
 * clause is unchanged by the reversal — what changed is that OUR OWN literal now has a spelling, and
 * it is one no other editor emits.
 */
export function readProseValue(element: HTMLElement, base: string): ProseColorValue | null {
  const name = readName(element, base);
  if (name === null) return null;
  if (name === "custom" || name === "gradient") {
    const kind = name === "custom" ? "solid" : "gradient";
    const raw = element.style.getPropertyValue(property(base, kind === "gradient")).trim();
    // A modifier with no value paints nothing, so it is not a colour — refused rather than stored as
    // an empty one, which would round-trip as a `style=""` nobody can see or remove.
    if (raw === "" || !isProseLiteral(raw, kind)) return null;
    return kind === "solid" ? { kind, color: raw } : { kind, gradient: raw };
  }
  return { kind: "name", name };
}

/** The attributes one run renders — the exact inverse of {@link readProseValue}. */
export function proseValueAttributes(value: ProseColorValue | null, base: string): Record<string, string> {
  if (value === null) return { class: base };
  if (value.kind === "name") return { class: `${base} ${base}--${value.name}` };
  const gradient = value.kind === "gradient";
  const literal = gradient ? value.gradient : value.color;
  return {
    class: `${base} ${base}--${gradient ? "gradient" : "custom"}`,
    // **The trailing `;` is load-bearing, not tidiness.** `style` is not an ordinary attribute: the
    // DOM parses it and re-serializes it, and every engine writes a terminating semicolon back out.
    // Emitting it here is what makes `getHTML()` byte-identical to the document that was loaded —
    // without it, opening a stored document produces an HTML string one character off the `value`
    // prop, and `sync.ts` compares those strings.
    style: `${property(base, gradient)}: ${literal};`,
  };
}

/**
 * **Where the two colour marks sit in the schema — and why it is a PAINT decision, not a tidiness one.**
 *
 * ProseMirror nests inline marks in SCHEMA ORDER (Tiptap sorts by `priority`, descending): the
 * lowest-ranked mark is the OUTERMOST element, and the serializer can only keep one element open
 * across adjacent text nodes while that mark stays outermost. Left at the default 100 both of these
 * rank BELOW StarterKit's bold/italic/strike (100) and below Link (1000), so they serialized
 * innermost — and a highlight dragged over one ordinary sentence came out as SEVEN elements:
 *
 *   <mark>Some </mark><strong><mark>bold</mark></strong><mark> and </mark>…<a><mark>link</mark></a>
 *
 * A `color:` survives that split because colour INHERITS. **A gradient does not.** Both literal
 * modifiers paint with `background-image` (`.jz-color--gradient` through `background-clip: text`,
 * `.jz-mark--gradient` as the highlight's own fill), and a background is painted per ELEMENT — so
 * the ramp restarted at every bold, every italic and every link, and one highlighted line read as a
 * row of separate blocks. The `px-0.5` and `rounded-xs` in `theme.css` then drew a seam at each of
 * those boundaries, which is what made it look deliberate.
 *
 * So the two marks are lifted ABOVE Link (1000), keeping their existing relative order — `textColor`
 * outside `highlight`, unchanged, so a run carrying both serializes as it always did. This is the
 * clause `extensions.ts` used to wave off as "serialization nesting, which nothing here depends
 * on"; the gradients depend on it.
 *
 * `box-decoration-break: clone` is NOT the fix and could not be: it joins the FRAGMENTS of one
 * inline box across a line wrap, and these were genuinely different elements.
 */
const COLOR_MARK_PRIORITY = 1002;

/**
 * The text-colour mark.
 *
 * `parseHTML` answers `false` for a `<span class="jz-color">` with no modifier, which is what makes
 * a colour **unrepresentable inbound unless it is already ours**: a `<font color>` or a
 * `style="color:#f00"` from Word never becomes one of these, because nothing maps a value onto a
 * name. `paste.ts` drops those on the way in, and this is the second half of that same clause — see
 * its `keepClass`, which does keep OUR classes so a copy out of the editor and back in survives.
 */
export const TextColor = Mark.create({
  name: TEXT_COLOR_MARK,
  priority: COLOR_MARK_PRIORITY,

  addAttributes() {
    return {
      color: {
        default: null,
        parseHTML: (element) => readProseValue(element, COLOR_CLASS),
        // The whole mark is one class-and-style pair, so the attribute renders nothing on its own —
        // see `renderHTML` below, which is the only writer.
        renderHTML: () => ({}),
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: `span.${COLOR_CLASS}`,
        getAttrs: (element) => {
          const color = readProseValue(element as HTMLElement, COLOR_CLASS);
          return color ? { color } : false;
        },
      },
    ];
  },

  renderHTML({ mark }) {
    return ["span", proseValueAttributes(mark.attrs.color as ProseColorValue | null, COLOR_CLASS), 0];
  },
});

/** The highlight mark. Same shape, a `<mark>` rather than a `<span>` — the element a highlight has
 *  meant since HTML5, so a document read without our stylesheet still shows one. */
export const Highlight = Mark.create({
  name: HIGHLIGHT_MARK,
  // One below `textColor`, so the pair keeps the nesting it has always had — see COLOR_MARK_PRIORITY.
  priority: COLOR_MARK_PRIORITY - 1,

  addAttributes() {
    return {
      color: {
        default: null,
        parseHTML: (element) => readProseValue(element, MARK_CLASS),
        renderHTML: () => ({}),
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: `mark.${MARK_CLASS}`,
        getAttrs: (element) => {
          const color = readProseValue(element as HTMLElement, MARK_CLASS);
          return color ? { color } : false;
        },
      },
    ];
  },

  renderHTML({ mark }) {
    return ["mark", proseValueAttributes(mark.attrs.color as ProseColorValue | null, MARK_CLASS), 0];
  },
});

/**
 * Every mark `code` may NOT sit with — i.e. the schema's marks minus the two above.
 *
 * **Decision E ("colour is allowed on inline code") needs this, and could not be had by leaving
 * upstream alone.** `@tiptap/extension-code` ships `excludes: "_"` at the pinned 3.30.1 (read from
 * `dist/index.js:42`, not from the docs), and `"_"` means *every other mark type* — so marking a
 * coloured run as code would silently drop the colour, which is the exact outcome the decision
 * exists to prevent. Narrowing `excludes` to a list is the only way to make an exception, because
 * exclusion is symmetric: nothing our marks declare can override what `code` says about them.
 *
 * **The list is enumerated but not unchecked.** A mark added in a later phase would silently become
 * legal inside code, so `color.test.ts` asserts this set equals the built schema's marks minus
 * `textColor`/`highlight` — a new mark fails that test rather than shipping a decision nobody made.
 *
 * Verbatim code stays verbatim: bold, italic, underline, strike, link, sup and sub are all still
 * refused inside it, exactly as upstream intends. What changed is one axis — a colour is not
 * formatting of the CODE, it is how the run is painted, and stripping it on `code` is what would
 * surprise.
 */
export const CODE_EXCLUDES = ["bold", "italic", "underline", "strike", "link", "superscript", "subscript", "code"] as const;

/** A resolved chip: what the grid renders and what a press stores. */
export interface ResolvedProseColor {
  /** The stored name. */
  name: string;
  /** The chip's accessible name. */
  label: string;
}

/**
 * Turn the `colors` prop into the chips the grid renders, dropping anything unusable with a dev-mode
 * warning.
 *
 * The warning is the price of {@link ProseColorSlot.name} being open (AGENTS §4 · Typing): a name
 * that is not a CSS identifier matches no rule, so the run would store a class that paints nothing —
 * a colour that silently does not apply. Refusing the chip is honest; a clamp or an escape would
 * hide the mistake in exactly the way the house rule names.
 *
 * `labelFor` is passed in rather than imported so this stays free of the label table: a built-in
 * name reads its copy from `labels.ts` (translatable), a custom slot brings its own.
 */
export function resolveProseColors(colors: readonly RichTextColor[], labelFor: (name: ProseColorName) => string): ResolvedProseColor[] {
  const resolved: ResolvedProseColor[] = [];
  const seen = new Set<string>();
  for (const entry of colors) {
    const name = typeof entry === "string" ? entry : entry.name;
    if (!VALID_NAME.test(name)) {
      devWarn(`RichTextEditor: \`colors\` entry ${JSON.stringify(name)} is not a CSS identifier, so no rule can match it — skipped.`);
      continue;
    }
    if (RESERVED_PROSE_NAMES.has(name)) {
      devWarn(
        `RichTextEditor: \`colors\` entry ${JSON.stringify(name)} is a reserved modifier — \`custom\` and \`gradient\` are how a run stores a literal, so a palette entry cannot claim either. Skipped.`
      );
      continue;
    }
    if (seen.has(name)) {
      devWarn(`RichTextEditor: \`colors\` lists ${JSON.stringify(name)} twice — the second chip is dropped.`);
      continue;
    }
    seen.add(name);
    resolved.push({ name, label: typeof entry === "string" ? labelFor(entry) : entry.label });
  }
  return resolved;
}

/**
 * The chip's own paint, as a CSS value.
 *
 * `token()` cannot reach here and that is structural, not laziness: its argument is a closed
 * GENERATED union, and half the names this is called with are the consuming app's own. The chip and
 * the document therefore read the SAME role — which is the point, because it means a custom colour
 * is written once, in the app's `:root`, and the picker follows without a second `swatch` prop to
 * keep in step.
 */
/* token-ok: the name is the caller's own (`ProseColorSlot`), so a generated closed union cannot type it — see above. */
export function proseColorValue(name: string): string {
  return `var(--color-prose-${name})`;
}

/* token-ok: same — the highlight half of the pair. */
export function proseMarkValue(name: string): string {
  return `var(--color-prose-${name}-mark)`;
}

/** Apply a colour to the selection, or remove it when `value` is `null` (the grid's "none" chip).
 *  `focus()` first for the same reason every tool chains through it — a toolbar press has already
 *  prevented its own mousedown, but the command still has to run against a focused view. */
export function applyProseColor(editor: Editor, mark: string, value: ProseColorValue | null): void {
  const chain = editor.chain().focus();
  if (value === null) chain.unsetMark(mark).run();
  else chain.setMark(mark, { color: value }).run();
}

/** What the caret currently carries for one of the two marks, or `null` for none. Read off the
 *  mark's own attributes rather than by testing each chip with `isActive`, which would be N schema
 *  queries per render and would still answer nothing for a custom name — or for a literal, which has
 *  no chip to test at all. */
export function activeProseColor(editor: Editor, mark: string): ProseColorValue | null {
  const value = editor.getAttributes(mark).color as ProseColorValue | undefined;
  return value === undefined || value === null ? null : value;
}

/** Two values, compared — what puts the tick on a chip. `null` on either side is "no colour", which
 *  is itself an answer the grid renders (its "none" chip), so this is total. */
export function sameProseColor(a: ProseColorValue | null, b: ProseColorValue | null): boolean {
  if (a === null || b === null) return a === b;
  if (a.kind !== b.kind) return false;
  if (a.kind === "name") return a.name === (b as { name: string }).name;
  if (a.kind === "solid") return a.color.toLowerCase() === (b as { color: string }).color.toLowerCase();
  return a.gradient === (b as { gradient: string }).gradient;
}

/* ------------------------------------------------------------------ what the document already carries */

/**
 * Where to look for colours — a MARK's attribute or a NODE's, by schema name.
 *
 * Deliberately not `ColorTarget` (which lives in `ColorPopover.tsx`): that union names three
 * SURFACES, and a surface is a toolbar concern. This file knows only that some marks and some nodes
 * store a {@link ProseColorValue} under `color`, which is also what keeps `hr.ts` — the only place
 * that knows the rule's node name — importing this file and never the other way round.
 */
export type ProseColorSource =
  | { readonly kind: "mark"; readonly mark: string }
  /**
   * One or more NODE types, plus the attribute the colour is stored under.
   *
   * **A list rather than one name, and an attribute rather than a fixed `color`** — both because the
   * table cell arrived as the second node source and neither assumption survived it. A cell fill
   * lives on `tableCell` AND `tableHeader` (a header cell takes a fill exactly as a body cell does,
   * and a scan that saw only one would offer half the document's colours back), and it is stored
   * under `background`, because `color` on a cell would be the text colour to every reader of the
   * schema. The rule is stated once so a third source does not re-derive it: the node names are the
   * WHERE, the attribute is the WHAT, and neither is guessable from the other.
   */
  | { readonly kind: "node"; readonly nodes: readonly string[]; readonly attribute: string };

/**
 * How many distinct colours one scan reports.
 *
 * A cap rather than the whole set, and it is stated rather than silent: a pasted document can carry
 * hundreds of literals (every `<span style="color:…">` a designer ever typed becomes one on the way
 * in), and the grid that renders these is a fixed-width popover. Twenty-four is three full rows at
 * eight columns — enough that a real document's palette fits, small enough that the surface stays a
 * surface. Document order, so the cap keeps the colours a reader met FIRST.
 */
export const PROSE_COLOR_SCAN_LIMIT = 24;

/**
 * Every distinct colour the document currently carries for one mark or node, in document order.
 *
 * **Read on OPEN, never per keystroke** — the walk is O(nodes) and the answer only has to be true
 * for the surface that is about to render. `ColorPopover` snapshots it in the same effect that
 * re-seeds the picker draft.
 *
 * Equality is {@link sameProseColor}, the same function that puts the tick on a chip, so a colour
 * cannot appear twice under two spellings of "the same colour".
 */
export function documentProseColors(editor: Editor, source: ProseColorSource): ProseColorValue[] {
  if (editor.isDestroyed) return [];
  const found: ProseColorValue[] = [];
  const push = (value: unknown) => {
    if (value === null || value === undefined || found.length >= PROSE_COLOR_SCAN_LIMIT) return;
    const colour = value as ProseColorValue;
    if (found.some((seen) => sameProseColor(seen, colour))) return;
    found.push(colour);
  };
  editor.state.doc.descendants((node) => {
    // `false` stops the walk descending, which is what bounds the cost once the cap is reached —
    // siblings are still visited, but nothing below them is.
    if (found.length >= PROSE_COLOR_SCAN_LIMIT) return false;
    if (source.kind === "node") {
      if (source.nodes.includes(node.type.name)) push(node.attrs[source.attribute]);
      return true;
    }
    for (const mark of node.marks) if (mark.type.name === source.mark) push(mark.attrs.color);
    return true;
  });
  return found;
}

/**
 * The **Custom** group — everything the grid shows that is not a palette chip.
 *
 * Three sources, merged in the order a user would look for them:
 *
 * 1. `session` — what this editor has saved through the picker, newest first, so the colour just
 *    applied is the first chip.
 * 2. `saved` — the caller's own list (`savedColors`), which is ADDITIVE rather than the whole group:
 *    the library owns the session state, the caller owns the wire.
 * 3. `content` — {@link documentProseColors}, so a colour already in the document can be re-applied
 *    elsewhere without mixing it again.
 *
 * **A NAME that is in the palette is dropped**, because it already has a chip one row up; a name
 * that is NOT is kept, which is what lets a document written against a wider `colors` prop stay
 * fully re-pickable. Gradients are dropped where the surface cannot paint one (the rule — see
 * `hr.ts`, whose `background-image` is the texture). Deduped by {@link sameProseColor} and capped at
 * {@link PROSE_COLOR_SCAN_LIMIT} for the same reason the scan is.
 */
export function customProseColors(input: {
  readonly session: readonly ProseColorValue[];
  readonly saved: readonly ProseColorValue[];
  readonly content: readonly ProseColorValue[];
  readonly palette: readonly ResolvedProseColor[];
  /** Whether this surface can paint a gradient at all. */
  readonly gradients: boolean;
}): ProseColorValue[] {
  const named = new Set(input.palette.map((color) => color.name));
  const out: ProseColorValue[] = [];
  for (const value of [...input.session, ...input.saved, ...input.content]) {
    if (out.length >= PROSE_COLOR_SCAN_LIMIT) break;
    if (value.kind === "name" && named.has(value.name)) continue;
    if (value.kind === "gradient" && !input.gradients) continue;
    if (out.some((seen) => sameProseColor(seen, value))) continue;
    out.push(value);
  }
  return out;
}

/**
 * What a chip announces for a value with no name of its own — the literal itself.
 *
 * A display string, which is what a label ctx is allowed to carry (`docs/i18n-policy.md`): `#175cd3`
 * IS how a user refers to that colour, and there is no translatable word for it. A palette entry
 * never reaches here — it has a `label`.
 */
export function proseColorText(value: ProseColorValue): string {
  if (value.kind === "name") return value.name;
  return value.kind === "solid" ? value.color : value.gradient;
}
