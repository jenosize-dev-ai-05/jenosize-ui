import { describe, expect, it } from "vitest";

import { CARD_GHOST, COLUMN_GHOST, DROP_INDICATOR, COLUMN_INDICATOR } from "../components/kanban-board/shared";

import { DRAG_GHOST, GHOST_OFFSET, ghostPosition } from "./drag-ghost";
import { DROP_LINE, DROP_LINE_X, DROP_LINE_Y } from "./drop-line";

/* The viewport these run against. jsdom's default is 1024×768 and `globalThis.innerWidth` is
 * writable there, so the clamp can be exercised at a known size rather than at whatever the runner
 * happens to report. */
const VW = 1024;
const VH = 768;

describe("ghostPosition", () => {
  it("offsets from the pointer when there is room on both axes", () => {
    expect(ghostPosition({ x: 100, y: 100 }, 288)).toEqual({ left: 100 + GHOST_OFFSET, top: 100 + GHOST_OFFSET });
  });

  it("clamps the RIGHT edge by the ghost's own width, so the whole thing stays on screen", () => {
    // The recorded defect from both sides: a 288px ghost dragged to the right edge sat 276px past
    // the viewport, and a tree preview measured `left: 1284` in a 1280px window.
    const left = Number(ghostPosition({ x: VW - 2, y: 100 }, 288).left);
    expect(left).toBe(VW - 288 - GHOST_OFFSET);
    expect(left + 288).toBeLessThanOrEqual(VW);
  });

  it("clamps the BOTTOM edge, which is the axis a tree drag hit first", () => {
    const top = Number(ghostPosition({ x: 100, y: VH - 2 }, 288).top);
    expect(top).toBe(VH - GHOST_OFFSET * 4);
    expect(top).toBeLessThan(VH);
  });

  it("keeps a MINIMUM inset, so a viewport narrower than the ghost does not push it off the LEFT", () => {
    // Without the `Math.max`, the right-edge clamp alone returns a negative coordinate here and the
    // ghost walks off the opposite edge — the failure mode a one-sided clamp hides.
    const { left, top } = ghostPosition({ x: 0, y: 0 }, VW + 400);
    expect(left).toBe(GHOST_OFFSET);
    expect(top).toBe(GHOST_OFFSET);
  });

  it("falls back to a plain offset with no `window`, rather than emitting NaN", () => {
    const win = globalThis.window;
    // @ts-expect-error — deleting the SSR guard's subject is the only way to take that branch.
    delete globalThis.window;
    try {
      expect(ghostPosition({ x: 10, y: 20 }, 288)).toEqual({ left: 10 + GHOST_OFFSET, top: 20 + GHOST_OFFSET });
    } finally {
      globalThis.window = win;
    }
  });
});

/* These are the SSOT assertions: a host may add its own character, but the moment one re-spells the
 * core it has forked, and the next fix lands in one copy again. Asserted by TOKEN (a `split`), not by
 * `includes` — "shadow-lg" is a substring of nothing here today, and that is exactly the kind of
 * near-miss a substring probe passes. */
const tokens = (value: string) => new Set(value.split(" "));

describe("the shared drag paint", () => {
  it.each([
    ["CARD_GHOST", CARD_GHOST],
    ["COLUMN_GHOST", COLUMN_GHOST],
  ])("%s keeps every DRAG_GHOST core token it did not deliberately override", (_name, composed) => {
    const has = tokens(composed);
    // `rounded-*` and `bg-*` are the two a host legitimately overrides (a column ghost is a wider,
    // heavier object on the well's own fill), so they are checked by GROUP rather than by value.
    for (const token of tokens(DRAG_GHOST)) {
      if (token.startsWith("rounded-") || token.startsWith("bg-")) continue;
      expect(has, `${_name} dropped \`${token}\``).toContain(token);
    }
    expect([...has].some((t) => t.startsWith("rounded-"))).toBe(true);
    expect([...has].some((t) => t.startsWith("bg-"))).toBe(true);
  });

  it.each([
    ["DROP_INDICATOR", DROP_INDICATOR, DROP_LINE_Y],
    ["COLUMN_INDICATOR", COLUMN_INDICATOR, DROP_LINE_X],
  ])("%s is the shared rule plus an axis", (_name, composed, axis) => {
    const has = tokens(composed);
    for (const token of tokens(DROP_LINE)) expect(has).toContain(token);
    expect(has).toContain(axis);
  });

  it("draws the two axes at the SAME thickness — they are one rule, turned", () => {
    expect(DROP_LINE_Y.replace("h-", "")).toBe(DROP_LINE_X.replace("w-", ""));
  });
});
