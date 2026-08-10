/// <reference types="vite/client" />
// The reference is here rather than in tsconfig's `types` array because this is the ONLY file in the
// repo that reads `import.meta.env` — the library itself must never depend on Vite's ambient types.
import { useEffect, useState } from "react";

import type { ChangeFlag } from "./changed-components";

/**
 * The browser half of the dev-only change tags — polls the `apply: "serve"` plugin beside this file.
 *
 * Two switches, both read ONCE at module scope so a disabled run never flashes a tag before the
 * first fetch resolves:
 *  - `import.meta.env.DEV` — the endpoint only exists under `pnpm dev`.
 *  - `localStorage["jz-changed"] !== "off"` — the opt-out. `playground/index.html` sets it from
 *    `?changed=off|on` (same shape as `?theme=`), and `tests/visual/pages.spec.ts` sets it before
 *    first paint so a dirty tree can never move the 80 pixel baselines.
 */

const OFF: Record<string, ChangeFlag> = {};

function enabled(): boolean {
  if (!import.meta.env.DEV) return false;
  try {
    return localStorage.getItem("jz-changed") !== "off";
  } catch {
    return true;
  }
}

const ENABLED = enabled();

/** How often to re-probe while the tab is visible. Cheap: the server caches for 1s and `git status` is ~20ms. */
const POLL_MS = 4000;

export function useChangedComponents(): Record<string, ChangeFlag> {
  const [changed, setChanged] = useState<Record<string, ChangeFlag>>(OFF);

  useEffect(() => {
    if (!ENABLED) return;

    let alive = true;
    const load = async () => {
      try {
        const response = await fetch("/__changed-components");
        const next = response.ok ? ((await response.json()) as Record<string, ChangeFlag>) : OFF;
        if (alive) setChanged(next);
      } catch {
        /* the tags are a convenience — never surface a fetch failure into the page */
      }
    };

    void load();
    const onFocus = () => void load();
    const id = globalThis.setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, POLL_MS);
    globalThis.addEventListener("focus", onFocus);

    return () => {
      alive = false;
      globalThis.clearInterval(id);
      globalThis.removeEventListener("focus", onFocus);
    };
  }, []);

  return changed;
}
