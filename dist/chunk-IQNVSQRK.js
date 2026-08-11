import { RULE_TONE, RULE_PAINT, RULE_TEXTURE } from './chunk-LCG34A5T.js';
import { SOLID, SOLID_BOX, SOLID_GLOSS, BOXED_BOX, BOX_RING } from './chunk-MCQG4H6T.js';
import { overflowClasses } from './chunk-DWKILXHE.js';
import { CheckIcon, XIcon, MinusIcon } from './chunk-BLIZ3CL3.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import * as React3 from 'react';
import { jsxs, jsx, Fragment } from 'react/jsx-runtime';

// src/components/progress-steps/shared.ts
var STEP_SIZE = {
  sm: { marker: "size-5", featured: "size-8", glyph: "size-2.5", featuredGlyph: "size-4", dot: "size-1.5", text: "text-xs", number: "text-xs", gap: "gap-2" },
  md: { marker: "size-6", featured: "size-10", glyph: "size-3", featuredGlyph: "size-5", dot: "size-2", text: "text-sm", number: "text-xs", gap: "gap-3" },
  lg: { marker: "size-8", featured: "size-12", glyph: "size-4", featuredGlyph: "size-6", dot: "size-2.5", text: "text-md", number: "text-sm", gap: "gap-3.5" }
};
var LIST = {
  horizontal: "flex w-full flex-row items-start",
  vertical: "flex flex-col"
};
var LIST_MINIMAL = {
  horizontal: "flex w-full flex-row items-center justify-center",
  vertical: "flex flex-col items-start"
};
var LIST_MINIMAL_GAP = "gap-3";
var LIST_BAR = "gap-4";
var ITEM = {
  horizontal: "relative flex min-w-0 flex-1 basis-0 flex-col",
  // `pb` is the connector's runway: the bar lives INSIDE the row (a full-bleed row cannot keep a
  // guide drawn between rows), so the row must be tall enough to hold it.
  vertical: "relative flex flex-row pb-6 last:pb-0"
};
var ITEM_MINIMAL = {
  horizontal: "relative flex shrink-0 flex-row items-center",
  vertical: "relative flex shrink-0 flex-row pb-6 last:pb-0"
};
var MARKER_BASE = "relative flex shrink-0 items-center justify-center rounded-full transition-colors";
var MARKER_STATUS = {
  // Measured: white surface, `inset 0 0 0 1.5px` neutral-300, inner dot neutral-400.
  incomplete: {
    box: "bg-primary ring-[1.5px] ring-inset ring-primary",
    glyph: "text-fg-quaternary",
    label: "text-secondary",
    description: "text-tertiary"
  },
  // The fill is the brand solid; the dot/glyph go white. The HALO is added separately (MARKER_HALO)
  // so it can also ride a marker whose status resolved to `complete`.
  current: {
    box: "bg-brand-solid ring-0",
    glyph: "text-fg-white",
    label: "text-brand-secondary",
    // brand-600 in light; our token deliberately relaxes to neutral-400 in dark (see 02-measure
    // delta 5 — the token as designed, not a component-local exception).
    description: "text-brand-tertiary"
  },
  complete: {
    box: "bg-brand-solid ring-0",
    glyph: "text-fg-white",
    label: "text-secondary",
    description: "text-tertiary"
  },
  // Not in the reference — the house error tone from `lib/color.ts`'s SOLID axis, so a failed step
  // reads the same as every other error surface in the library.
  error: {
    box: "bg-error-solid ring-0",
    glyph: "text-fg-white",
    label: "text-error-primary",
    description: "text-error-primary"
  },
  // Muted all the way down: a skipped step is present but inert, so it must not compete with the
  // incomplete steps the user still has to do.
  skipped: {
    box: "bg-secondary ring-[1.5px] ring-inset ring-secondary",
    glyph: "text-fg-disabled",
    label: "text-quaternary",
    description: "text-quaternary"
  }
};
var MARKER_HALO = "shadow-[0_0_0_2px_var(--color-bg-primary),0_0_0_4px_var(--color-fg-brand-secondary)]";
var FEATURED_BASE = "relative flex shrink-0 items-center justify-center rounded-lg transition-colors";
var FEATURED_BOX = {
  incomplete: cn(BOXED_BOX, BOX_RING.neutral),
  current: cn(SOLID.brand, SOLID_BOX, SOLID_GLOSS),
  complete: cn(SOLID.brand, SOLID_BOX, SOLID_GLOSS),
  error: cn(SOLID.error, SOLID_BOX, SOLID_GLOSS),
  // No `shadow-*` at all — the rail is read-only, and a skipped step is the one status that should not
  // read as a control even in the variant whose whole point is looking like one.
  skipped: "bg-secondary ring-1 ring-inset ring-secondary"
};
var FEATURED_HALO = "shadow-[0_1px_2px_0_oklch(0_0_0/0.05),inset_0_0_0_1px_oklch(0_0_0/0.18),inset_0_-2px_0_0_oklch(0_0_0/0.05),0_0_0_2px_var(--color-bg-primary),0_0_0_4px_var(--color-fg-brand-secondary)]";
var BAR = {
  horizontal: "pointer-events-none absolute inset-x-0 top-0 h-1",
  vertical: "pointer-events-none absolute inset-y-0 left-0 w-1"
};
var ITEM_BAR = {
  horizontal: "relative flex min-w-0 flex-1 basis-0 flex-col",
  vertical: "relative flex flex-row"
};
var BAR_ALONE = {
  horizontal: { sm: "min-h-1", md: "min-h-1", lg: "min-h-1" },
  vertical: { sm: "min-h-5", md: "min-h-6", lg: "min-h-8" }
};
var BAR_STATUS = {
  incomplete: "bg-quaternary",
  current: "bg-brand-solid",
  complete: "bg-brand-solid",
  error: "bg-error-solid",
  skipped: "bg-tertiary"
};
var BAR_BODY = {
  horizontal: "flex-col items-start pt-3 text-left",
  vertical: "flex-col items-start pl-3 text-left"
};
var CONNECTOR_BASE = "pointer-events-none absolute z-0 rounded-sm";
var CONNECTOR = {
  // marker 20 / 24 / 32 → radius 10 / 12 / 16.
  horizontal: {
    sm: "top-[9px] left-[50%] right-[-50%]",
    md: "top-[11px] left-[50%] right-[-50%]",
    lg: "top-[15px] left-[50%] right-[-50%]"
  },
  // Runs down the marker column, from this marker's centre to the next row's marker centre.
  vertical: {
    sm: "left-[9px] top-[10px] bottom-[-10px]",
    md: "left-[11px] top-[12px] bottom-[-12px]",
    lg: "left-[15px] top-[16px] bottom-[-16px]"
  }
};
var CONNECTOR_FEATURED = {
  horizontal: {
    sm: "top-[15px] left-[50%] right-[-50%]",
    md: "top-[19px] left-[50%] right-[-50%]",
    lg: "top-[23px] left-[50%] right-[-50%]"
  },
  vertical: {
    sm: "left-[15px] top-[16px] bottom-[-16px]",
    md: "left-[19px] top-[20px] bottom-[-20px]",
    lg: "left-[23px] top-[24px] bottom-[-24px]"
  }
};
var CONNECTOR_WEIGHT = {
  line: { horizontal: "h-0.5", vertical: "w-0.5" },
  dot: { horizontal: "h-[3px]", vertical: "w-[3px]" },
  dashed: { horizontal: "h-0.5", vertical: "w-0.5" }
};
var CONNECTOR_MINIMAL = {
  sm: "relative w-16",
  md: "relative w-20",
  lg: "relative w-24"
};
var CONNECTOR_TONE = {
  done: "[--rule:var(--color-fg-brand-secondary)]",
  todo: RULE_TONE.default
};
var STEP_DISABLED = "[&_[data-step-glyph]]:opacity-50 [&_[data-step-text]]:opacity-50";
var stepLabelId = (baseId, value) => `${baseId}-label-${value}`;
var STATUS_WORD = {
  incomplete: "",
  current: "current step",
  complete: "completed",
  error: "error",
  skipped: "skipped"
};
function statusGlyph(status, className) {
  if (status === "complete") return /* @__PURE__ */ jsx(CheckIcon, { "aria-hidden": true, className });
  if (status === "error") return /* @__PURE__ */ jsx(XIcon, { "aria-hidden": true, className });
  if (status === "skipped") return /* @__PURE__ */ jsx(MinusIcon, { "aria-hidden": true, className });
  return null;
}
function Step(props) {
  const { item, index, total, status, isCurrent, error, baseId, marker, labels, size, orientation } = props;
  const geo = STEP_SIZE[size];
  const tone = MARKER_STATUS[status];
  const featured = marker === "featured";
  const bar = marker === "bar";
  const horizontal = orientation === "horizontal";
  const centered = horizontal && !bar;
  const overflow = overflowClasses(horizontal ? "truncate" : "wrap", { shrinkRoot: false });
  const number = index + 1;
  const statusWord = STATUS_WORD[status];
  const name = [item.label, `step ${number} of ${total}`, statusWord, status === "error" ? error : null].filter(Boolean).join(", ");
  const glyphTone = tone.glyph;
  const glyphSize = featured ? geo.featuredGlyph : geo.glyph;
  const glyph = statusGlyph(status, cn(glyphSize, glyphTone));
  const inner = (() => {
    if (glyph) return glyph;
    if (marker === "dot") return /* @__PURE__ */ jsx("span", { className: cn(geo.dot, "rounded-full bg-current", glyphTone) });
    if ((marker === "icon" || featured) && item.icon != null)
      return /* @__PURE__ */ jsx("span", { className: cn("flex items-center justify-center", glyphSize, glyphTone, "[&>svg]:size-full"), children: item.icon });
    return /* @__PURE__ */ jsx("span", { className: cn("font-semibold tabular-nums", geo.number, glyphTone), children: number });
  })();
  const markerNode = bar ? null : /* @__PURE__ */ jsx(
    "span",
    {
      "aria-hidden": true,
      "data-step-glyph": true,
      className: cn(
        featured ? FEATURED_BASE : MARKER_BASE,
        featured ? geo.featured : geo.marker,
        // The FILL and the HALO are the same decision for both shapes; only the box LAYERS differ,
        // because `featured` wears the button box (`FEATURED_BOX` maps each status onto the Button
        // variant it corresponds to) while a round marker wears a bare fill.
        featured ? FEATURED_BOX[status] : tone.box,
        isCurrent && (featured ? FEATURED_HALO : MARKER_HALO)
      ),
      children: inner
    }
  );
  const text = !labels ? null : /* @__PURE__ */ jsxs("span", { "data-step-text": true, className: cn("flex min-w-0 flex-col", centered ? "w-full items-center" : "items-start", bar && "w-full"), children: [
    /* @__PURE__ */ jsx("span", { id: stepLabelId(baseId, item.value), className: cn("max-w-full font-semibold", geo.text, tone.label, overflow.label), children: item.label }),
    item.description == null ? null : /* @__PURE__ */ jsx("span", { className: cn("max-w-full", geo.text, tone.description, overflow.label, horizontal && "hidden md:block"), children: item.description })
  ] });
  const body = /* @__PURE__ */ jsxs(
    "span",
    {
      className: cn(
        "relative z-1 flex",
        // With no text there is nothing to fill, and a `w-full` inside a shrink-to-fit cell is a
        // width resolving against its own content.
        labels && "w-full",
        bar ? BAR_BODY[orientation] : centered ? "flex-col items-center text-center" : "flex-row items-start text-left",
        !bar && geo.gap,
        overflow.root
      ),
      children: [
        markerNode,
        text
      ]
    }
  );
  const shell = cn("-my-1 flex rounded-md py-1", centered || bar ? "px-0" : "-mx-1 px-1", labels && "w-full", item.disabled && STEP_DISABLED, item.className);
  return /* @__PURE__ */ jsxs("span", { "aria-current": isCurrent ? "step" : void 0, className: shell, children: [
    /* @__PURE__ */ jsx("span", { className: "sr-only", children: name }),
    body
  ] });
}
function ProgressSteps(props) {
  const { steps, marker = "number", labels = true, connector = "line", orientation = "horizontal", size = "md", className } = props;
  const ariaLabel = props["aria-label"] ?? "Progress";
  const { items, current, statusOf, errors, id: baseId } = steps;
  const total = items.length;
  const featured = marker === "featured";
  const horizontal = orientation === "horizontal";
  const bar = marker === "bar";
  const drawConnector = !bar && connector !== "none";
  const connectorTable = featured ? CONNECTOR_FEATURED : CONNECTOR;
  const minimal = !labels && !bar;
  const minimalRow = minimal && horizontal;
  const axis = orientation === "vertical" ? "x" : "y";
  const connectorPaint = drawConnector ? cn(RULE_PAINT[axis], RULE_TEXTURE[connector][axis]) : "";
  return /* @__PURE__ */ jsxs("div", { className: cn("flex flex-col", className), children: [
    /* @__PURE__ */ jsx(
      "ol",
      {
        "aria-label": ariaLabel,
        "data-orientation": orientation,
        "data-size": size,
        className: cn(
          minimal ? LIST_MINIMAL[orientation] : LIST[orientation],
          // The bars tile the rail, so their gap is the rail's; every other layout leaves that space
          // to the connector, and a flex gap on top of a line reads as a break in it.
          bar && LIST_BAR,
          minimalRow && !drawConnector && LIST_MINIMAL_GAP
        ),
        children: items.map((item, i) => {
          const status = statusOf(item.value);
          const isCurrent = item.value === current;
          const last = i === total - 1;
          const done = status === "complete";
          return /* @__PURE__ */ jsxs(
            "li",
            {
              "data-status": status,
              className: cn(
                bar ? ITEM_BAR[orientation] : minimal ? ITEM_MINIMAL[orientation] : ITEM[orientation],
                bar && !labels && BAR_ALONE[orientation][size],
                // A featured box is 16px taller than a round marker, so a vertical row needs that
                // much more runway before the next one starts.
                featured && orientation === "vertical" && "pb-8"
              ),
              children: [
                bar ? /* @__PURE__ */ jsx("span", { "aria-hidden": true, "data-step-connector": true, className: cn(BAR[orientation], BAR_STATUS[status]) }) : null,
                /* @__PURE__ */ jsx(
                  Step,
                  {
                    item,
                    index: i,
                    total,
                    status,
                    isCurrent,
                    error: errors.get(item.value),
                    baseId,
                    marker,
                    labels,
                    size,
                    orientation
                  }
                ),
                last || !drawConnector ? null : /* @__PURE__ */ jsx(
                  "span",
                  {
                    "aria-hidden": true,
                    "data-step-connector": true,
                    className: cn(
                      minimalRow ? CONNECTOR_MINIMAL[size] : cn(CONNECTOR_BASE, connectorTable[orientation][size]),
                      // Thickness is the TEXTURE's, not the size's: `dot` needs a px more than its own
                      // diameter to survive device-pixel snapping (`src/lib/rule.ts`).
                      CONNECTOR_WEIGHT[connector][orientation],
                      connectorPaint,
                      done ? CONNECTOR_TONE.done : CONNECTOR_TONE.todo
                    )
                  }
                )
              ]
            },
            item.value
          );
        })
      }
    ),
    /* @__PURE__ */ jsx("span", { role: "status", "aria-live": "polite", className: "sr-only", children: errors.get(current) ?? "" })
  ] });
}
ProgressSteps.displayName = "ProgressSteps";
function LazyContent({ render }) {
  const cached = React3.useRef(null);
  if (cached.current === null) cached.current = { node: render() };
  return /* @__PURE__ */ jsx(Fragment, { children: cached.current.node });
}
function resolveContent(item) {
  if (typeof item.content === "function") return /* @__PURE__ */ jsx(LazyContent, { render: item.content });
  return item.content;
}
function StepPanel(props) {
  const { steps, mount = "visited", className } = props;
  const { items, current, visited, id: baseId } = steps;
  const shouldMount = (value) => {
    if (mount === "all") return true;
    if (mount === "current") return value === current;
    return visited.has(value);
  };
  return (
    // `min-w-0` because a panel beside a VERTICAL rail is a flex item, and its automatic minimum
    // size would otherwise floor it at its content's min-content width and squeeze the rail.
    /* @__PURE__ */ jsx("div", { className: cn("min-w-0", className), children: items.map((item) => {
      if (!shouldMount(item.value)) return null;
      const active = item.value === current;
      return /* @__PURE__ */ jsx(
        "div",
        {
          role: "region",
          "aria-labelledby": stepLabelId(baseId, item.value),
          hidden: !active,
          "data-step": item.value,
          children: resolveContent(item)
        },
        item.value
      );
    }) })
  );
}
StepPanel.displayName = "StepPanel";

// src/components/progress-steps/steps.ts
function resolveStepStatus(args) {
  const { value, current, completed, errors, override } = args;
  if (errors.has(value)) return "error";
  if (override) return override;
  if (completed.has(value)) return "complete";
  if (value === current) return "current";
  return "incomplete";
}
function buildStepMap(items) {
  const map = /* @__PURE__ */ new Map();
  for (const item of items) map.set(item.value, item);
  return map;
}
function firstEnabledStep(items) {
  return (items.find((it) => !it.disabled) ?? items[0])?.value;
}
var EMPTY_SET = /* @__PURE__ */ new Set();
var EMPTY_MAP = /* @__PURE__ */ new Map();
var emptySet = () => EMPTY_SET;
var emptyMap = () => EMPTY_MAP;
var toSet = (v) => v === void 0 ? void 0 : v instanceof Set ? v : new Set(v);
function useSteps(options) {
  const { items, onValueChange, onCompletedChange } = options;
  const id = React3.useId();
  const stepMap = React3.useMemo(() => buildStepMap(items), [items]);
  const [valueState, setValueState] = React3.useState(() => options.defaultValue ?? firstEnabledStep(items) ?? "");
  const requested = options.value ?? valueState;
  const current = stepMap.has(requested) ? requested : firstEnabledStep(items) ?? requested;
  const controlledCompleted = toSet(options.completed);
  const [completedState, setCompletedState] = React3.useState(() => toSet(options.defaultCompleted) ?? emptySet());
  const completed = controlledCompleted ?? completedState;
  const [errors, setErrors] = React3.useState(() => emptyMap());
  const [validating, setValidating] = React3.useState(false);
  const latestValue = React3.useRef(current);
  latestValue.current = current;
  const latestCompleted = React3.useRef(completed);
  latestCompleted.current = completed;
  const latestErrors = React3.useRef(errors);
  latestErrors.current = errors;
  const stepMapRef = React3.useRef(stepMap);
  stepMapRef.current = stepMap;
  const busy = React3.useRef(false);
  const mounted = React3.useRef(true);
  React3.useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const commitValue = React3.useCallback(
    (next2) => {
      latestValue.current = next2;
      if (options.value === void 0) setValueState(next2);
      onValueChange?.(next2);
    },
    [onValueChange, options.value]
  );
  const commitCompleted = React3.useCallback(
    (next2) => {
      let pruned = next2;
      for (const v of next2) {
        if (!stepMapRef.current.has(v)) {
          pruned = new Set([...next2].filter((candidate) => stepMapRef.current.has(candidate)));
          break;
        }
      }
      latestCompleted.current = pruned;
      if (controlledCompleted === void 0) setCompletedState(pruned);
      onCompletedChange?.(pruned);
    },
    [controlledCompleted, onCompletedChange]
  );
  const commitErrors = React3.useCallback((next2) => {
    let pruned = next2;
    for (const v of next2.keys()) {
      if (!stepMapRef.current.has(v)) {
        pruned = new Map([...next2].filter(([candidate]) => stepMapRef.current.has(candidate)));
        break;
      }
    }
    latestErrors.current = pruned;
    setErrors(pruned);
  }, []);
  React3.useEffect(() => {
    const done = latestCompleted.current;
    if ([...done].some((v) => !stepMap.has(v))) commitCompleted(done);
    const errs = latestErrors.current;
    if ([...errs.keys()].some((v) => !stepMap.has(v))) commitErrors(errs);
  }, [stepMap, commitCompleted, commitErrors]);
  const [visitedState, setVisitedState] = React3.useState(() => new Set(current ? [current] : []));
  const visited = React3.useMemo(
    () => visitedState.has(current) ? visitedState : /* @__PURE__ */ new Set([...visitedState, current]),
    [visitedState, current]
  );
  React3.useEffect(() => {
    if (visitedState !== visited) setVisitedState(visited);
  }, [visited, visitedState]);
  const attempt = React3.useCallback(
    async (value) => {
      const fn = stepMapRef.current.get(value)?.validate;
      const pass = () => {
        const base2 = latestCompleted.current;
        if (!base2.has(value)) commitCompleted(new Set(base2).add(value));
        const errs = latestErrors.current;
        if (errs.has(value)) {
          const next2 = new Map(errs);
          next2.delete(value);
          commitErrors(next2);
        }
      };
      if (!fn) {
        pass();
        return true;
      }
      let message;
      setValidating(true);
      try {
        message = await fn();
      } finally {
        if (mounted.current) setValidating(false);
      }
      if (!mounted.current) return false;
      if (message == null || message === "") {
        pass();
        return true;
      }
      const base = latestCompleted.current;
      if (base.has(value)) {
        const next2 = new Set(base);
        next2.delete(value);
        commitCompleted(next2);
      }
      commitErrors(new Map(latestErrors.current).set(value, message));
      return false;
    },
    [commitCompleted, commitErrors]
  );
  const enabledAfter = React3.useCallback(
    (value) => {
      const idx = items.findIndex((it) => it.value === value);
      if (idx === -1) return void 0;
      return items.slice(idx + 1).find((it) => !it.disabled)?.value;
    },
    [items]
  );
  const enabledBefore = React3.useCallback(
    (value) => {
      const idx = items.findIndex((it) => it.value === value);
      if (idx === -1) return void 0;
      for (let i = idx - 1; i >= 0; i--) {
        const candidate = items[i];
        if (candidate && !candidate.disabled) return candidate.value;
      }
      return void 0;
    },
    [items]
  );
  const next = React3.useCallback(async () => {
    if (busy.current) return false;
    const from = latestValue.current;
    const target = enabledAfter(from);
    if (target === void 0) return false;
    busy.current = true;
    try {
      const ok = await attempt(from);
      if (!ok) return false;
      if (latestValue.current !== from) return false;
      commitValue(target);
      return true;
    } finally {
      busy.current = false;
    }
  }, [attempt, commitValue, enabledAfter]);
  const back = React3.useCallback(() => {
    const prev = enabledBefore(latestValue.current);
    if (prev === void 0) return;
    commitValue(prev);
  }, [commitValue, enabledBefore]);
  const goTo = React3.useCallback(
    async (value) => {
      if (busy.current) return false;
      const from = latestValue.current;
      if (value === from) return true;
      if (stepMap.get(value)?.disabled) return false;
      const fromIdx = items.findIndex((it) => it.value === from);
      const toIdx = items.findIndex((it) => it.value === value);
      if (toIdx > fromIdx && fromIdx !== -1) {
        busy.current = true;
        try {
          for (let i = fromIdx; i < toIdx; i++) {
            const step = items[i];
            if (!step || step.disabled) continue;
            const ok = await attempt(step.value);
            if (!ok) {
              if (latestValue.current === from) commitValue(step.value);
              return false;
            }
            if (latestValue.current !== from) return false;
          }
          commitValue(value);
          return true;
        } finally {
          busy.current = false;
        }
      }
      commitValue(value);
      return true;
    },
    [attempt, commitValue, items, stepMap]
  );
  const reset = React3.useCallback(() => {
    commitValue(options.defaultValue ?? firstEnabledStep(items) ?? "");
    commitCompleted(emptySet());
    commitErrors(emptyMap());
  }, [commitCompleted, commitErrors, commitValue, items, options.defaultValue]);
  const statusOf = React3.useCallback(
    (value) => resolveStepStatus({ value, current, completed, errors, override: stepMap.get(value)?.status }),
    [completed, current, errors, stepMap]
  );
  const currentIndex = items.findIndex((it) => it.value === current);
  return {
    items,
    id,
    current,
    currentIndex,
    currentItem: stepMap.get(current),
    completed,
    errors,
    isFirst: enabledBefore(current) === void 0,
    isLast: enabledAfter(current) === void 0,
    validating,
    visited,
    statusOf,
    next,
    back,
    goTo,
    reset
  };
}

export { ProgressSteps, StepPanel, buildStepMap, firstEnabledStep, resolveStepStatus, useSteps };
//# sourceMappingURL=chunk-IQNVSQRK.js.map
//# sourceMappingURL=chunk-IQNVSQRK.js.map