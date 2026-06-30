import { render, screen, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, afterEach } from "vitest";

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
