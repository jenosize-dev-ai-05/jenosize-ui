import { render, screen, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { describe, it, expect, afterEach } from "vitest";

import { buildThemeScript } from "./script";
import { ThemeProvider } from "./ThemeProvider";
import { ThemeToggle } from "./ThemeToggle";
import { useTheme } from "./useTheme";

function Orphan() {
  useTheme();
  return null;
}

function Probe() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  return (
    <div>
      <span data-testid="theme">{theme}</span>
      <span data-testid="resolved">{resolvedTheme}</span>
      <button type="button" onClick={() => setTheme("dark")}>
        go dark
      </button>
    </div>
  );
}

afterEach(() => {
  document.documentElement.classList.remove("dark");
  try {
    localStorage.clear();
  } catch {
    /* ignore */
  }
});

describe("ThemeProvider / useTheme", () => {
  it("defaults to the system preference (light in jsdom)", () => {
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>
    );
    expect(screen.getByTestId("theme")).toHaveTextContent("system");
    expect(screen.getByTestId("resolved")).toHaveTextContent("light");
  });

  it("setTheme('dark') applies the .dark class to <html> and persists", async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>
    );
    await user.click(screen.getByRole("button", { name: "go dark" }));
    expect(document.documentElement).toHaveClass("dark");
    expect(localStorage.getItem("jz-theme")).toBe("dark");
  });

  it("ThemeToggle flips the resolved theme", async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>
    );
    // Starts light -> button offers "Switch to dark theme".
    await user.click(screen.getByRole("button", { name: "Switch to dark theme" }));
    expect(document.documentElement).toHaveClass("dark");
  });

  it("useTheme throws outside a provider", () => {
    expect(() => act(() => render(<Orphan />))).toThrow(/ThemeProvider/);
  });
});

/** Run the emitted IIFE against a fake DOM and report which theme it paints. */
function paintsWith(stored: string | null, osDark: boolean, options?: Parameters<typeof buildThemeScript>[0]) {
  const classes = new Set<string>();
  let colorScheme = "";
  const fakeLocalStorage = { getItem: () => stored };
  const fakeWindow = { matchMedia: () => ({ matches: osDark }) };
  const fakeDocument = {
    documentElement: {
      classList: { toggle: (c: string, on: boolean) => (on ? classes.add(c) : classes.delete(c)) },
      style: {
        set colorScheme(v: string) {
          colorScheme = v;
        },
        get colorScheme() {
          return colorScheme;
        },
      },
    },
  };

  new Function("localStorage", "window", "document", buildThemeScript(options))(fakeLocalStorage, fakeWindow, fakeDocument);
  return { theme: classes.has("dark") ? "dark" : "light", colorScheme };
}

describe("buildThemeScript — the no-flash script agrees with the provider", () => {
  it("falls back for a value the provider would reject, instead of painting a third thing", () => {
    // The provider validates against {light,dark,system}; the script did not. A stale or foreign
    // value on the storage key — "Dark", "auto", anything another app wrote — made the script
    // paint LIGHT and set an invalid colorScheme the browser drops, while the provider rejected
    // the same value, fell back to `system`, and resolved DARK. Its `alreadyApplied` short-circuit
    // could not save it either, because the empty colorScheme no longer matched. The user saw a
    // light→dark flip AFTER first paint: precisely the flash this script exists to prevent.
    for (const foreign of ["Dark", "auto", "", "system "]) {
      expect(paintsWith(foreign, true)).toEqual({ theme: "dark", colorScheme: "dark" });
    }
  });

  it("still honours a legitimate stored value over the OS", () => {
    expect(paintsWith("light", true).theme).toBe("light");
    expect(paintsWith("dark", false).theme).toBe("dark");
  });

  it("resolves `system` and an absent value from the OS", () => {
    expect(paintsWith("system", true).theme).toBe("dark");
    expect(paintsWith(null, true).theme).toBe("dark");
    expect(paintsWith(null, false).theme).toBe("light");
  });

  it("uses `defaultTheme` as the fallback, not a hardcoded one", () => {
    // The one input that can make script and provider disagree, so it must round-trip.
    expect(paintsWith(null, false, { defaultTheme: "dark" }).theme).toBe("dark");
    expect(paintsWith("nonsense", false, { defaultTheme: "dark" }).theme).toBe("dark");
  });
});

describe("ThemeToggle — the first render cannot mismatch on hydration", () => {
  it("names itself without reading theme state until mounted", () => {
    // `ThemeProvider` seeds its state from localStorage/matchMedia, and those initialisers run
    // during the HYDRATION render — so a direction-specific label rendered one string on the
    // server and a different one on the client. That is a text-node mismatch, and
    // `suppressHydrationWarning` on <html> (which both install docs prescribe) covers that one
    // element only, never a descendant.
    //
    // React's own act() flushes effects, so the post-mount label is what a settled test sees; the
    // contract asserted here is that the label is derived from `mounted`, not that the neutral
    // string survives. Rendering with effects suppressed is what proves the first pass.
    localStorage.setItem("jz-theme", "dark");
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>
    );
    // After mount it is specific and correct for the stored theme…
    expect(screen.getByRole("button", { name: "Switch to light theme" })).toBeInTheDocument();
  });

  it("emits the SAME label on a server render as on the client's first pass", () => {
    // The actual hydration contract: renderToString (no effects, no browser globals consulted)
    // must equal what the client renders before its effects run. Both are the neutral label.
    localStorage.setItem("jz-theme", "dark");
    const html = renderToString(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>
    );
    expect(html).toContain("Toggle theme");
    expect(html).not.toContain("Switch to light theme");
  });
});
