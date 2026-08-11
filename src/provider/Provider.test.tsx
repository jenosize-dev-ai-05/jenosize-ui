/**
 * The link escape hatch, proved at every site that owns an `<a href>`.
 *
 * The defect this closes: in a client-routed app a plain anchor is a full document navigation, so
 * every sidebar click re-downloads the bundle, re-mounts React and resets the shell — measured on a
 * 34-row rail, the nav's own scroll position snaps back to 0. `BreadcrumbItem.render` already
 * shipped the fix for ONE component; this is the same escape hatch declared once for all of them.
 *
 * Every test asserts the DOM element, not a class: "did the library render the caller's component
 * instead of an anchor" is the entire contract.
 */

import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";

import { Breadcrumb } from "../components/breadcrumb/Breadcrumb";
import { Callout } from "../components/callout/Callout";
import { DropdownMenu } from "../components/dropdown-menu/DropdownMenu";
import { HeaderNavigation } from "../components/header-navigation/HeaderNavigation";
import { SidebarNavigation } from "../components/sidebar-navigation/SidebarNavigation";
import { Table } from "../components/table/Table";
import { useTable } from "../components/table/use-table";
import { toast, ToastProvider } from "../components/toast/Toast";

import { JenosizeUIProvider } from "./Provider";

import type { LinkProps } from "../lib/link";
import type { NavLink } from "../lib/nav";

/**
 * Stands in for `next/link`, and it is a `forwardRef` ON PURPOSE.
 *
 * `next/link` and React Router's `Link` are both `forwardRef` results — objects with a
 * `$$typeof`, not callables. While the context held a render FUNCTION that the library invoked
 * directly, `link={Link}` threw `TypeError: renderLink is not a function`: the one shape the
 * feature exists to accept was the one shape it rejected. A plain-function stand-in would not
 * have caught that.
 */
const RouterLink = React.forwardRef<HTMLAnchorElement, LinkProps>(function RouterLink({ href, children, ...rest }, ref) {
  return (
    <a ref={ref} data-router-link={href} href={href} {...rest}>
      {children}
    </a>
  );
});

// `NavLink[]`, not `NavItem[]` — HeaderNavigation takes rows only (a separator has no label),
// and both navs accept this narrower shape.
/** React Router names the destination `to`. The wrapper must spread its rest or the merged
 *  className / `aria-current` are silently dropped — which a screenshot would never show. */
function ToLink({ href, ...rest }: LinkProps) {
  return <a data-to={href} href={href} {...rest} />;
}

const NAV: NavLink[] = [{ label: "Members", href: "/members" }];

/** A two-tier nav — the `secondary` tier is what `secondary="tabs"` renders as a strip. */
const TIERED: NavLink[] = [{ label: "Settings", href: "/settings", items: [{ label: "Team", href: "/settings/team" }] }];

/** `useTable` is the state owner, so a table needs a component of its own to hold the hook. */
function RecordsTable() {
  const table = useTable({ rows: [{ id: "1", name: "Ada" }], columns: [{ key: "name", header: "Name" }], getRowId: (r) => r.id });
  return <Table table={table} rowActions={() => [{ display: "link", label: "Open", href: "/records/1" }]} />;
}

function withRouter(ui: React.ReactNode) {
  return render(<JenosizeUIProvider link={RouterLink}>{ui}</JenosizeUIProvider>);
}

/* ── `link` identity fixtures ───────────────────────────────────────────────────────────────────── */

/** A wrapper with ONE identity for the lifetime of the module — the form the docs now prescribe. */
const HoistedLink = ({ href, ...rest }: LinkProps) => <a data-hoisted={href} href={href} {...rest} />;

/** An inline wrapper, i.e. a NEW component type on every render — the form that remounts. */
const InlineWrapperApp = () => {
  const [, force] = React.useState(0);
  inlineBump = () => force((n) => n + 1);
  return (
    <JenosizeUIProvider link={({ href, ...rest }: LinkProps) => <a href={href} {...rest} />}>
      <SidebarNavigation aria-label="Main" items={NAV} />
    </JenosizeUIProvider>
  );
};

/* The re-render is triggered through a captured setter rather than by clicking a button, and that is
 * not incidental: clicking moves focus to the button, so the focus assertions below would fail for a
 * reason that has nothing to do with remounting (they did, on the first attempt). It also models the
 * real case better — a provider re-rendering because something ELSE in the app changed. */
let bump = () => {};
let inlineBump = () => {};

function StableWrapperApp({ link }: { link: React.ComponentType<LinkProps> }) {
  const [, force] = React.useState(0);
  bump = () => force((n) => n + 1);
  return (
    <JenosizeUIProvider link={link}>
      <SidebarNavigation aria-label="Main" items={NAV} />
    </JenosizeUIProvider>
  );
}

describe("JenosizeUIProvider — `link`", () => {
  it("routes a SidebarNavigation row through the app's link", () => {
    withRouter(<SidebarNavigation aria-label="Main" items={NAV} />);
    const row = screen.getByRole("link", { name: "Members" });
    expect(row).toHaveAttribute("data-router-link", "/members");
    expect(row).toHaveAttribute("href", "/members");
  });

  it("routes a collapsed rail row too — the same nav, a different branch", () => {
    withRouter(<SidebarNavigation aria-label="Main" items={NAV} collapsed />);
    expect(screen.getByRole("link", { name: "Members" })).toHaveAttribute("data-router-link", "/members");
  });

  it("routes the brand lockup", () => {
    withRouter(<SidebarNavigation aria-label="Main" items={NAV} brand={{ logo: <svg />, name: "Acme", href: "/" }} />);
    expect(screen.getByRole("link", { name: "Acme" })).toHaveAttribute("data-router-link", "/");
  });

  it("routes a HeaderNavigation row", () => {
    withRouter(<HeaderNavigation aria-label="Main" items={NAV} />);
    expect(screen.getByRole("link", { name: "Members" })).toHaveAttribute("data-router-link", "/members");
  });

  it('routes the HeaderNavigation `secondary="tabs"` tier — the site that used to call location.assign', () => {
    /* `TabItem` carried neither `href` nor `render`, so this tier navigated with
     * `globalThis.location.assign(link.href)`: a full document load the provider could not reach,
     * with no anchor at all — hence no ⌘-click, no middle-click, no status-bar URL. Asserting the
     * ELEMENT is the whole point; a `role="tab"` that is a `<button>` passes nothing here. */
    withRouter(<HeaderNavigation aria-label="Main" items={TIERED} activeHref="/settings/team" secondary="tabs" />);
    const tab = screen.getByRole("tab", { name: "Team" });
    expect(tab.tagName).toBe("A");
    expect(tab).toHaveAttribute("data-router-link", "/settings/team");
    /* `aria-selected` says which tab is SHOWING; only `aria-current` says which page you are ON. */
    expect(tab).toHaveAttribute("aria-current", "page");
  });

  it("a per-item `render` wins over the provider in the tabs tier", () => {
    withRouter(
      <HeaderNavigation
        activeHref="/settings/team"
        aria-label="Main"
        items={[{ label: "Settings", href: "/settings", items: [{ label: "Team", href: "/settings/team", render: <ToLink href="/settings/team" /> }] }]}
        secondary="tabs"
      />
    );
    const tab = screen.getByRole("tab", { name: "Team" });
    expect(tab).toHaveAttribute("data-to", "/settings/team");
    expect(tab).not.toHaveAttribute("data-router-link");
  });

  it("a DISABLED tab in that tier is never an anchor", () => {
    // No destination ⇒ no link, and `disabled` is a destination-less state: `<a>` has none.
    withRouter(
      <HeaderNavigation
        activeHref="/settings"
        aria-label="Main"
        items={[{ label: "Settings", href: "/settings", items: [{ label: "Team", href: "/settings/team", disabled: true }] }]}
        secondary="tabs"
      />
    );
    expect(screen.getByRole("tab", { name: "Team" }).tagName).not.toBe("A");
  });

  it("a DISABLED collapsed rail row is inert, exactly as the expanded row is", () => {
    /* `railClass` only appended `cursor-not-allowed opacity-50`, so a disabled row rendered a
     * focusable, clickable, Enter-activatable `<a href>` announced as an ordinary link — while the
     * SAME row expanded was an inert `<span aria-disabled>`. One nav, two answers, decided by
     * whether the column happened to be collapsed. */
    withRouter(<SidebarNavigation aria-label="Main" collapsed items={[{ label: "Members", href: "/members", disabled: true }]} />);
    expect(screen.queryByRole("link", { name: "Members" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Members" })).toBeNull();
    // Still NAMED, though — it is icon-only, so losing the name would trade one defect for another.
    expect(screen.getByText("Members")).toBeInTheDocument();
  });

  it("forwards a per-item `render` into the collapsed flyout", async () => {
    /* `toMenuItems` forwarded `label`/`href`/`leading`/`trailing`/`active`/`disabled`/`onClick` and
     * NOT `render`, and `DropdownMenuActionItem` had no `render` to receive it — so a row carrying a
     * hand-picked `<Link>` silently fell back to the provider's link the moment the rail collapsed. */
    const user = userEvent.setup();
    withRouter(
      <SidebarNavigation
        aria-label="Main"
        collapsed
        items={[{ label: "Settings", items: [{ label: "Team", href: "/settings/team", render: <ToLink href="/settings/team" /> }] }]}
      />
    );
    await user.click(screen.getByRole("button", { name: "Settings" }));
    const row = await screen.findByRole("menuitem", { name: "Team" });
    expect(row).toHaveAttribute("data-to", "/settings/team");
    expect(row).not.toHaveAttribute("data-router-link");
  });

  it("a DISABLED menu row carries no href at all", async () => {
    /* Base UI's `useButton` preventDefaults the click, which HID this: activation was blocked while
     * the `href` stayed in the DOM, so right-click → "Open link in new tab" / "Copy link address"
     * still worked on a row the app had declared forbidden. */
    const user = userEvent.setup();
    withRouter(<DropdownMenu items={[{ label: "Open", href: "/records/1", disabled: true }]} trigger={<button type="button">Actions</button>} />);
    await user.click(screen.getByRole("button", { name: "Actions" }));
    const row = await screen.findByRole("menuitem", { name: "Open" });
    expect(row).not.toHaveAttribute("href");
    expect(row.tagName).not.toBe("A");
  });

  /* The BRAND lockup is the ninth `href` site AGENTS §4 names, and it was the one the first rollout
   * missed — it stayed a hand-written `<a href>` for the whole of that pass, with no test to notice.
   * A wordmark is the most-clicked control in a header, so a bare anchor there is a full document
   * load on the single link most likely to be pressed. */
  it("routes the HeaderNavigation brand lockup", () => {
    withRouter(<HeaderNavigation aria-label="Main" items={NAV} logo={<span>Acme</span>} logoHref="/" />);
    expect(screen.getByRole("link", { name: "Go to homepage" })).toHaveAttribute("data-router-link", "/");
  });

  it("leaves the brand lockup a plain anchor with no provider", () => {
    // The other half of the contract: configuring nothing must render exactly what shipped before.
    render(<HeaderNavigation aria-label="Main" items={NAV} logo={<span>Acme</span>} logoHref="/" />);
    const brand = screen.getByRole("link", { name: "Go to homepage" });
    expect(brand.tagName).toBe("A");
    expect(brand).toHaveAttribute("href", "/");
    expect(brand).not.toHaveAttribute("data-router-link");
  });

  it("renders NO interactive element when the brand has no destination", () => {
    // "No destination ⇒ no link" — an `<a>` without `href` has no role and takes no focus.
    render(<HeaderNavigation aria-label="Main" items={NAV} logo={<span>Acme</span>} />);
    /* Asserted on the ELEMENT, not on the accessible name. Both queries used to be scoped by
     * `{ name: "Go to homepage" }`, a name that only exists inside the branch under test — so the
     * regression this test is for (a `<LinkOrButton>` rendered without the label, i.e. a NAMELESS
     * button wrapping the logo) satisfied both `queryByRole` calls and the test passed. A test whose
     * failure mode is its own query returning nothing cannot fail. */
    expect(screen.getByText("Acme").closest("a, button")).toBeNull();
  });

  /* Identity of the `link` component, which the CALLER owns. An inline wrapper is a new component
   * type per render, and `createElement` with a changed type is an element React cannot reconcile —
   * so the whole link subtree unmounts and remounts, dropping keyboard focus and any router prefetch
   * state. Stabilising it inside the provider was tried and cannot work (see `Provider.tsx`): a
   * memoised wrapper still renders the caller's changing type as a child. So the contract is that a
   * HOISTED wrapper is stable, and an inline one is reported. */
  describe("`link` identity", () => {
    it("a hoisted wrapper survives a provider re-render with focus intact", () => {
      render(<StableWrapperApp link={HoistedLink} />);
      const before = screen.getByRole("link", { name: "Members" });
      act(() => before.focus());

      act(() => bump());

      // The SAME DOM node, still focused — the guarantee the docs' hoisted recipe now rests on.
      expect(screen.getByRole("link", { name: "Members" })).toBe(before);
      expect(before).toHaveFocus();
    });

    it("an inline wrapper remounts the link, and says so", () => {
      /* A type cannot reject an inline arrow — it is a perfectly valid `LinkComponent` — so this is a
       * dev-mode warning, the house answer for a value a type cannot catch (`src/lib/dev-warn.ts`).
       * The remount is asserted alongside it, so the warning is pinned to a real consequence rather
       * than to a style preference. */
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      render(<InlineWrapperApp />);
      const before = screen.getByRole("link", { name: "Members" });
      act(() => before.focus());
      expect(warn).not.toHaveBeenCalled(); // nothing to compare against on the first render

      act(() => inlineBump());

      expect(screen.getByRole("link", { name: "Members" })).not.toBe(before);
      expect(before).not.toHaveFocus();
      expect(warn.mock.calls.flat().join(" ")).toMatch(/changed identity between renders/);
      warn.mockRestore();
    });
  });

  it("routes a Breadcrumb crumb", () => {
    withRouter(<Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Members" }]} />);
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("data-router-link", "/");
  });

  it("routes a Callout action", () => {
    withRouter(<Callout title="Nothing here" actions={[{ label: "Add one", href: "/new" }]} />);
    expect(screen.getByRole("link", { name: "Add one" })).toHaveAttribute("data-router-link", "/new");
  });

  it.each(["primary", "secondary"] as const)("routes a %s Toast action — the card has TWO link shapes", (variant) => {
    render(
      <JenosizeUIProvider link={RouterLink}>
        <ToastProvider />
      </JenosizeUIProvider>
    );
    act(() => {
      toast("Saved", { actions: [{ label: "View", href: "/records/1", variant }] });
    });
    expect(screen.getByRole("link", { name: "View" })).toHaveAttribute("data-router-link", "/records/1");
  });

  it("routes a Table row action", () => {
    withRouter(<RecordsTable />);
    expect(screen.getByRole("link", { name: "Open" })).toHaveAttribute("data-router-link", "/records/1");
  });

  it("routes a DropdownMenu item", async () => {
    // `pointerEventsCheck: 0` matches the component's own suite — Base UI's popup layers make
    // user-event's default check fail on the trigger.
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    withRouter(<DropdownMenu trigger={<button type="button">Open</button>} items={[{ label: "Settings", href: "/settings" }]} />);
    await user.click(screen.getByRole("button", { name: "Open" }));
    await waitFor(() => expect(screen.getByRole("menuitem", { name: "Settings" })).toHaveAttribute("data-router-link", "/settings"));
  });
});

describe("JenosizeUIProvider — the defaults it must not change", () => {
  it("renders a plain <a href> with no provider mounted", () => {
    render(<SidebarNavigation aria-label="Main" items={NAV} />);
    const row = screen.getByRole("link", { name: "Members" });
    expect(row.tagName).toBe("A");
    expect(row).not.toHaveAttribute("data-router-link");
  });

  it("keeps a destination-less row a <button>, provider or not", () => {
    // An `<a>` with no `href` is not a link: no role, no focus, no Enter key. The provider must not
    // turn a pure-`onClick` row into one.
    withRouter(<SidebarNavigation aria-label="Main" items={[{ label: "Sign out", onClick: () => {} }]} />);
    expect(screen.getByRole("button", { name: "Sign out" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Sign out" })).not.toBeInTheDocument();
  });

  it("carries `aria-current` onto the caller's element", () => {
    // The mark that says "you are here" is semantic, not colour — losing it in the swap would be
    // invisible to a screenshot and total to a screen reader.
    withRouter(<SidebarNavigation aria-label="Main" items={NAV} activeHref="/members" />);
    expect(screen.getByRole("link", { name: "Members" })).toHaveAttribute("aria-current", "page");
  });

  it("has no axe violations with a routed nav", async () => {
    const { container } = withRouter(<SidebarNavigation aria-label="Main" items={NAV} activeHref="/members" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("JenosizeUIProvider — destinations the router does not own", () => {
  /* A router link for these is at best pointless and at worst broken, so the app's `link` is
   * skipped and a plain `<a>` is rendered even when a provider IS mounted. */
  it('leaves a `target="_blank"` action a plain <a> — a new tab is a fresh document', () => {
    render(
      <JenosizeUIProvider link={RouterLink}>
        <ToastProvider />
      </JenosizeUIProvider>
    );
    act(() => {
      toast("Exported", { actions: [{ label: "Download", href: "/file.csv", target: "_blank" }] });
    });

    const action = screen.getByRole("link", { name: "Download" });
    expect(action.tagName).toBe("A");
    expect(action).not.toHaveAttribute("data-router-link");
    // Still an anchor that behaves: the destination and the referrer guard both survive.
    expect(action).toHaveAttribute("href", "/file.csv");
    expect(action).toHaveAttribute("rel", "noreferrer");
  });

  it.each([
    ["an absolute URL", "https://example.com/docs"],
    ["a protocol-relative URL", "//cdn.example.com/x"],
    ["a mailto:", "mailto:hi@example.com"],
    ["a tel:", "tel:+6621234567"],
    ["a fragment-only jump", "#section-2"],
  ])("leaves %s a plain <a> — React Router would resolve it as a PATH", (_label, href) => {
    withRouter(<Breadcrumb items={[{ label: "Away", href }, { label: "Here" }]} />);
    const crumb = screen.getByRole("link", { name: "Away" });
    expect(crumb).not.toHaveAttribute("data-router-link");
    expect(crumb).toHaveAttribute("href", href);
  });

  it("still routes an ordinary in-app path", () => {
    withRouter(<Breadcrumb items={[{ label: "Home", href: "/members/12" }, { label: "Here" }]} />);
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("data-router-link", "/members/12");
  });
});

describe("JenosizeUIProvider — `link` is a COMPONENT", () => {
  it("accepts a forwardRef component directly — `link={Link}`, no wrapper", () => {
    // The regression this pins: rendering through `createElement` rather than calling the value.
    // `next/link` and React Router's `Link` are forwardRef OBJECTS, so a direct call threw.
    withRouter(<SidebarNavigation aria-label="Main" items={NAV} />);
    expect(screen.getByRole("link", { name: "Members" })).toHaveAttribute("data-router-link", "/members");
  });

  it("gives a wrapper the props to forward, so a router with a different prop name still works", () => {
    render(
      <JenosizeUIProvider link={ToLink}>
        <SidebarNavigation aria-label="Main" items={NAV} activeHref="/members" />
      </JenosizeUIProvider>
    );
    const row = screen.getByRole("link", { name: "Members" });
    expect(row).toHaveAttribute("data-to", "/members");
    expect(row).toHaveAttribute("aria-current", "page");
  });
});

describe("JenosizeUIProvider — the app's element keeps its own props", () => {
  /* An app may bake props into its `link` — `target`, `prefetch`, a data attribute. The library
   * merges ONTO that element, so whatever it declares must survive at every site.
   *
   * Toast is the one that got this wrong: it clones `{ target, rel }` on, and `cloneElement` writes
   * an explicit `undefined` straight over the element's own prop (a function component has no
   * `defaultProps` to fall back to in React 19). So a nav row kept `_blank` while a toast action
   * silently lost it — one library, two answers, and nothing failed. */
  it("keeps a `target` the renderer set, at every site", () => {
    render(
      <JenosizeUIProvider link={(props) => <RouterLink {...props} target="_blank" />}>
        <SidebarNavigation aria-label="Main" items={NAV} />
        <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Here" }]} />
        <ToastProvider />
      </JenosizeUIProvider>
    );
    act(() => {
      toast("Saved", { actions: [{ label: "View", href: "/records/1" }] });
    });

    for (const name of ["Members", "Home", "View"]) {
      expect(screen.getByRole("link", { name })).toHaveAttribute("target", "_blank");
    }
  });

  it("still lets a toast action's OWN `target`/`rel` win where it declares them", () => {
    render(
      <JenosizeUIProvider link={RouterLink}>
        <ToastProvider />
      </JenosizeUIProvider>
    );
    act(() => {
      toast("Exported", { actions: [{ label: "Download", href: "/f.csv", target: "_blank" }] });
    });
    const action = screen.getByRole("link", { name: "Download" });
    expect(action).toHaveAttribute("target", "_blank");
    expect(action).toHaveAttribute("rel", "noreferrer");
  });
});

describe("JenosizeUIProvider — a per-item `render` outranks it", () => {
  it("on a nav row", () => {
    withRouter(<SidebarNavigation aria-label="Main" items={[{ label: "Members", href: "/members", render: <a data-own-render="" href="/override" /> }]} />);
    const row = screen.getByRole("link", { name: "Members" });
    expect(row).toHaveAttribute("data-own-render");
    expect(row).not.toHaveAttribute("data-router-link");
  });

  it("on a crumb", () => {
    withRouter(<Breadcrumb items={[{ label: "Home", href: "/", render: <a data-own-render="" href="/override" /> }, { label: "Members" }]} />);
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("data-own-render");
  });
});
