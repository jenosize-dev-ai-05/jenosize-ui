import { nearestScrollport, scrollportScrolls, nearestScrollableOn } from './chunk-SF3HCW4G.js';
import * as React from 'react';

function snapToStep(value, step) {
  if (!Number.isFinite(step) || step <= 0) return value;
  return Math.round(value / step) * step;
}
function pointOf(ev) {
  if ("touches" in ev) {
    const touch = ev.touches[0] ?? ev.changedTouches[0];
    return touch ? { x: touch.clientX, y: touch.clientY } : null;
  }
  return { x: ev.clientX, y: ev.clientY };
}
function useDrag(cfg) {
  const [draft, setDraft] = React.useState(null);
  const run = React.useRef({ draft: null, origin: { x: 0, y: 0 }, active: false, touchId: null, longPress: null, detach: null });
  const cfgRef = React.useRef(cfg);
  cfgRef.current = cfg;
  const teardown = React.useCallback(() => {
    const r = run.current;
    if (r.longPress !== null) {
      clearTimeout(r.longPress);
      r.longPress = null;
    }
    r.detach?.();
    r.detach = null;
    r.draft = null;
    r.active = false;
    r.touchId = null;
    setDraft(null);
  }, []);
  const cancel = React.useCallback(() => {
    const wasActive = run.current.active;
    teardown();
    if (wasActive) cfgRef.current.onCancel?.();
  }, [teardown]);
  const commit = React.useCallback(() => {
    const r = run.current;
    if (!r.active || r.draft === null) {
      teardown();
      return;
    }
    const final = r.draft;
    teardown();
    cfgRef.current.onEnd(final);
  }, [teardown]);
  const advance = React.useCallback((pt, ev) => {
    const r = run.current;
    if (!r.active) {
      const threshold = cfgRef.current.threshold ?? 4;
      if (Math.hypot(pt.x - r.origin.x, pt.y - r.origin.y) < threshold) return false;
      const started = cfgRef.current.onStart(r.origin, ev);
      if (started === null) return false;
      r.active = true;
      const next2 = cfgRef.current.onMove(started, pt);
      r.draft = next2;
      setDraft(next2);
      return true;
    }
    const next = cfgRef.current.onMove(r.draft, pt);
    r.draft = next;
    setDraft(next);
    return true;
  }, []);
  const onMouseDown = React.useCallback(
    (e) => {
      if (e.button !== 0) return;
      const r = run.current;
      if (r.detach !== null) return;
      r.origin = { x: e.clientX, y: e.clientY };
      r.active = false;
      r.draft = null;
      const onMouseMove = (ev) => {
        const pt = pointOf(ev);
        if (pt) advance(pt, ev);
      };
      const onMouseUp = () => commit();
      const onKeyDown = (ev) => {
        if (ev.key !== "Escape") return;
        ev.preventDefault();
        cancel();
      };
      document.addEventListener("mousemove", onMouseMove);
      document.addEventListener("mouseup", onMouseUp);
      document.addEventListener("keydown", onKeyDown);
      r.detach = () => {
        document.removeEventListener("mousemove", onMouseMove);
        document.removeEventListener("mouseup", onMouseUp);
        document.removeEventListener("keydown", onKeyDown);
      };
    },
    [advance, commit, cancel]
  );
  const onTouchStart = React.useCallback(
    (e) => {
      const r = run.current;
      if (r.detach !== null) return;
      if (e.touches.length > 1) return;
      const touch = e.touches[0];
      if (!touch) return;
      r.origin = { x: touch.clientX, y: touch.clientY };
      r.active = false;
      r.draft = null;
      r.touchId = touch.identifier;
      const target = e.currentTarget;
      const ownTouch = (ev) => {
        const list = ev.touches.length > 0 ? ev.touches : ev.changedTouches;
        for (let i = 0; i < list.length; i += 1) {
          const t = list.item(i);
          if (t && t.identifier === r.touchId) return t;
        }
        return null;
      };
      const onTouchMove = (ev) => {
        const t = ownTouch(ev);
        if (!t) return;
        const pt = { x: t.clientX, y: t.clientY };
        if (!r.active) {
          if (Math.hypot(pt.x - r.origin.x, pt.y - r.origin.y) >= (cfgRef.current.threshold ?? 4)) teardown();
          return;
        }
        if (ev.cancelable) ev.preventDefault();
        advance(pt, ev);
      };
      const onTouchEnd = (ev) => {
        if (r.touchId !== null && ownTouch(ev) === null) return;
        commit();
      };
      const onTouchCancel = () => cancel();
      const onKeyDown = (ev) => {
        if (ev.key === "Escape") cancel();
      };
      target.addEventListener("touchmove", onTouchMove, { passive: false });
      target.addEventListener("touchend", onTouchEnd);
      target.addEventListener("touchcancel", onTouchCancel);
      document.addEventListener("keydown", onKeyDown);
      r.longPress = setTimeout(() => {
        r.longPress = null;
        if (r.active) return;
        const started = cfgRef.current.onStart(r.origin, e.nativeEvent);
        if (started === null) {
          teardown();
          return;
        }
        r.active = true;
        r.draft = started;
        setDraft(started);
      }, cfgRef.current.longPressMs ?? 250);
      r.detach = () => {
        target.removeEventListener("touchmove", onTouchMove);
        target.removeEventListener("touchend", onTouchEnd);
        target.removeEventListener("touchcancel", onTouchCancel);
        document.removeEventListener("keydown", onKeyDown);
      };
    },
    [advance, commit, cancel, teardown]
  );
  React.useEffect(
    () => () => {
      const r = run.current;
      if (r.longPress !== null) clearTimeout(r.longPress);
      r.detach?.();
    },
    []
  );
  const handlers = React.useMemo(() => ({ onMouseDown, onTouchStart }), [onMouseDown, onTouchStart]);
  return { handlers, draft };
}
function useAutoScroll(ref, opts) {
  const optsRef = React.useRef(opts);
  optsRef.current = opts;
  const state = React.useRef({
    frame: null,
    pointer: null,
    onPointer: null
  });
  const disarm = React.useCallback(() => {
    const s = state.current;
    if (s.frame !== null) {
      cancelAnimationFrame(s.frame);
      s.frame = null;
    }
    if (s.onPointer) {
      document.removeEventListener("mousemove", s.onPointer);
      document.removeEventListener("touchmove", s.onPointer);
      s.onPointer = null;
    }
    s.pointer = null;
  }, []);
  const arm = React.useCallback(() => {
    const s = state.current;
    if (s.frame !== null) return;
    const axis = optsRef.current?.axis ?? "y";
    let boxY = null;
    if (axis === "y" || axis === "both") {
      const port = nearestScrollport(ref.current);
      if (port !== null && scrollportScrolls(port)) boxY = port.el;
    }
    const boxX = axis === "x" || axis === "both" ? nearestScrollableOn(ref.current, "x") : null;
    if (boxY === null && boxX === null) return;
    const onPointer = (ev) => {
      const pt = pointOf(ev);
      if (pt) s.pointer = pt;
    };
    document.addEventListener("mousemove", onPointer);
    document.addEventListener("touchmove", onPointer, { passive: true });
    s.onPointer = onPointer;
    const tick = () => {
      s.frame = requestAnimationFrame(tick);
      const pt = s.pointer;
      if (!pt) return;
      const edge = optsRef.current?.edge ?? 48;
      const maxPx = optsRef.current?.maxPx ?? 14;
      if (boxY !== null) {
        const rect = boxY.getBoundingClientRect();
        const overTop = rect.top + edge - pt.y;
        const overBottom = pt.y - (rect.bottom - edge);
        if (overTop > 0) boxY.scrollTop -= maxPx * Math.min(1, overTop / edge);
        else if (overBottom > 0) boxY.scrollTop += maxPx * Math.min(1, overBottom / edge);
      }
      if (boxX !== null) {
        const rect = boxX.getBoundingClientRect();
        const overLeft = rect.left + edge - pt.x;
        const overRight = pt.x - (rect.right - edge);
        if (overLeft > 0) boxX.scrollLeft -= maxPx * Math.min(1, overLeft / edge);
        else if (overRight > 0) boxX.scrollLeft += maxPx * Math.min(1, overRight / edge);
      }
    };
    s.frame = requestAnimationFrame(tick);
  }, [ref]);
  React.useEffect(() => disarm, [disarm]);
  return React.useMemo(() => ({ arm, disarm }), [arm, disarm]);
}

export { snapToStep, useAutoScroll, useDrag };
//# sourceMappingURL=chunk-BH32X25C.js.map
//# sourceMappingURL=chunk-BH32X25C.js.map