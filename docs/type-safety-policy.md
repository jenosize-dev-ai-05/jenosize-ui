# Type-safety policy — a prop must not be looser than the thing it describes

> AGENTS.md §4 carries a one-line summary of this file; if the two ever disagree, **this file wins**
> (fix the summary). Enforced by `pnpm props:check`, `pnpm typecheck` (the `*.test-d.tsx` files), and
> review.

**The rule, in one sentence:** if the set of valid values for a prop is knowable, the type must say
so — `string` is for text a human wrote, never for a vocabulary we control.

This is not a style preference. Every instance found in the audit below was hiding a bug, because a
type that accepts nonsense turns a mistake into silent wrong behaviour instead of a red squiggle.

## The four-way decision

When you add or touch a prop, it lands in exactly one of these:

| The value set is…                                  | Type it as                              | Guarantee                                      |
| -------------------------------------------------- | --------------------------------------- | ---------------------------------------------- |
| **closed and small** (a vocabulary we own)         | a named **union**                       | compile error                                  |
| **defined by a sibling prop** (`options`/`items`)  | a **generic** threaded from that prop   | compile error                                  |
| **genuinely open** (free text, a grammar, a range) | `string`/`number` **+ allowlist entry** | dev-mode warning where a bad value is absorbed |
| **something the house rules forbid**               | keep it **out of the type** entirely    | not expressible                                |

Row 1 covers a case that is easy to miss because it does not look stringly-typed at all: **several
booleans that override each other** are a closed vocabulary too. See
[1b · Mutually exclusive booleans](#1b--mutually-exclusive-booleans--one-union).

### 1 · Closed vocabulary → a named union

```ts
// ✗ before — two vocabularies in one channel: "Enter" is a KeyboardEvent.key, "," is a character
separators?: string[];

// ✓ after — one name owns one key AND one paste character
export type TagInputSeparator = "enter" | "comma" | "semicolon" | "space" | "tab";
separators?: TagInputSeparator[];
```

**The union member must own EVERY behaviour derived from it, in one table.** Never re-derive a second
behaviour from the string's shape. The `separators` post-mortem is the whole reason this doc exists:

- The old type let `"Comma"`, `"Spacebar"`, `"COMMA"` type-check and silently do nothing.
- Worse, whether a separator _also_ split a pasted list was computed as `s.length === 1` — from
  **spelling instead of intent**. So `separators={["Enter"]}` produced an empty splitter set and the
  paste handler bailed out entirely: pasting a newline-separated list did nothing, forever, with no
  error anywhere. The bug was only findable because the retype forced someone to enumerate the set.
- `["Escape"]` would have hijacked the close key. An open type invites values you never meant.

A new capability means **a new name in the union**, not a wider type. Where several tokens combine,
take an **array of names** (`separators`, `Toast` action `rel`) — that is the library's one idiom for
"a set of named tokens", and it beats enumerating every combination by hand.

### 1b · Mutually exclusive booleans → one union

The closed-set rule is about **the shape of the value set**, not about `string`. When two or more
boolean props answer the **same question** and only one can win, they are a union spelled wrong.

```ts
// ✗ before — the type permits a state the component then has to talk you out of
wrap?: boolean;      // @default false
truncate?: boolean;  // @default false — "mutually exclusive with `wrap` (wins)"

if (isDev && wrap && truncate) {
  console.warn("[jenosize-ui] <Badge> received both `wrap` and `truncate`; they are mutually exclusive…");
}

// ✓ after — the contradiction is unrepresentable, so the warning is deleted, not silenced
export type OverflowMode = "truncate" | "wrap" | "visible";
overflow?: OverflowMode;
```

**A dev-warn policing a contradiction is the tell.** The warning exists only because the type
invented a state the component does not have, and a runtime warning is strictly weaker than a
compile error — it fires in dev, for whoever happens to be looking at the console.

Two things the union buys that the boolean pair structurally cannot:

- **The "neither" state gets a name.** `wrap={false} truncate={false}` is a default nobody can
  spell, so it never appears in docs, demos, or a prop table. `overflow="visible"` is a member: it
  is listed, testable, and overridable back to from a group default.
- **The default can be a real member.** `Button` defaults to `truncate`. As booleans that needs
  `truncate?: boolean = true` plus a rule that `wrap` silently cancels it — a `true`-by-default
  boolean with an invisible suppressor. As a union it is just `overflow = "truncate"`.

Then put every class the mode drives in **ONE table** (`src/lib/overflow.ts`, beside `lib/color.ts`
and `lib/seamless.tsx`) so a consumer reads the mapping instead of re-deriving `whitespace-nowrap` /
`truncate` / `break-words` locally — the same "the member owns every derived behaviour" rule as §1.

**This does not make booleans suspect.** `disabled`, `fullWidth`, `loading`, `seamless` are
independent switches — setting several is meaningful and composes. The test is not "are these
booleans?" but **"is setting both of them meaningful?"** If the answer is no, it is one prop.

Signals you are looking at this case:

- every member documented `@default false`, with one of them declared the winner;
- the phrase "mutually exclusive" in a TSDoc block;
- an `a && b` dev-warn, or a `b && !a` guard threaded through the render.

### 2 · Defined by a sibling prop → a generic

A list control's `value` is not free — it must be one of the `options` you just passed. Every
data-first control threads a value generic, so the two props are checked against each other:

```ts
export interface Option<V extends string = string> { value: V; /* … */ }

export interface SelectProps<Value extends string = string, Multiple extends … > {
  options?: OptionList<SelectOption<Value>>;
  value?: (Multiple extends true ? NoInfer<Value>[] : NoInfer<Value>) | null;
}
```

Three things make this work, and all three are load-bearing:

- **`NoInfer` on the value props.** Without it TypeScript infers `Value` from `value` as well and
  widens the union to include the typo — the check silently evaporates rather than failing loudly.
- **`readonly` option lists** (`OptionList<O>`), because `as const` produces a `readonly` tuple and
  that is exactly the input that makes the union literal. A mutable array is still assignable, so
  this is strictly more permissive than the old `OptionOrGroup<O>[]`.
- **Graceful degradation.** A widened annotation (`const OPTS: SelectOption[]`) leaves
  `Value = string` — i.e. the historical behaviour. The check appears where the data is precise and
  never blocks a caller whose data isn't.

Covered: **Select · Combobox · RadioGroup · CheckboxGroup** (including `allValues`) **· TagGroup ·
Tabs** (`items`) **· DropdownMenu** (radio clusters). Each is pinned by a `*.test-d.tsx` beside it.

Two documented limits:

- **`Combobox creatable` reopens the value space** to plain `string`, because coining a value that is
  deliberately _not_ in `options` is the entire point of that mode. Encoding it (`CoinedValue`) is the
  difference between a type that tells the truth and one that forces the honest caller to widen their
  own `options` to shut it up.
- **`DropdownMenu` is the weakest of the seven, on purpose.** `items` is one heterogeneous recursive
  array, so TypeScript infers a single `V` across every radio cluster in the menu. A value matching no
  option _anywhere in the menu_ is a compile error (the real-world typo); a value belonging to a
  _different cluster in the same menu_ is not caught. Giving each cluster its own union would mean
  turning rows into factory calls, which AGENTS §11 forbids — `items` is plain data.
  `DropdownMenu.test-d.tsx` pins both the check and the gap.

### 3 · Genuinely open → keep the type, add a tripwire

Some sets are open at the type level and still wrong at runtime. TypeScript has no "matches this
grammar" and no "positive integer", so these props stay `string`/`number` — but each one **must** be
listed in `OPEN_BY_DESIGN` in `scripts/check-prop-types.mjs` with a written reason, and anything that
silently absorbs a bad value **owes a dev-mode warning** via `src/lib/dev-warn.ts`.

| Category           | Examples                                             | Tripwire                                    |
| ------------------ | ---------------------------------------------------- | ------------------------------------------- |
| `free-text`        | `label`, `hint`, `error`, `placeholder`, `tooltip`   | none needed — any string is valid           |
| `caller-data`      | `value`, `defaultValue`, `name`, `id`                | none — it is the caller's own data          |
| `url`              | `src`, `href`, `imageSrc`                            | none                                        |
| `class-hook`       | `className`, `style`                                 | none — an escape hatch by decision (see §4) |
| `platform-grammar` | `accept` (the HTML accept attribute)                 | **warn** on an entry that matches nothing   |
| `dsl`              | `DateInput.format` (date-fns tokens)                 | **warn** on an unparseable format           |
| `scalar`           | `maxRows`, `rows`, `maxDigits`, `limit`, `smallStep` | **warn** unless a positive integer          |

Why a warning and not a clamp: `formatCardNumber` used to do `Math.max(0, maxDigits)`, so
`maxDigits={0}` produced a field that accepted nothing and complained about nothing. **A clamp hides
the mistake; a warning reports it.**

Helpers live in `src/lib/dev-warn.ts` — `devWarn`, `warnPositiveInt`, `warnExclusive` — so the
`[jenosize-ui]` prefix and the production strip are identical everywhere.

### 4 · Forbidden by the house rules → out of the type

If AGENTS forbids it, the type should not offer it. `imageProps` accepts everything an `<img>` takes
**except `src`/`alt`**, which have dedicated props that also drive the fallback wiring — accepting
them in both places was a second channel for the same thing that quietly lost.

**`style` is the deliberate exception.** It stays accepted on every component (all 15 interfaces,
including `Textarea`, which used to be the lone outlier that omitted it) as an escape hatch. What is
_not_ acceptable is a component silently discarding it, or a caller silently discarding ours:

```tsx
// ✗ before — `{...rest}` lands after ours, so a caller `style` wiped the scroll-fade mask entirely
<Field.Control style={fadeStyle} {...rest} />

// ✓ after — merged, ours winning per key, the caller's other properties preserved
<Field.Control {...rest} style={{ ...rest.style, ...fadeStyle }} />
```

Where two props genuinely fight and no type can say so (`Textarea autoResize` writes
`el.style.height` imperatively, so a caller `style.height` loses on the next keystroke), that is a
tripwire case — see §3.

## Deliberate keeps (do not "fix" these)

Recorded so they aren't re-litigated:

- **`PaymentInput.acceptedBrands?: A extends readonly CardType[]`** — generic-narrowed so `brand` is
  constrained to the brands you accept. The exemplar; copy this shape.
- **`NumberInput.format?: Intl.NumberFormatOptions`** — a platform type is better than a bespoke union.
- **`NumberInput.step?: number | "any"`** — `"any"` is a named literal in a union (mirroring the HTML
  attribute), not an open string.
- **`Avatar`'s `status` / `verified` / `count` / `badge`** — four props, one indicator slot, resolved
  by a documented priority chain. A discriminated union would be more honest but materially worse to
  write (`verified` as a boolean is the whole appeal), so the chain stays and `warnExclusive` reports
  the contradiction instead.
- **`DateInput.format`** — an open token DSL by design: "everything else is a literal separator" means
  the punctuation is written, not chosen from an enum. Already dev-warns on an unparseable value.

## Enforcement

| Layer              | What it catches                                                                                                                                         |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm props:check` | a public prop typed bare `string`/`string[]`/`number` that is not in `OPEN_BY_DESIGN`; a control exposing `options`/`items` whose `value` is still bare |
| `pnpm typecheck`   | the `*.test-d.tsx` files — every `@ts-expect-error` **must** error, so a guarantee that regresses fails the build                                       |
| `eslint`           | `@typescript-eslint/no-explicit-any` (already `error`)                                                                                                  |
| review             | whether a _new_ prop's value set is really open, or just hasn't been enumerated yet                                                                     |

`props:check` reads the committed **`api-snapshot.md`**, which already lists every public export's
members with declared types and is kept fresh by `api:check`. That is deliberate: it sees exactly the
public surface, so it can't be fooled by internal `Record<K, { root: string }>` style maps — a source
regex produced 11 such false positives on the first attempt, and a gate with false positives is a gate
people learn to bypass.

**Writing an `@ts-expect-error` inside JSX:** TypeScript anchors the error at the attribute for a
single-line element, at the **attribute line** inside a multi-line element, and at the **object
literal** for an entry in an array prop. A `{/* @ts-expect-error */}` comment above an element only
covers the element's own line and will report as unused.
