import { describe, expect, it } from "vitest";

import { readSidebarState } from "./state";

describe("readSidebarState", () => {
  it("reads the stored choice from either source shape", () => {
    expect(readSidebarState("app-sidebar=true", { key: "app-sidebar" }).collapsed).toBe(true);
    expect(readSidebarState("app-sidebar=false", { key: "app-sidebar" }).collapsed).toBe(false);
    expect(readSidebarState({ get: () => ({ value: "true" }) }, { key: "app-sidebar" }).collapsed).toBe(true);
  });

  it("falls back to the app's default when nothing is stored", () => {
    expect(readSidebarState("", { key: "app-sidebar" }).collapsed).toBe(false);
    expect(readSidebarState("", { key: "app-sidebar", defaultCollapsed: true }).collapsed).toBe(true);
  });

  it("treats an unrecognised value as no vote, not as false", () => {
    // Anything other than the two strings we write means the cookie was set by something else, or
    // truncated. The app's own default is a better answer than silently expanding the rail.
    expect(readSidebarState("app-sidebar=yes", { key: "app-sidebar", defaultCollapsed: true }).collapsed).toBe(true);
    expect(readSidebarState("app-sidebar=", { key: "app-sidebar", defaultCollapsed: true }).collapsed).toBe(true);
  });

  it("carries the key, so the write goes back to the name that was read", () => {
    // The one thing an app cannot get wrong here: there is no second place to spell it.
    expect(readSidebarState("", { key: "app-sidebar" }).key).toBe("app-sidebar");
  });
});
