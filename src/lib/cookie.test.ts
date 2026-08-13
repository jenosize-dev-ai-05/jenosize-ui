import { afterEach, describe, expect, it } from "vitest";

import { readCookie, writeCookie } from "./cookie";

/* eslint-disable unicorn/no-document-cookie -- jsdom ships no `cookieStore`, and expiring by hand is
   the only way to reset between tests. See the same note in `cookie.ts` for the production write. */
function clearCookies(): void {
  for (const part of document.cookie.split(";")) {
    const name = part.split("=", 1)[0]?.trim();
    if (name) document.cookie = `${name}=; Path=/; Max-Age=0`;
  }
}
/* eslint-enable unicorn/no-document-cookie */

afterEach(clearCookies);

describe("readCookie — a header string", () => {
  it("reads a value, with or without the spaces a browser inserts", () => {
    expect(readCookie("theme=dark; sidebar=true", "sidebar")).toBe("true");
    expect(readCookie("theme=dark;sidebar=true", "sidebar")).toBe("true");
    expect(readCookie("sidebar=true", "sidebar")).toBe("true");
  });

  it("returns undefined for a name that is not there", () => {
    expect(readCookie("theme=dark", "sidebar")).toBeUndefined();
    expect(readCookie("", "sidebar")).toBeUndefined();
  });

  it("matches the NAME, not a substring of another cookie", () => {
    /* The reason this parses instead of running a regex. A naive `/sidebar=([^;]*)/` matches inside
     * `app-sidebar=` and inside any VALUE containing the text, so it would answer with the wrong
     * entry — and only for the users who happen to have both cookies, which is the worst possible
     * distribution for a bug. */
    expect(readCookie("app-sidebar=true; sidebar=false", "sidebar")).toBe("false");
    expect(readCookie("other=sidebar=true", "sidebar")).toBeUndefined();
  });

  it("decodes a value, and survives one that was never encoded", () => {
    expect(readCookie("greeting=hello%20world", "greeting")).toBe("hello world");
    // A stray `%` is not valid percent-encoding. Hand back what is there rather than throwing on a
    // cookie some other writer set.
    expect(readCookie("greeting=100%", "greeting")).toBe("100%");
  });

  it("reads an empty value as empty, not as absent", () => {
    expect(readCookie("sidebar=", "sidebar")).toBe("");
  });
});

describe("readCookie — a jar", () => {
  it("asks the jar and unwraps `.value`", () => {
    const jar = { get: (name: string) => (name === "sidebar" ? { value: "true" } : undefined) };
    expect(readCookie(jar, "sidebar")).toBe("true");
    expect(readCookie(jar, "theme")).toBeUndefined();
  });
});

describe("writeCookie", () => {
  it("round-trips through document.cookie", () => {
    writeCookie("sidebar", "true");
    expect(readCookie(document.cookie, "sidebar")).toBe("true");
    writeCookie("sidebar", "false");
    expect(readCookie(document.cookie, "sidebar")).toBe("false");
  });

  it("sets Path=/ so the value is the whole app's, not one route's", () => {
    // The default path is the CURRENT directory, so a preference written on /settings/roles would be
    // invisible on /dashboard and the rail would read as having forgotten it.
    let written = "";
    const spy = { set: (value: string) => (written = value) };
    Object.defineProperty(document, "cookie", { configurable: true, get: () => "", set: spy.set });
    writeCookie("sidebar", "true");
    Reflect.deleteProperty(document, "cookie");

    expect(written).toContain("Path=/");
    expect(written).toContain("SameSite=Lax");
    // A year — long enough to outlive a holiday, short enough to expire an abandoned preference.
    expect(written).toContain("Max-Age=31536000");
  });
});
