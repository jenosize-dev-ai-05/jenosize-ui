/**
 * The cascade, proved at the layer every component sits on.
 *
 * Two assertions carry the whole pass. The first is that **no provider renders the exact English
 * string** — that is what keeps 80 pixel baselines and every existing accessible-name query valid,
 * and a default that drifts from the literal it replaced is the one silent failure mode this layer
 * has. The second is that an override reaches the DOM. Everything else here is a corner of the
 * merge.
 */

import { render, screen } from "@testing-library/react";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";

import { JenosizeUIProvider } from "../provider/Provider";

import { useLabels, type LabelOverrides, type LabelTable } from "./labels";

const TABLE = {
  selectRow: "Select row",
  columnInfo: (ctx: { header: string }) => `About ${ctx.header}`,
} satisfies LabelTable;

type Labels = LabelOverrides<typeof TABLE>;

/** Stands in for a component: reads the scope, prints both kinds of key. */
function Probe({ labels }: { labels?: Labels }) {
  const t = useLabels("table", TABLE, labels);
  return (
    <>
      <span data-testid="fixed">{t.selectRow}</span>
      <span data-testid="ctx">{t.columnInfo({ header: "Email" })}</span>
    </>
  );
}

const fixed = () => screen.getByTestId("fixed").textContent;
const ctx = () => screen.getByTestId("ctx").textContent;

describe("useLabels", () => {
  it("renders the built-in English default when nothing is configured", () => {
    render(<Probe />);
    expect(fixed()).toBe("Select row");
    expect(ctx()).toBe("About Email");
  });

  it("lets the provider override a fixed key and a ctx key", () => {
    render(
      <JenosizeUIProvider labels={{ table: { selectRow: "เลือกแถว", columnInfo: (c) => `เกี่ยวกับ ${c.header}` } }}>
        <Probe />
      </JenosizeUIProvider>
    );
    expect(fixed()).toBe("เลือกแถว");
    expect(ctx()).toBe("เกี่ยวกับ Email");
  });

  it("lets the instance prop win over the provider", () => {
    render(
      <JenosizeUIProvider labels={{ table: { selectRow: "provider" } }}>
        <Probe labels={{ selectRow: "instance" }} />
      </JenosizeUIProvider>
    );
    expect(fixed()).toBe("instance");
  });

  it("leaves every key it does not mention in English", () => {
    render(
      <JenosizeUIProvider labels={{ table: { selectRow: "เลือกแถว" } }}>
        <Probe />
      </JenosizeUIProvider>
    );
    expect(ctx()).toBe("About Email");
  });

  it("accepts a constant string for a key that takes a context", () => {
    // A language that does not need the interpolation should not have to write `() => "…"`.
    render(<Probe labels={{ columnInfo: "ข้อมูลคอลัมน์" }} />);
    expect(ctx()).toBe("ข้อมูลคอลัมน์");
  });

  it("merges nested providers per scope, inner keys winning", () => {
    render(
      <JenosizeUIProvider labels={{ table: { selectRow: "outer", columnInfo: () => "outer ctx" } }}>
        <JenosizeUIProvider labels={{ table: { selectRow: "inner" } }}>
          <Probe />
        </JenosizeUIProvider>
      </JenosizeUIProvider>
    );
    expect(fixed()).toBe("inner");
    // The outer provider's OTHER key survives — a subtree that translates one string must not blank
    // the rest of the table.
    expect(ctx()).toBe("outer ctx");
  });

  it("keeps a scope an inner provider never mentions", () => {
    render(
      <JenosizeUIProvider labels={{ table: { selectRow: "outer" } }}>
        <JenosizeUIProvider labels={{ badge: { dismiss: "ปิด" } }}>
          <Probe />
        </JenosizeUIProvider>
      </JenosizeUIProvider>
    );
    expect(fixed()).toBe("outer");
  });

  it("returns the defaults object itself when nothing overrides it", () => {
    // The no-provider path must not allocate a merged copy per render — 22 components × every
    // render is the cost of getting this wrong, and it is the overwhelmingly common case.
    let seen: unknown;
    function Identity() {
      seen = useLabels("table", TABLE, undefined);
      return null;
    }
    render(<Identity />);
    expect(seen).toBe(TABLE);
  });

  it("warns and keeps English when a fixed key is given a function", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    // @ts-expect-error — a key that takes no context rejects a function; this proves the RUNTIME
    // behaviour for JS callers, where the type cannot.
    render(<Probe labels={{ selectRow: () => "nope" }} />);
    expect(fixed()).toBe("Select row");
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("labels.table.selectRow"));
    warn.mockRestore();
  });
});
