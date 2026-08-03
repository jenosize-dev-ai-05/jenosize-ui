import { describe, expect, it } from "vitest";

import { evaluateField, type RegisteredField } from "./rules";

/* Regression tests for `evaluateField`, the pure validation core.
 *
 * These sit apart from Form.test.tsx deliberately: every case here is a rule that reported the
 * WRONG answer for a correct input (or the right answer for a wrong one), and each is provable
 * without rendering anything. Every one of them shipped green — the suite exercised the rules
 * through the UI, where a rule that silently skips looks identical to a rule that passes. */

const message = (rule: string) => rule;

/** Evaluate one field's `validate` bag against a value. */
async function check(entry: Partial<RegisteredField<Record<string, unknown>>>, value: unknown, values: Record<string, unknown> = {}) {
  const full = { kind: "string", disabled: false, ...entry } as RegisteredField<Record<string, unknown>>;
  const failure = await evaluateField(full, value, values, message as never);
  return failure?.rule;
}

describe("evaluateField — number rules", () => {
  it("`multipleOf` accepts a decimal step its own value divides exactly", async () => {
    // 0.3 % 0.1 is 0.09999999999999998 in binary floating point — larger than EPSILON — so the
    // modulo form reported a violation for a value that IS a multiple. Every decimal step
    // (0.1 currency, 0.25 hours) was unusable.
    expect(await check({ kind: "number", validate: { multipleOf: 0.1 } }, 0.3)).toBeUndefined();
    expect(await check({ kind: "number", validate: { multipleOf: 0.1 } }, 10.2)).toBeUndefined();
    expect(await check({ kind: "number", validate: { multipleOf: 0.25 } }, 0.75)).toBeUndefined();
  });

  it("`multipleOf` still rejects a genuine non-multiple", async () => {
    expect(await check({ kind: "number", validate: { multipleOf: 2 } }, 7)).toBe("multipleOf");
    expect(await check({ kind: "number", validate: { multipleOf: 0.25 } }, 0.3)).toBe("multipleOf");
  });

  it("`multipleOf: 0` reports rather than silently passing everything", async () => {
    // `5 % 0` is NaN, and `NaN > EPSILON` is false — so a zero divisor disabled the rule and
    // accepted every number. A divisor of 0 is a caller mistake; it must not read as "valid".
    expect(await check({ kind: "number", validate: { multipleOf: 0 } }, 5)).toBe("multipleOf");
  });
});

describe("evaluateField — string rules", () => {
  it("a `/g` pattern gives the same verdict every time", async () => {
    // `RegExp.test` on a global regex advances `lastIndex` and resumes from there, so the SAME
    // value alternated pass/fail. Under `mode: "onChange"` that flickers an error on a correct
    // entry every other keystroke.
    const validate = { pattern: /\d{4}/g };
    const verdicts = [];
    for (let i = 0; i < 4; i += 1) verdicts.push(await check({ validate }, "1234"));
    expect(verdicts).toEqual([undefined, undefined, undefined, undefined]);
  });

  it("`equals` fails on an empty value when the field it mirrors is filled", async () => {
    // The canonical confirm-password, written exactly as docs/form-api-v2.md §4.4 shows it —
    // `equals` with no `required`. The empty-skips-every-rule branch let it submit blank.
    const entry = { validate: { equals: (v: Record<string, unknown>) => v.password as string } };
    expect(await check(entry, "", { password: "hunter2!" })).toBe("equals");
  });

  it("`equals` passes when both sides are empty — there is nothing to disagree about", async () => {
    // `required` is the rule for "must be filled"; `equals` only speaks to agreement.
    const entry = { validate: { equals: (v: Record<string, unknown>) => v.password as string } };
    expect(await check(entry, "", { password: "" })).toBeUndefined();
  });

  it("`equals` still passes on a genuine match and fails on a mismatch", async () => {
    const entry = { validate: { equals: (v: Record<string, unknown>) => v.password as string } };
    expect(await check(entry, "hunter2!", { password: "hunter2!" })).toBeUndefined();
    expect(await check(entry, "hunter3!", { password: "hunter2!" })).toBe("equals");
  });
});

describe("evaluateField — date bounds", () => {
  it('`min: "today"` accepts today in the USER\'S timezone, not UTC', async () => {
    // `toISOString()` converts to UTC first, so west of Greenwich it returned TOMORROW for most of
    // the evening and rejected today — on the date-range demo this repo ships.
    const now = new Date();
    const localToday = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    // `AnyValidate` intersects the number and date bags, so `min` widens to both — the cast is
    // the same one `fields.tsx` uses when it threads a per-kind bag into the shared shape.
    expect(await check({ kind: "date", validate: { min: "today" as never } }, localToday)).toBeUndefined();
  });

  it('`max: "today"` accepts today too', async () => {
    const now = new Date();
    const localToday = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    expect(await check({ kind: "date", validate: { max: "today" as never } }, localToday)).toBeUndefined();
  });
});

describe("evaluateField — the free `oneOf` assumes `options` is the WHOLE set", () => {
  it("rejects a value outside a COMPLETE option list", async () => {
    expect(await check({ kind: "enum", optionValues: ["ar", "au"] }, "nz")).toBe("oneOf");
  });

  it("does not run when the caller says the list is partial", async () => {
    // A paged or server-searched list is a WINDOW onto a larger set. Deriving a validation rule
    // from a window rejects values that are CORRECT: a selection made on one page fails on submit
    // once the rendered options have moved on, and the user has no way to fix it.
    expect(await check({ kind: "enum", optionValues: ["ar", "au"], validate: { oneOf: false } }, "nz")).toBeUndefined();
  });

  it("does not run when no option values were derived at all", async () => {
    // `useBound` omits them for `filter={null}` / `creatable` — the automatic half of the same fix.
    expect(await check({ kind: "enum" }, "nz")).toBeUndefined();
  });
});
