# Verification code input

> A one-time-code field: N square slots that behave as ONE control (one Tab stop, auto-advance, paste-fills-all), wearing the whole Field frame. Slot count and grouping are a single prop — `length={6}` or `length={[3, 3]}`.

- **Status:** stable
- **Primitive:** Base UI `OTPField` (`Root` + `Input`) — the only headless OTP that renders a **real
  `<input>` per slot**, so roving `tabIndex`, auto-advance, paste-from-any-index,
  `autocomplete="one-time-code"` and a hidden submission input are the primitive's, not ours. It also
  reads `useFieldRootContext()` itself, so inside our `FieldFrame` the label, hint, error and invalid
  state wire themselves.
- **Import:** `import { VerificationCodeInput } from "jenosize-ui"`
- **Peer deps:** `@base-ui/react`

## Anatomy

Public surface is a **single** `<VerificationCodeInput>` component. **None of the internals are
public** — there is no parts namespace, no `children`, and no way to style or replace an individual
slot.

```
<VerificationCodeInput>              ← renders FieldFrame → Field.Root
 ├─ Field.Label                      ← from `label` (required `*`: brand → red when invalid)
 ├─ OTPField.Root                    ← role="group", named by the label; aria-describedby merged
 │   ├─ OTPField.Input × N           ← ONE REAL <input> per slot (the box = controlBoxClasses)
 │   ├─ <span aria-hidden>–</span>   ← between groups only, when `length` is an array
 │   └─ hidden <input>               ← name / required / pattern / minLength / maxLength — form submission
 ├─ Field.Description                ← from `hint`; hidden while an error shows
 └─ Field.Error                      ← from a non-empty `error`
```

The slot box is **not a new design**: it is `controlBoxClasses()` from
`src/components/field/shell.tsx` — the same recipe `FieldShell` draws for every bar control — applied
at square geometry with `focus: "self"` (the box **is** the focusable element, so it needs `focus:`
rather than the shell's `focus-within:`). If the `<Input>` edge changes, this changes with it.

## Usage

```tsx
import { VerificationCodeInput } from "jenosize-ui";

export function CheckYourEmail() {
  return (
    <VerificationCodeInput
      label="Verification code"
      length={6}
      required
      hint="We sent it to ada@lovelace.dev — it expires in 10 minutes."
      // `onComplete` is the validation trigger, NOT `onBlur` (see Do / Don't).
      onComplete={(code) => verify(code)}
    />
  );
}

// Grouped, masked, and alphanumeric — all one prop each.
export function Variations() {
  return (
    <>
      <VerificationCodeInput label="Grouped" length={[3, 3]} />
      <VerificationCodeInput label="PIN" length={4} mask="star" />
      <VerificationCodeInput label="Backup code" length={8} validationType="alphanumeric" />
    </>
  );
}

// Form submission: `name` reaches a hidden input the primitive renders, so no Field.Control of ours
// is involved and `autoSubmit` can fire the form the instant the last slot fills.
export function AutoSubmit() {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        console.log(new FormData(e.currentTarget).get("otp"));
      }}
    >
      <VerificationCodeInput label="Verification code" length={6} name="otp" autoSubmit />
    </form>
  );
}
```

## Props

| Prop                          | Type                                               | Default      | Description                                                                                                                                                                                                                                                                                                                                                       |
| ----------------------------- | -------------------------------------------------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `length`                      | `number \| readonly number[]`                      | — (required) | Slot count. A **number** is one flat row (`6` → ▢▢▢▢▢▢); an **array** is groups with a dash between them (`[3, 3]` → ▢▢▢ – ▢▢▢) and the total is the **sum**. Required: a code's length belongs to whoever issues it.                                                                                                                                             |
| `size`                        | `"sm" \| "md" \| "lg"`                             | `"md"`       | Box size ＋ inter-box gap ＋ text size. 36 / 40 / 44px — the `BAR_SIZE` ladder, so a code row lines up with an `<Input>`.                                                                                                                                                                                                                                         |
| `value` / `defaultValue`      | `string`                                           | —            | The whole code as ONE string, shorter than the total while incomplete. `value` is controlled; `defaultValue` is read on mount only.                                                                                                                                                                                                                               |
| `onValueChange`               | `(value: string) => void`                          | —            | Fires on every edit with the **whole** code, never a single character.                                                                                                                                                                                                                                                                                            |
| `onComplete`                  | `(value: string) => void`                          | —            | Fires the moment the last slot fills, including on a completing paste. Never fires on mount. Prefer it over `onBlur` for validation.                                                                                                                                                                                                                              |
| `validationType`              | `"numeric" \| "alpha" \| "alphanumeric" \| "none"` | `"numeric"`  | What a slot accepts. Drives `inputMode`, the hidden input's `pattern`, and which characters a paste keeps.                                                                                                                                                                                                                                                        |
| `mask`                        | `false \| "star" \| "dot"`                         | `false`      | Hide the characters, for PIN entry. Either mode renders the slots as `type="password"` (so the value is unreadable **and** uncopyable); the browser's own bullets are then hidden and **we** paint the glyph, because no browser lets you choose it and each platform draws a different one. ONE prop, so there is no `maskGlyph` to go dead when masking is off. |
| `autoSubmit`                  | `boolean`                                          | `false`      | Call `requestSubmit()` on the owning `<form>` the instant the code completes.                                                                                                                                                                                                                                                                                     |
| `readOnly`                    | `boolean`                                          | `false`      | Show the value but refuse edits. Stays focusable and copyable, at full contrast.                                                                                                                                                                                                                                                                                  |
| `label`                       | `string`                                           | —            | Visible label (`Field.Label`), which **names the slot group**.                                                                                                                                                                                                                                                                                                    |
| `tooltip`                     | `string`                                           | —            | Help-circle tooltip after the label (title line). Stays interactive while `disabled`.                                                                                                                                                                                                                                                                             |
| `tooltipDescription`          | `string`                                           | —            | Secondary line under `tooltip` in the tooltip surface.                                                                                                                                                                                                                                                                                                            |
| `hint`                        | `React.ReactNode`                                  | —            | Helper text under the field (`Field.Description`). Hidden while an `error` shows.                                                                                                                                                                                                                                                                                 |
| `required`                    | `boolean`                                          | `false`      | Marks the field required for submission and appends the brand `*` (red once invalid).                                                                                                                                                                                                                                                                             |
| `hideRequiredIndicator`       | `boolean`                                          | `false`      | Suppress the visual `*` while keeping `required` semantics.                                                                                                                                                                                                                                                                                                       |
| `invalid`                     | `boolean`                                          | `false`      | Red edge ＋ error focus ring and `aria-invalid` on **every** slot.                                                                                                                                                                                                                                                                                                |
| `error`                       | `string`                                           | —            | Error message (`Field.Error`). A **non-empty** `error` also implies `invalid`; `error=""` does not.                                                                                                                                                                                                                                                               |
| `disabled`                    | `boolean`                                          | `false`      | Disables every slot, fades the row and drops it from the tab order.                                                                                                                                                                                                                                                                                               |
| `fullWidth`                   | `boolean`                                          | `true`       | Whether the field **column** takes `w-full`. Only observable where a parent would let the column shrink-to-fit. Bound the field with a width in `className`.                                                                                                                                                                                                      |
| `className`                   | `string`                                           | —            | Layout/spacing only (margin, width, flex/grid placement), merged via `cn()`. Never restyles a slot.                                                                                                                                                                                                                                                               |
| `name`                        | `string`                                           | —            | Name of the hidden submission input `OTPField.Root` renders. Goes to the Root, **never** to `Field.Root`.                                                                                                                                                                                                                                                         |
| `id`                          | `string`                                           | —            | Id of the first slot; the rest derive theirs (`{id}-2`, `{id}-3`, …).                                                                                                                                                                                                                                                                                             |
| _(native `<div>` attributes)_ | `React.ComponentPropsWithoutRef<"div">`            | —            | Forwarded to the group element, so `onFocus` / `onBlur` / `data-*` reach it. `onChange`, `defaultValue` and `children` are omitted — `onValueChange` is the change channel and there are no children.                                                                                                                                                             |

## Variants

**The one axis is `size`** — there is no `variant`, no colour, no shape.

| `size`   | Box  | Gap | Text      | Radius       |
| -------- | ---- | --- | --------- | ------------ |
| `sm`     | 36px | 6px | `text-sm` | `rounded-lg` |
| **`md`** | 40px | 8px | `text-md` | `rounded-lg` |
| `lg`     | 44px | 8px | `text-md` | `rounded-lg` |

Those are `BAR_SIZE`'s own `h-9`/`h-10`/`h-11` and its own `gap-1.5`/`gap-2`/`gap-2`, so a code row
is **exactly** as tall as the `<Input>` stacked above it and starts at the same left edge (measured:
40/40 at md, 44/44 at lg). The corner is `rounded-lg` at every step — a constant in this library, not
a size step.

Two documented deviations from `<Input>`'s own value styling:

- **`text-center font-medium tabular-nums` on each slot.** A lone digit centred in a 40px square
  reads thin at normal weight, and `tabular-nums` is load-bearing: without it `1` and `0` have
  different advance widths and the digits visibly jitter box to box.
- **The grouped form.** `length={[3, 3]}` interleaves an `aria-hidden` `–` between groups. The total
  is the **sum**, so there is no second prop for `length` to disagree with — and therefore no
  dev-warn policing a state the type invented.

## States

Every state below is drawn by `controlBoxClasses()`, so it is identical to `<Input>`'s by
construction, in light **and** `.dark`.

| State           | What changes                                                                                                                                                                | Token                                               |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| resting         | white/raised fill, 1px inset edge, `shadow-xs`                                                                                                                              | `bg-primary` · `outline-primary` · `--shadow-xs`    |
| **filled**      | **nothing but the character** — no fill change, no brand edge                                                                                                               | `text-primary`                                      |
| focus-visible   | inset outline widens 1px → 2px brand, offset `-1` → `-2`                                                                                                                    | `outline-focus-ring`                                |
| invalid / error | red edge on **every** slot; focus ring turns red; `aria-invalid` per slot                                                                                                   | `outline-error_subtle` · `outline-focus-ring-error` |
| disabled        | uniform `opacity-50` ＋ `cursor-not-allowed`, dropped from the tab order                                                                                                    | —                                                   |
| read-only       | **no visual change** — full contrast, still focusable and copyable                                                                                                          | —                                                   |
| masked          | a FILLED slot paints our glyph over it — `AsteriskIcon` (`"star"`) or a filled `CircleIcon` (`"dot"`); the slot is `type="password"` and its own text is `text-transparent` | `text-primary` · `caret-text-primary`               |

> **A filled slot looks the same as an empty one.** This is the most likely thing a reader coming
> from Untitled UI's `PinInput` will expect otherwise — it paints a filled slot
> `text-brand-tertiary_alt ring-2 ring-brand`. Every other field in this library looks identical
> filled and empty, and a control that alone signals "you typed here" teaches the wrong rule.

## Tokens used

- `--color-bg-primary` — the slot fill
- `--color-text-primary` — the digit (TYPE, not `fg-*`)
- `--color-border-primary` — the resting edge, via `outline-primary` (the border rank inverts: this
  is the STRONG edge)
- `--color-border-error_subtle` — the invalid edge
- `--color-focus-ring` / `--color-focus-ring-error` — the widened focus outline
- `--color-fg-quaternary` — the group separator dash (NON-TEXT foreground, so `fg-*` not `text-*`)
- `--shadow-xs` · `--radius-lg` · `--text-sm` / `--text-md`

**No new token is added by this component.** Everything above already existed for the Field family.

## Accessibility

**What the primitive gives for free** (verified in a real browser, not read off the source):

- `role="group"` on the root, named by the `Field.Label` through `aria-labelledby`.
- **Roving `tabIndex` — the whole grid is ONE Tab stop**, and it is entered at the **first empty
  slot** (index 0 when empty, index 2 with `"91"` filled). One Tab press leaves the whole control.
- Auto-advance on type; `Backspace`/`Delete`; `Home`/`End`; `←`/`→` with RTL and boundary modifiers.
  **Arrow movement is bounded by the filled prefix, not by the slot count** — `handleInputFocus`
  vetoes any focus past `value.length`, so on an empty row `→` cannot move at all and with `"913"`
  typed the right-hand bound is slot 3. `Backspace` **always** steps focus back one slot; what
  differs is only which slot it clears (its own when filled, the previous when empty).
- Paste fills every slot from any index and lands focus on the last written one.
- `autocomplete="one-time-code"` and `maxLength={length}` on **slot 0 only** (iOS SMS autofill,
  without a password-manager bubble over every box); `autocomplete="off"` on the rest.
- A hidden `<input>` carrying `name` / `required` / `pattern` / `minLength` / `maxLength`, so form
  submission and constraint validation work with **no `Field.Control` of ours**.
- The field's `aria-describedby` merged onto the group — confirmed to resolve to the hint, and to
  swap to the error message when one shows.
- `aria-invalid` on each slot when the field is invalid and not disabled.

**What we add:** the frame chrome (label, required `*`, help tooltip, hint, error) and the
`aria-hidden` separator — a decorative dash between digit groups adds nothing for a screen reader,
and the value it separates is already announced per slot.

> **Open item — no screen-reader run.** No SR was available in this environment. Everything a reader
> _reaches_ is verified above; whether VoiceOver announces the group's `aria-describedby` **on entry**
> is SR-dependent and unverified. If it does not, the fix is the shape `DateInput` already ships:
> pass `messageId={{ hint, error }}` to `FieldFrame` and put the matching `aria-describedby` on each
> slot. That is internal wiring, not part of the §6 contract, so it costs no gate — but it must not
> be added pre-emptively, because a duplicated `aria-describedby` on both the group and each input
> makes the SR read the hint N+1 times.

## Fixed by design (what we deliberately do NOT expose)

- **No `leading` / `trailing` / `leadingAddon` / `trailingAddon`.** A multi-box grid has no single
  edge to hang an affix on — it would land inside box 1 of N. (We never render `<FieldShell>`, so
  this is a design choice rather than a gate exception; `EXCEPTIONS` in `check-field-parity.mjs`
  stays `{}`.)
- **No display-size family.** Untitled UI's 64 / 80 / 96px steps are not shipped: they need a
  different radius (`xl` vs `lg`) **and** a different type scale, which is two designs under one
  prop rather than one ladder.
- **No public parts, no `children`, no per-slot styling, no `separator` prop, no custom glyph.**
  One divider, ours. A caller who wants a different one wants a different component.
- **No faded `0` placeholder and no fake caret.** The `0` collides with a real `0` digit and reads as
  six zeros to a screen reader; the caret is real because the slots are real inputs (and a blinking
  `<div>` is non-deterministic under `pnpm test:visual`).
- **A filled slot is not brand-coloured** — see States.
- **No `useVerificationCode()` hook.** There is no engine state worth externalising; the value is one
  string.
- **Seamless:** **not seamless.** A multi-box grid has no single box to strip, and it cannot sit
  inside an `<Input>` add-on.

## Do / Don't

- ✅ Validate on `onComplete` — it fires on the last keystroke **and** on a completing paste.
- ❌ Validate on the group's `onBlur`. Blur bubbles, so it also fires on every move between slots and
  would validate a half-typed code. (This is Base UI's behaviour, not something we introduce; it is
  the one real gotcha for a form in React Hook Form's `mode: "onBlur"`.)
- ✅ `length={[3, 3]}` for a grouped code.
- ❌ `length={6}` plus a hand-drawn dash in your own layout.
- ✅ `mask="star"` (or `"dot"`) for a PIN — the glyph is named, never a bare boolean.
- ✅ `name` whenever the value must reach `FormData`.
- ❌ `autoSubmit` **and** `onComplete` doing the same job — pick one, or the code submits twice.
- ❌ A flat `min-w-*` on the field column. An explicit `min-width` REPLACES `min-width: auto` and
  lowers the content floor; `shrink-0` on each slot is what keeps the boxes square, and in hug mode
  (`fullWidth={false}`) it floors the column at the row's full width (measured: 280px for a 6-slot
  `md` row).
