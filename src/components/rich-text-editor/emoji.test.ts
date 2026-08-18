/**
 * The emoji set and its filter.
 *
 * Two things are worth asserting and one is not. The DATA is not: a test that re-states "🎉 is called
 * party popper" only asserts the table back at itself. What matters is the two rules the table cannot
 * express — the two-character floor that keeps the menu out of ordinary prose, and the ranking that
 * makes the first row usually right, which is the row Enter takes.
 */
import { describe, expect, it } from "vitest";

import { EMOJI, EMOJI_MIN_QUERY, filterEmoji } from "./emoji";

describe("EMOJI", () => {
  it("has a unique character per entry — the character IS the row id", () => {
    expect(new Set(EMOJI.map((entry) => entry.char)).size).toBe(EMOJI.length);
  });

  it("has a lowercase name and lowercase keywords, because the filter never case-folds the table", () => {
    for (const entry of EMOJI) {
      expect(entry.name).toBe(entry.name.toLowerCase());
      for (const keyword of entry.keywords) expect(keyword).toBe(keyword.toLowerCase());
    }
  });
});

describe("filterEmoji — the floor", () => {
  it("returns NOTHING below the minimum, which is what keeps a bare colon from opening a menu", () => {
    expect(filterEmoji("")).toHaveLength(0);
    expect(filterEmoji("a")).toHaveLength(0);
    expect(EMOJI_MIN_QUERY).toBe(2);
  });

  it("returns rows at the minimum", () => {
    expect(filterEmoji("sm").length).toBeGreaterThan(0);
  });

  it("ignores case and surrounding space", () => {
    expect(filterEmoji("  ROCKET ").map((entry) => entry.char)).toContain("🚀");
  });
});

describe("filterEmoji — the ranking", () => {
  it("puts a name-prefix match above a mid-name one", () => {
    // "fire" is the name of 🔥 and appears mid-name in "fire extinguisher".
    const chars = filterEmoji("fire").map((entry) => entry.char);
    expect(chars[0]).toBe("🔥");
    expect(chars).toContain("🧯");
  });

  it("finds an entry by an alias its name does not contain", () => {
    expect(filterEmoji("tada").map((entry) => entry.char)).toContain("🎉");
    expect(filterEmoji("lgtm").map((entry) => entry.char)).toContain("👍");
  });

  it("ranks an alias-prefix above a name-substring", () => {
    // `+1` is 👍's alias; nothing is NAMED "+1".
    expect(filterEmoji("+1")[0]?.char).toBe("👍");
  });

  it("returns nothing for prose, which is what closes the menu", () => {
    expect(filterEmoji("qqzz")).toHaveLength(0);
  });
});

/**
 * The multi-word rules — the half of "the emoji menu keeps closing" that lives here.
 *
 * Almost every name in this table is two or three words, and a single contiguous match could not find
 * any of them by more than their first word: `smiling face` matched nothing at all. Matching per token
 * is what makes the names on screen usable as the search terms they look like.
 */
describe("filterEmoji — the words", () => {
  it("finds a two-word name typed in order", () => {
    expect(filterEmoji("red heart").map((entry) => entry.char)).toContain("❤️");
    expect(filterEmoji("party popper")[0]?.char).toBe("🎉");
  });

  it("finds it in the OTHER order, because a token match has no order", () => {
    expect(filterEmoji("heart red").map((entry) => entry.char)).toContain("❤️");
  });

  it("mixes a name word and an alias word in one query", () => {
    // "tada" is 🎉's alias and "popper" is in its name — neither query is contiguous in either field.
    expect(filterEmoji("tada popper").map((entry) => entry.char)).toContain("🎉");
  });

  it("is an AND — one token that matches nothing drops the row", () => {
    expect(filterEmoji("red qqzz")).toHaveLength(0);
  });

  it("narrows as the second word is typed, rather than widening", () => {
    const one = filterEmoji("red").length;
    const two = filterEmoji("red heart").length;
    expect(two).toBeLessThan(one);
    expect(two).toBeGreaterThan(0);
  });

  it("collapses the trailing space the trigger now allows", () => {
    expect(filterEmoji("rocket ").map((entry) => entry.char)).toEqual(filterEmoji("rocket").map((entry) => entry.char));
  });

  it("ranks a row by its WORST token, so an all-prefix match still leads", () => {
    // Both words are in 🎉's own name; every other survivor scrapes at least one of them mid-word.
    expect(filterEmoji("party popper")[0]?.char).toBe("🎉");
  });
});
