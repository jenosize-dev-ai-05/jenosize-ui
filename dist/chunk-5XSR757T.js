import { DRAG_GHOST, DROP_LINE, DROP_LINE_Y, dragGhostProps, ghostPosition } from './chunk-5ZPUAGOP.js';
import { Skeleton } from './chunk-MTOTPAYZ.js';
import { useAutoScroll, useDrag } from './chunk-BH32X25C.js';
import { useDebounced } from './chunk-F6NLE6XJ.js';
import { useIsomorphicLayoutEffect } from './chunk-EDSK6FEH.js';
import { Slot } from './chunk-52IFGFTL.js';
import { LoaderCircleIcon, CircleAlertIcon, ChevronRightIcon, GripVerticalIcon, CheckIcon, MinusIcon } from './chunk-YGFTNICV.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { useLabels } from './chunk-ZJIY642R.js';
import { devWarn, warnNonNegativeInt, warnNeedsName } from './chunk-SF3HCW4G.js';
import * as React from 'react';
import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import { jsx, jsxs, Fragment } from 'react/jsx-runtime';

// src/components/tree/nodes.ts
function isBranch(node) {
  return node.hasChildren ?? node.children != null;
}
function isUnloadedBranch(node) {
  return isBranch(node) && node.children == null;
}
function walkTree(nodes, visit) {
  const step2 = (list, depth, parentId) => {
    for (const node of list) {
      if (visit(node, depth, parentId) === false) continue;
      if (node.children) step2(node.children, depth + 1, node.id);
    }
  };
  step2(nodes, 0, null);
}
function buildNodeMap(nodes) {
  const map = /* @__PURE__ */ new Map();
  walkTree(nodes, (node) => {
    map.set(node.id, node);
  });
  return map;
}
function buildParentMap(nodes) {
  const map = /* @__PURE__ */ new Map();
  walkTree(nodes, (node, _depth, parentId) => {
    map.set(node.id, parentId);
  });
  return map;
}
function ancestorIds(nodes, id) {
  const trail = [];
  let found = null;
  const step2 = (list) => {
    for (const node of list) {
      if (node.id === id) return true;
      if (node.children) {
        trail.push(node.id);
        if (step2(node.children)) return true;
        trail.pop();
      }
    }
    return false;
  };
  if (step2(nodes)) found = [...trail];
  return found ?? [];
}
function isDescendant(nodes, id, candidate) {
  const subtree = findNode(nodes, id);
  if (!subtree) return false;
  let hit = false;
  walkTree([subtree], (node) => {
    if (node.id === candidate) hit = true;
  });
  return hit;
}
function findNode(nodes, id) {
  let found;
  walkTree(nodes, (node) => {
    if (node.id === id) found = node;
  });
  return found;
}
function detach(nodes, id) {
  const step2 = (list) => list.filter((node) => node.id !== id).map((node) => node.children ? { ...node, children: step2(node.children) } : node);
  return step2(nodes);
}
function attach(nodes, move, node) {
  const step2 = (list) => {
    const at = list.findIndex((n) => n.id === move.target);
    if (at !== -1 && move.position !== "child") {
      const next = [...list];
      next.splice(move.position === "before" ? at : at + 1, 0, node);
      return next;
    }
    return list.map((n) => {
      if (n.id === move.target && move.position === "child") {
        return { ...n, children: [...n.children ?? [], node] };
      }
      return n.children ? { ...n, children: step2(n.children) } : n;
    });
  };
  return step2(nodes);
}
function applyTreeMove(nodes, move) {
  const moving = findNode(nodes, move.id);
  if (!moving) {
    devWarn(`applyTreeMove: no node with id \`${move.id}\` \u2014 the move was ignored.`);
    return nodes;
  }
  if (!findNode(nodes, move.target)) {
    devWarn(`applyTreeMove: no target with id \`${move.target}\` \u2014 the move was ignored.`);
    return nodes;
  }
  if (isDescendant(nodes, move.id, move.target)) {
    devWarn(`applyTreeMove: \`${move.target}\` is inside \`${move.id}\`'s own subtree \u2014 the move was ignored.`);
    return nodes;
  }
  return attach(detach(nodes, move.id), move, moving);
}
function attachChildren(nodes, id, children) {
  let hit = false;
  const step2 = (list) => list.map((node) => {
    if (node.id === id) {
      hit = true;
      return { ...node, children };
    }
    return node.children ? { ...node, children: step2(node.children) } : node;
  });
  const next = step2(nodes);
  if (!hit) {
    devWarn(`attachChildren: no node with id \`${id}\` \u2014 nothing was attached.`);
    return nodes;
  }
  return next;
}

// src/components/tree/dnd.ts
function rowHitbox(pt, rect, ctx) {
  if (rect.height <= 0) return null;
  if (pt.y < rect.top || pt.y > rect.bottom) return null;
  const ratio = (pt.y - rect.top) / rect.height;
  if (!ctx.canHaveChildren) return ratio < 0.5 ? "before" : "after";
  if (ratio < 0.25) return "before";
  if (ratio >= 0.75) return "after";
  return "child";
}
function outdentSteps(pt, rect, ctx) {
  const left = rect.left - pt.x;
  if (left <= 0) return 0;
  return Math.min(ctx.depth, Math.floor(left / ctx.indent));
}
function structurallyAllowed(move, ctx) {
  if (ctx.isFiltering) return false;
  if (ctx.isDescendant(move.id, move.target)) return false;
  if (move.position === "child" && ctx.isUnloaded(move.target)) return false;
  if (ctx.isDisabled(move.id) || ctx.isDisabled(move.target)) return false;
  return !isNoOp(move, ctx);
}
function isNoOp(move, ctx) {
  const parent = ctx.parentOf(move.id);
  const targetParent = ctx.parentOf(move.target);
  if (move.position === "child") {
    return parent === move.target && ctx.indexOf(move.id) === ctx.siblingCountOf(move.id) - 1;
  }
  if (parent !== targetParent) return false;
  const from = ctx.indexOf(move.id);
  const to = ctx.indexOf(move.target);
  const slot = move.position === "before" ? to - 1 : to + 1;
  return from === slot;
}
function toMove(dragged, target, position, steps, ancestorAt) {
  if (position === "after" && steps > 0) {
    const outdented = ancestorAt(target, steps);
    if (outdented !== null) return { id: dragged, target: outdented, position: "after" };
  }
  return { id: dragged, target, position };
}

// src/components/tree/use-tree.ts
var toSet = (v) => v === void 0 ? void 0 : v instanceof Set ? v : new Set(v);
var EMPTY_SET = /* @__PURE__ */ new Set();
var emptySet = () => EMPTY_SET;
function useTree(options) {
  const { nodes, onExpandedChange, onSelectedChange, onActivate, disabledNodes } = options;
  const nodeMap = React.useMemo(() => buildNodeMap(nodes), [nodes]);
  const parentMap = React.useMemo(() => buildParentMap(nodes), [nodes]);
  React.useEffect(() => {
    warnNonNegativeInt("Tree", "filterDelay", options.filterDelay);
  }, [options.filterDelay]);
  const [expandedState, setExpandedState] = React.useState(() => toSet(options.defaultExpanded) ?? emptySet());
  const expanded = toSet(options.expanded) ?? expandedState;
  const maybeFetch = React.useRef(() => false);
  const filteringRef = React.useRef(false);
  const latestExpanded = React.useRef(expanded);
  latestExpanded.current = expanded;
  const commitExpanded = React.useCallback(
    (next) => {
      let pruned = next;
      for (const id of next) {
        if (!nodeMap.has(id)) {
          pruned = new Set([...next].filter((candidate) => nodeMap.has(candidate)));
          break;
        }
      }
      latestExpanded.current = pruned;
      if (options.expanded === void 0) setExpandedState(pruned);
      onExpandedChange?.(pruned);
    },
    [nodeMap, onExpandedChange, options.expanded]
  );
  const expand = React.useCallback(
    (id) => {
      const base = latestExpanded.current;
      if (base.has(id)) return;
      maybeFetch.current(id);
      commitExpanded(new Set(base).add(id));
    },
    [commitExpanded]
  );
  const collapse = React.useCallback(
    (id) => {
      const base = latestExpanded.current;
      if (!base.has(id)) return;
      const next = new Set(base);
      next.delete(id);
      commitExpanded(next);
    },
    [commitExpanded]
  );
  const toggleExpanded = React.useCallback(
    (id) => {
      const next = new Set(latestExpanded.current);
      if (next.has(id)) next.delete(id);
      else {
        next.add(id);
        maybeFetch.current(id);
      }
      commitExpanded(next);
    },
    [commitExpanded]
  );
  const expandAll = React.useCallback(() => {
    if (filteringRef.current) return;
    const base = latestExpanded.current;
    const next = new Set(base);
    for (const node of nodeMap.values()) {
      if (!isBranch(node)) continue;
      if (node.children != null) {
        next.add(node.id);
        continue;
      }
      if (maybeFetch.current(node.id)) next.add(node.id);
    }
    if (next.size === base.size) return;
    commitExpanded(next);
  }, [commitExpanded, nodeMap]);
  const collapseAll = React.useCallback(() => {
    if (latestExpanded.current.size === 0) return;
    commitExpanded(emptySet());
  }, [commitExpanded]);
  const revealNode = React.useCallback(
    (id) => {
      if (!nodeMap.has(id)) return;
      const base = latestExpanded.current;
      const trail = ancestorIds(nodes, id);
      const missing = trail.filter((ancestor) => !base.has(ancestor));
      if (missing.length === 0) return;
      const next = new Set(base);
      for (const ancestor of missing) next.add(ancestor);
      commitExpanded(next);
    },
    [commitExpanded, nodeMap, nodes]
  );
  const rawQuery = options.filter ?? "";
  const filterDelay = options.filterDelay ?? 150;
  const debounced = useDebounced(rawQuery, filterDelay);
  const query = rawQuery === "" ? "" : debounced;
  const isFiltering = query.trim().length > 0;
  filteringRef.current = isFiltering;
  const match = options.match;
  const { kept, matches } = React.useMemo(() => {
    if (!isFiltering) return { kept: null, matches: emptySet() };
    const needle = query.trim().toLowerCase();
    const hit = (node) => {
      if (match) return match(node, query);
      return typeof node.label === "string" && node.label.toLowerCase().includes(needle);
    };
    const keptIds = /* @__PURE__ */ new Set();
    const matchIds = /* @__PURE__ */ new Set();
    const step2 = (list) => {
      let any = false;
      for (const node of list) {
        const self = hit(node);
        if (self) matchIds.add(node.id);
        const below = node.children ? step2(node.children) : false;
        const unloaded = isUnloadedBranch(node);
        if (self || below || unloaded) {
          keptIds.add(node.id);
          any = true;
        }
      }
      return any;
    };
    step2(nodes);
    return { kept: keptIds, matches: matchIds };
  }, [isFiltering, match, nodes, query]);
  const visible = React.useMemo(() => {
    const out = [];
    const step2 = (list, depth, parentId) => {
      const rendered = kept === null ? list : list.filter((node) => kept.has(node.id));
      const siblingCount = rendered.length;
      for (const [index, node] of rendered.entries()) {
        out.push({ node, depth, parentId, index, siblingCount });
        const children = node.children;
        const open = kept === null ? expanded.has(node.id) : true;
        if (isBranch(node) && children && children.length > 0 && open) {
          step2(children, depth + 1, node.id);
        }
      }
    };
    step2(nodes, 0, null);
    return out;
  }, [expanded, kept, nodes]);
  const expandSiblings = React.useCallback(
    (id) => {
      const row = visible.find((v) => v.node.id === id);
      if (!row) return;
      const next = new Set(latestExpanded.current);
      const before = next.size;
      for (const candidate of visible) {
        if (candidate.parentId !== row.parentId || candidate.depth !== row.depth) continue;
        const node = nodeMap.get(candidate.node.id);
        if (!node || !isBranch(node)) continue;
        if (node.children != null || maybeFetch.current(candidate.node.id)) next.add(candidate.node.id);
      }
      if (next.size === before) return;
      commitExpanded(next);
    },
    [commitExpanded, nodeMap, visible]
  );
  const nodeById = React.useCallback((id) => nodeMap.get(id), [nodeMap]);
  const parentOf = React.useCallback((id) => parentMap.get(id) ?? null, [parentMap]);
  const isDisabled = React.useCallback(
    (id) => {
      const node = nodeMap.get(id);
      if (!node) return false;
      return node.disabled === true || disabledNodes?.(node) === true;
    },
    [disabledNodes, nodeMap]
  );
  const isBranchById = React.useCallback(
    (id) => {
      const node = nodeMap.get(id);
      return node ? isBranch(node) : false;
    },
    [nodeMap]
  );
  const selection = options.selection ?? "none";
  const checkboxes = options.checkboxes ?? false;
  const cascade = selection === "multiple" && checkboxes;
  const [selectedState, setSelectedState] = React.useState(() => toSet(options.defaultSelected) ?? emptySet());
  const selected = toSet(options.selected) ?? selectedState;
  const latestSelected = React.useRef(selected);
  latestSelected.current = selected;
  const anchor = React.useRef(null);
  const commitSelected = React.useCallback(
    (next) => {
      latestSelected.current = next;
      if (options.selected === void 0) setSelectedState(next);
      onSelectedChange?.(next);
    },
    [onSelectedChange, options.selected]
  );
  const checkedState = React.useCallback(
    (id) => {
      if (selected.has(id)) return "checked";
      if (!cascade) return "unchecked";
      for (const ancestor of ancestorIds(nodes, id)) if (selected.has(ancestor)) return "checked";
      const node = nodeMap.get(id);
      if (!node || !isBranch(node)) return "unchecked";
      let hit = false;
      walkTree(node.children ?? [], (descendant) => {
        if (selected.has(descendant.id)) hit = true;
      });
      return hit ? "mixed" : "unchecked";
    },
    [cascade, nodeMap, nodes, selected]
  );
  const checkedLeaves = React.useMemo(() => {
    if (selection === "none") return emptySet();
    const out = /* @__PURE__ */ new Set();
    const step2 = (list, inherited) => {
      for (const node of list) {
        const claimed = inherited || selected.has(node.id);
        if (isBranch(node)) step2(node.children ?? [], cascade && claimed);
        else if (claimed) out.add(node.id);
      }
    };
    step2(nodes, false);
    return out;
  }, [cascade, nodes, selected, selection]);
  const explodeAncestor = React.useCallback(
    (base, ancestor, id) => {
      const next = new Set(base);
      next.delete(ancestor);
      const trail = ancestorIds(nodes, id);
      const path = [...trail.slice(trail.indexOf(ancestor) + 1), id];
      let current = ancestor;
      for (const stepId of path) {
        const siblings = nodeMap.get(current)?.children ?? [];
        for (const child of siblings) {
          if (child.id !== stepId) next.add(child.id);
        }
        current = stepId;
      }
      return next;
    },
    [nodeMap, nodes]
  );
  const rangeIds = React.useCallback(
    (from, to) => {
      const a = visible.findIndex((v) => v.node.id === from);
      const b = visible.findIndex((v) => v.node.id === to);
      if (a === -1 || b === -1) return [to];
      return visible.slice(Math.min(a, b), Math.max(a, b) + 1).map((v) => v.node.id);
    },
    [visible]
  );
  const toggleSelected = React.useCallback(
    (id, opts) => {
      if (selection === "none") return;
      if (isDisabled(id)) return;
      const base = latestSelected.current;
      if (selection === "single") {
        if (base.size === 1 && base.has(id)) return;
        anchor.current = id;
        commitSelected(/* @__PURE__ */ new Set([id]));
        return;
      }
      if (opts?.range && anchor.current !== null) {
        const next = new Set(base);
        for (const rangeId of rangeIds(anchor.current, id)) {
          if (!isDisabled(rangeId)) next.add(rangeId);
        }
        commitSelected(next);
        return;
      }
      const additive = cascade || opts?.additive === true;
      if (!additive) {
        anchor.current = id;
        commitSelected(/* @__PURE__ */ new Set([id]));
        return;
      }
      anchor.current = id;
      if (base.has(id)) {
        const next = new Set(base);
        next.delete(id);
        commitSelected(next);
        return;
      }
      if (cascade) {
        const inheritedFrom = ancestorIds(nodes, id).find((a) => base.has(a));
        if (inheritedFrom !== void 0) {
          commitSelected(explodeAncestor(base, inheritedFrom, id));
          return;
        }
        const next = new Set(base);
        const node = nodeMap.get(id);
        if (node) walkTree(node.children ?? [], (descendant) => void next.delete(descendant.id));
        next.add(id);
        commitSelected(next);
        return;
      }
      commitSelected(new Set(base).add(id));
    },
    [cascade, commitSelected, explodeAncestor, isDisabled, nodeMap, nodes, rangeIds, selection]
  );
  const clearSelected = React.useCallback(() => {
    if (latestSelected.current.size === 0) return;
    anchor.current = null;
    commitSelected(emptySet());
  }, [commitSelected]);
  const [loading, setLoading] = React.useState(() => emptySet());
  const [failed, setFailed] = React.useState(() => emptySet());
  const attemptState = React.useRef(/* @__PURE__ */ new Map());
  const attempt = React.useRef(/* @__PURE__ */ new Map());
  const mounted = React.useRef(true);
  React.useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const loadRef = React.useRef(options.loadChildren);
  const loadedRef = React.useRef(options.onChildrenLoaded);
  const nodeMapRef = React.useRef(nodeMap);
  loadRef.current = options.loadChildren;
  loadedRef.current = options.onChildrenLoaded;
  nodeMapRef.current = nodeMap;
  const fetchChildren = React.useCallback((node) => {
    const load = loadRef.current;
    if (!load) return;
    const id = node.id;
    attemptState.current.set(id, "flight");
    const mine = (attempt.current.get(id) ?? 0) + 1;
    attempt.current.set(id, mine);
    setLoading((prev) => new Set(prev).add(id));
    setFailed((prev) => {
      if (!prev.has(id)) return prev;
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    const settle = (fn) => {
      if (!mounted.current) return;
      if (attempt.current.get(id) !== mine) return;
      if (!nodeMapRef.current.has(id)) return;
      fn();
    };
    const release = (next) => {
      if (attempt.current.get(id) !== mine) return;
      if (next === null) attemptState.current.delete(id);
      else attemptState.current.set(id, next);
    };
    void load(node).then(
      (children) => {
        release(null);
        settle(() => {
          setLoading((prev) => {
            const next = new Set(prev);
            next.delete(id);
            return next;
          });
          loadedRef.current?.(id, children);
        });
      },
      () => {
        release("failed");
        settle(() => {
          setLoading((prev) => {
            const next = new Set(prev);
            next.delete(id);
            return next;
          });
          setFailed((prev) => new Set(prev).add(id));
        });
      }
    );
  }, []);
  const shouldFetch = React.useCallback(
    (id) => {
      if (!loadRef.current) return false;
      const node = nodeMap.get(id);
      if (!node || !isUnloadedBranch(node)) return false;
      return !attemptState.current.has(id);
    },
    [nodeMap]
  );
  const retryLoad = React.useCallback(
    (id) => {
      const node = nodeMapRef.current.get(id);
      if (!node || !isUnloadedBranch(node)) return;
      fetchChildren(node);
    },
    [fetchChildren]
  );
  maybeFetch.current = (id) => {
    if (shouldFetch(id)) {
      const node = nodeMap.get(id);
      if (node) fetchChildren(node);
    }
    return attemptState.current.has(id);
  };
  const reorderEnabled = options.reorder != null && options.reorder !== false && !isFiltering;
  const reorderOptions = options.reorder === false ? void 0 : options.reorder;
  const moveContext = React.useMemo(
    () => ({
      isDescendant: (id, candidate) => isDescendant(nodes, id, candidate),
      isDisabled: (id) => {
        const node = nodeMap.get(id);
        return node ? node.disabled === true || disabledNodes?.(node) === true : false;
      },
      isUnloaded: (id) => {
        const node = nodeMap.get(id);
        return node ? isUnloadedBranch(node) : false;
      },
      parentOf: (id) => parentMap.get(id) ?? null,
      indexOf: (id) => visible.find((v) => v.node.id === id)?.index ?? -1,
      siblingCountOf: (id) => visible.find((v) => v.node.id === id)?.siblingCount ?? 0,
      isFiltering
    }),
    [disabledNodes, isFiltering, nodeMap, nodes, parentMap, visible]
  );
  const canMove = React.useCallback(
    (move2) => {
      if (!reorderEnabled || !reorderOptions) return false;
      if (!structurallyAllowed(move2, moveContext)) return false;
      return reorderOptions.canMove?.(move2) ?? true;
    },
    [moveContext, reorderEnabled, reorderOptions]
  );
  const move = React.useCallback(
    (candidate) => {
      if (!canMove(candidate)) return;
      reorderOptions?.onMove(candidate);
    },
    [canMove, reorderOptions]
  );
  return {
    nodes,
    visible,
    expanded,
    toggleExpanded,
    expand,
    collapse,
    expandAll,
    collapseAll,
    expandSiblings,
    revealNode,
    selection,
    checkboxes,
    selected,
    checkedState,
    checkedLeaves,
    toggleSelected,
    clearSelected,
    loading,
    failed,
    retryLoad,
    isFiltering,
    matches,
    query,
    reorderEnabled,
    reorderHandle: reorderOptions?.handle ?? "row",
    canMove,
    move,
    isDisabled,
    isBranch: isBranchById,
    nodeById,
    parentOf,
    onActivate
  };
}

// src/components/tree/keyboard.ts
var TYPEAHEAD_RESET_MS = 500;
var labelText = (node) => typeof node.label === "string" ? node.label : null;
var landable = (ctx) => ctx.visible.filter((v) => !ctx.isDisabled(v.node.id));
var focus = (id, extend = false) => id === void 0 ? null : extend ? { kind: "focus", id, extend: true } : { kind: "focus", id };
function step(ctx, delta, extend = false) {
  const rows = landable(ctx);
  if (rows.length === 0) return null;
  if (ctx.focusedId === null) return focus(rows[delta > 0 ? 0 : rows.length - 1]?.node.id, extend);
  const at = rows.findIndex((v) => v.node.id === ctx.focusedId);
  if (at === -1) return focus(nearestLandable(ctx, delta), extend);
  return focus(rows[at + delta]?.node.id, extend);
}
function nearestLandable(ctx, delta) {
  const at = ctx.visible.findIndex((v) => v.node.id === ctx.focusedId);
  if (at === -1) return void 0;
  for (let i = at + delta; i >= 0 && i < ctx.visible.length; i += delta) {
    const candidate = ctx.visible[i];
    if (!ctx.isDisabled(candidate.node.id)) return candidate.node.id;
  }
  return void 0;
}
var rowOf = (ctx, id) => id === null ? void 0 : ctx.visible.find((v) => v.node.id === id);
function siblingsOf(ctx, row) {
  return ctx.visible.filter((v) => v.parentId === row.parentId && v.depth === row.depth);
}
function typeahead(ctx, char) {
  const t = ctx.typeahead;
  const stale = ctx.now - t.at > TYPEAHEAD_RESET_MS;
  const buffer = stale ? char : t.buffer + char;
  const cycling = buffer.length > 1 && [...buffer].every((c) => c === buffer[0]);
  const needle = (cycling ? buffer[0] : buffer).toLowerCase();
  t.buffer = buffer;
  t.at = ctx.now;
  const rows = landable(ctx);
  if (rows.length === 0) return null;
  const from = rows.findIndex((v) => v.node.id === ctx.focusedId);
  const offset = cycling || buffer.length > 1 ? 1 : 0;
  const start = from === -1 ? 0 : from + offset;
  for (let i = 0; i < rows.length; i++) {
    const row = rows[(start + i) % rows.length];
    const text = labelText(row.node);
    if (text && text.toLowerCase().startsWith(needle)) return { kind: "focus", id: row.node.id };
  }
  return null;
}
function reorderIntent(ctx, key, row) {
  const id = row.node.id;
  const siblings = siblingsOf(ctx, row);
  const at = siblings.findIndex((v) => v.node.id === id);
  const prev = at > 0 ? siblings[at - 1].node.id : void 0;
  const next = at !== -1 && at < siblings.length - 1 ? siblings[at + 1].node.id : void 0;
  switch (key) {
    case "ArrowUp": {
      return prev === void 0 ? null : { kind: "move", move: { id, target: prev, position: "before" } };
    }
    case "ArrowDown": {
      return next === void 0 ? null : { kind: "move", move: { id, target: next, position: "after" } };
    }
    // Outdent: become the next sibling of the parent. This is also the "reparent" instruction a
    // hitbox library would emit as a fourth case — it collapses to `after` the parent, which is why
    // three positions are enough (`.claude/plans/tree/07-reorder.md`).
    case "ArrowLeft": {
      return row.parentId === null ? null : { kind: "move", move: { id, target: row.parentId, position: "after" } };
    }
    // Indent: become the last child of the previous sibling.
    case "ArrowRight": {
      return prev === void 0 ? null : { kind: "move", move: { id, target: prev, position: "child" } };
    }
    default: {
      return null;
    }
  }
}
function treeKeydown(event, ctx) {
  const { key } = event;
  if (event.altKey) {
    if (event.ctrlKey || event.metaKey) return null;
    const focused = rowOf(ctx, ctx.focusedId);
    if (!ctx.reorderEnabled || !focused) return null;
    return reorderIntent(ctx, key, focused);
  }
  if (event.ctrlKey || event.metaKey) return null;
  const row = rowOf(ctx, ctx.focusedId);
  const id = row?.node.id;
  switch (key) {
    case "ArrowDown": {
      return step(ctx, 1, event.shiftKey && ctx.selection === "multiple");
    }
    case "ArrowUp": {
      return step(ctx, -1, event.shiftKey && ctx.selection === "multiple");
    }
    case "ArrowRight": {
      if (!row || id === void 0) return null;
      if (!ctx.isBranch(id)) return null;
      if (!ctx.expanded.has(id)) return { kind: "expand", id };
      const at = ctx.visible.indexOf(row);
      const child = ctx.visible[at + 1];
      if (!child || child.parentId !== id) return null;
      return focus(child.node.id);
    }
    case "ArrowLeft": {
      if (!row || id === void 0) return null;
      if (ctx.isBranch(id) && ctx.expanded.has(id)) return { kind: "collapse", id };
      return row.parentId === null ? null : focus(row.parentId);
    }
    case "Home": {
      const rows = landable(ctx);
      return focus(rows[0]?.node.id);
    }
    case "End": {
      const rows = landable(ctx);
      return focus(rows.at(-1)?.node.id);
    }
    case "Enter": {
      return id === void 0 ? null : { kind: "activate", id };
    }
    case " ": {
      if (ctx.typeahead.buffer.length > 0 && ctx.now - ctx.typeahead.at <= TYPEAHEAD_RESET_MS) return typeahead(ctx, " ");
      if (id === void 0) return null;
      if (ctx.selection === "none") return null;
      if (ctx.selection === "single") return { kind: "activate", id };
      return { kind: "toggleSelect", id, additive: true };
    }
    case "*": {
      return id === void 0 ? null : { kind: "expandSiblings", id };
    }
    case "Escape": {
      ctx.typeahead.buffer = "";
      return ctx.selection === "multiple" && ctx.hasSelection ? { kind: "clearSelection" } : null;
    }
    default: {
      if (key.length === 1 && key !== " ") return typeahead(ctx, key);
      return null;
    }
  }
}

// src/components/tree/labels.ts
var TREE_LABELS = {
  /** The default behind the `emptyMessage` prop. */
  emptyMessage: "Nothing here",
  /** The OTHER empty state: "nothing matched" and "there is nothing here" are different sentences. */
  noMatches: (ctx) => `No matches for \u201C${ctx.query}\u201D`,
  /** A branch whose lazy children failed to load, and the button beside it. */
  loadError: "Couldn\u2019t load",
  retry: "Retry",
  /** The name a moved node falls back to when its label is a node, not a string. */
  itemFallback: "Item",
  /**
   * The reorder live region.
   *
   * The ctx carries the raw `position` union, not an English preposition — a translation should not
   * have to parse `"into"`, so the position → verb mapping is this default's job.
   */
  moved: (ctx) => `${ctx.name} moved ${ctx.position === "child" ? "into" : ctx.position} ${ctx.target}`,
  /** The same move with no named target. */
  movedRoot: (ctx) => `${ctx.name} moved`
};
var TREE_INDENT = 20;
var HALF_GLYPH = { md: 8, lg: 10 };
var ROW_PX = { md: 6, lg: 8 };
var AXIS = { md: ROW_PX.md + HALF_GLYPH.md, lg: ROW_PX.lg + HALF_GLYPH.lg };
var ELBOW = { md: TREE_INDENT - HALF_GLYPH.md, lg: TREE_INDENT - HALF_GLYPH.lg };
var GAP_ROW = "mb-0.5";
var GAP_BLEED = "-bottom-0.5";
var GAP_LINE = { before: "-top-0.5", after: "-bottom-0.5" };
var ROW_H = { md: 32, lg: 36 };
var GLYPH_TO_EDGE = { md: ROW_H.md / 2 - HALF_GLYPH.md, lg: ROW_H.lg / 2 - HALF_GLYPH.lg };
var STUB_TOP = {
  md: ROW_H.md - GLYPH_TO_EDGE.md,
  lg: ROW_H.lg - GLYPH_TO_EDGE.lg
};
function contentLeft(size, depth) {
  return ROW_PX[size] + depth * TREE_INDENT;
}
var ROW_GAP_X = { md: 6, lg: 8 };
function messageLeft(size, depth) {
  return contentLeft(size, depth) + HALF_GLYPH[size] * 2 + ROW_GAP_X[size];
}
var HOVER_OPEN_MS = 600;
var ANNOUNCE_DEBOUNCE_MS = 300;
var GUIDE_RULE = `pointer-events-none absolute top-0 w-px bg-border-primary ${GAP_BLEED}`;
var GUIDE_ELBOW = "pointer-events-none absolute top-0 h-1/2 rounded-bl-md border-b border-l border-primary";
var GUIDE_STUB = `pointer-events-none absolute w-px bg-border-primary ${GAP_BLEED}`;
var GUIDE_DOT = "size-1 rounded-full bg-border-primary";
function GuideRules({ size, depth, lastChain }) {
  if (depth === 0) return null;
  const rules = [];
  for (let k = 0; k < depth; k++) {
    const left = AXIS[size] + k * TREE_INDENT;
    const isLast = lastChain[k + 1] === true;
    if (!isLast) rules.push(/* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: GUIDE_RULE, style: { left } }, k));
    else if (k === depth - 1) rules.push(/* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: GUIDE_ELBOW, style: { left, width: ELBOW[size] } }, k));
  }
  return /* @__PURE__ */ jsx(Fragment, { children: rules });
}
var ROW_BASE = "relative flex min-w-0 cursor-pointer items-center rounded-lg text-left select-none transition-colors duration-100 ease-linear";
var ROW_FOCUS_RING = "outline-none [&:focus-visible>[data-tree-row]]:outline-2 [&:focus-visible>[data-tree-row]]:-outline-offset-2 [&:focus-visible>[data-tree-row]]:outline-focus-ring";
var ROW_SIZE = {
  md: "h-8 gap-1.5 px-1.5 text-sm",
  lg: "h-9 gap-2 px-2 text-sm"
};
var ROW_IDLE = "text-primary hover:bg-ghost-hover";
var ROW_SELECTED = "bg-selected text-primary hover:bg-selected-hover";
var ROW_DISABLED = "cursor-not-allowed opacity-50";
var CHEVRON = "grid shrink-0 place-items-center text-border-primary transition-[transform,rotate,color] duration-200 ease-out group-hover/row:text-primary";
var GLYPH_SIZE = {
  md: "size-4 [&>svg]:size-4",
  lg: "size-5 [&>svg]:size-5"
};
var MARKER_BASE = "relative inline-flex shrink-0 items-center justify-center ring-1 ring-inset text-fg-white transition-colors duration-100 ease-linear";
var MARKER_SIZE = {
  md: "size-4 rounded-sm",
  lg: "size-4 rounded-sm"
};
var MARKER_STATE = {
  checked: "bg-brand-solid ring-brand-solid",
  mixed: "bg-brand-solid ring-brand-solid",
  unchecked: "ring-primary"
};
function MarkerGlyphs({ state }) {
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    /* @__PURE__ */ jsx(CheckIcon, { className: cn(MARKER_GLYPH, state === "checked" && "opacity-100") }),
    /* @__PURE__ */ jsx(MinusIcon, { className: cn(MARKER_GLYPH, state === "mixed" && "opacity-100") })
  ] });
}
var MARKER_GLYPH = "pointer-events-none absolute size-3.5 opacity-0 transition-opacity duration-100 ease-linear";
var SKELETON_ROW = { md: "h-3", lg: "h-3.5" };
var RETRY_BUTTON = "cursor-pointer rounded-md font-medium text-brand-secondary underline decoration-transparent underline-offset-2 outline-focus-ring transition-[color,text-decoration-color] duration-100 ease-linear hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2";
var EMPTY_ROW = {
  md: `relative px-1.5 py-1 text-sm text-fg-quaternary ${GAP_ROW}`,
  lg: `relative px-2 py-1.5 text-sm text-fg-quaternary ${GAP_ROW}`
};
var DRAG_SOURCE = "opacity-50";
var DRAG_PREVIEW = cn(DRAG_GHOST, "max-w-64 truncate px-2 py-1 text-sm text-primary");
var PREVIEW_MAX_PX = 256;
var DROP_RULE = cn(DROP_LINE, DROP_LINE_Y, "absolute right-0");
var DROP_INTO = "ring-2 ring-focus-ring ring-inset";
var GRIP = "shrink-0 cursor-grab text-quaternary active:cursor-grabbing";
var ROW_GRAB = "cursor-grab active:cursor-grabbing";
function highlight(label, query) {
  if (typeof label !== "string" || query === "") return label;
  const needle = query.trim().toLowerCase();
  if (needle === "") return label;
  const parts = [];
  const haystack = label.toLowerCase();
  let cursor = 0;
  for (let at = haystack.indexOf(needle, cursor); at !== -1; at = haystack.indexOf(needle, cursor)) {
    if (at > cursor) parts.push(label.slice(cursor, at));
    parts.push(
      /* @__PURE__ */ jsx("mark", { className: "rounded-md bg-warning-primary px-0.5 text-primary", children: label.slice(at, at + needle.length) }, at)
    );
    cursor = at + needle.length;
  }
  if (parts.length === 0) return label;
  if (cursor < label.length) parts.push(label.slice(cursor));
  return parts;
}
function resolveSlot(slot, state) {
  return typeof slot === "function" ? slot(state) : slot;
}
function TreeRow({
  node,
  depth,
  ctx,
  reserve,
  rowId,
  open,
  lastChain
}) {
  const { tree, size, guide } = ctx;
  const branch = isBranch(node);
  const disabled = tree.isDisabled(node.id);
  const selected = tree.checkedState(node.id) === "checked";
  const isLoading = tree.loading.has(node.id);
  const hasFailed = tree.failed.has(node.id);
  const groupVisible = branch && open && (node.children != null || isLoading || hasFailed);
  const state = { expanded: open, selected, depth, isBranch: branch, loading: isLoading };
  const checked = tree.checkedState(node.id);
  const dropPosition = ctx.drag !== null && ctx.drag.targetId === node.id ? ctx.drag.position : null;
  const leading = resolveSlot(node.leading, state);
  const trailing = resolveSlot(node.trailing, state);
  return /* @__PURE__ */ jsxs(
    "div",
    {
      id: rowId,
      "data-tree-row": "",
      style: { paddingLeft: contentLeft(size, depth) },
      className: cn(
        "group/row",
        ROW_BASE,
        GAP_ROW,
        ROW_SIZE[size],
        selected ? ROW_SELECTED : ROW_IDLE,
        /* The grab cursor IS the `handle: "row"` affordance, so it goes on before the states that can
         * override it: a disabled row says `not-allowed` and a refused drop target does too, and both
         * of those are later in this list on purpose. */
        ctx.tree.reorderEnabled && ctx.tree.reorderHandle === "row" && !disabled && ROW_GRAB,
        disabled && ROW_DISABLED,
        ctx.drag?.id === node.id && DRAG_SOURCE,
        dropPosition === "child" && DROP_INTO,
        // A refused drop reads as a wall rather than an error: no indicator, and the cursor says so.
        ctx.drag !== null && ctx.drag.targetId === node.id && ctx.drag.position === null && "cursor-not-allowed",
        node.className
      ),
      onClick: disabled ? void 0 : (event) => ctx.onRowClick(node.id, event),
      onDoubleClick: disabled ? void 0 : () => ctx.onRowDoubleClick(node.id),
      onMouseDown: disabled ? (event) => event.preventDefault() : ctx.tree.reorderHandle === "row" ? (event) => {
        ctx.dragHandlers.onMouseDown(event);
      } : void 0,
      onTouchStart: disabled || ctx.tree.reorderHandle !== "row" ? void 0 : ctx.dragHandlers.onTouchStart,
      children: [
        guide === "line" ? /* @__PURE__ */ jsx(GuideRules, { size, depth, lastChain }) : null,
        guide === "line" && groupVisible ? /* @__PURE__ */ jsx("span", { "aria-hidden": "true", "data-tree-stub": "", className: GUIDE_STUB, style: { left: AXIS[size] + depth * TREE_INDENT, top: STUB_TOP[size] } }) : null,
        dropPosition === "before" ? /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: cn(DROP_RULE, GAP_LINE.before), style: { left: contentLeft(size, depth) } }) : null,
        dropPosition === "after" ? /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: cn(DROP_RULE, GAP_LINE.after), style: { left: contentLeft(size, depth) } }) : null,
        branch ? /* @__PURE__ */ jsx(
          "span",
          {
            "aria-hidden": "true",
            "data-tree-chevron": "",
            className: cn(CHEVRON, GLYPH_SIZE[size], hasFailed && "text-error-primary"),
            onClick: (event) => {
              event.stopPropagation();
              if (!disabled) tree.toggleExpanded(node.id);
            },
            children: isLoading ? /* @__PURE__ */ jsx(LoaderCircleIcon, { className: "size-4 animate-spin" }) : hasFailed ? /* @__PURE__ */ jsx(CircleAlertIcon, { className: "size-4", strokeWidth: 2.5 }) : /* @__PURE__ */ jsx(ChevronRightIcon, { className: cn("size-4 transition-[transform,rotate] duration-200 ease-out", open && "rotate-90"), strokeWidth: 2.5 })
          }
        ) : (
          /* A leaf still reserves the chevron column, or its label sits 20px left of its siblings' —
             and under `guide="dot"` that reserved column is exactly where the mark belongs. Which is
             also the whole reason a branch never shows one: the column already holds its chevron. */
          /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: cn("grid shrink-0 place-items-center", GLYPH_SIZE[size]), children: guide === "dot" && depth > 0 ? /* @__PURE__ */ jsx("span", { className: GUIDE_DOT }) : null })
        ),
        ctx.showMarkers ? /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: cn(MARKER_BASE, MARKER_SIZE[size], MARKER_STATE[checked]), children: /* @__PURE__ */ jsx(MarkerGlyphs, { state: checked }) }) : null,
        leading == null ? reserve ? /* @__PURE__ */ jsx("span", { "aria-hidden": "true", className: cn("shrink-0", GLYPH_SIZE[size]) }) : null : /* @__PURE__ */ jsx(Slot, { className: GLYPH_SIZE[size], children: leading }),
        /* @__PURE__ */ jsx("span", { className: "min-w-0 truncate", children: tree.matches.has(node.id) ? highlight(node.label, tree.query) : node.label }),
        trailing == null ? null : /* @__PURE__ */ jsx(Slot, { className: "ml-1", children: trailing }),
        ctx.tree.reorderEnabled && ctx.tree.reorderHandle === "grip" && !disabled ? /* @__PURE__ */ jsx(
          "span",
          {
            "data-tree-grip": "",
            "aria-hidden": "true",
            className: cn(GRIP, "ml-auto", GLYPH_SIZE[size]),
            onMouseDown: ctx.dragHandlers.onMouseDown,
            onTouchStart: ctx.dragHandlers.onTouchStart,
            children: /* @__PURE__ */ jsx(GripVerticalIcon, {})
          }
        ) : null
      ]
    }
  );
}
function TreeItem({
  node,
  depth,
  ctx,
  reserve,
  lastChain
}) {
  const { tree, size, guide, emptyMessage, t } = ctx;
  const rowId = React.useId();
  const branch = isBranch(node);
  const children = node.children;
  const open = branch && (ctx.keptIds === null ? tree.expanded.has(node.id) : children?.some((child) => ctx.keptIds.has(child.id)) ?? false);
  const isLoading = tree.loading.has(node.id);
  const hasFailed = tree.failed.has(node.id);
  const groupDepth = depth + 1;
  const groupRowStyle = { paddingLeft: messageLeft(size, groupDepth) };
  const groupRules = guide === "line" ? /* @__PURE__ */ jsx(GuideRules, { size, depth: groupDepth, lastChain: [...lastChain, true] }) : null;
  return /* @__PURE__ */ jsxs(
    "li",
    {
      role: "treeitem",
      "aria-label": node.ariaLabel,
      "aria-labelledby": node.ariaLabel == null ? rowId : void 0,
      "aria-expanded": branch ? open : void 0,
      "aria-selected": tree.selection !== "none" && !ctx.showMarkers ? tree.checkedState(node.id) === "checked" : void 0,
      "aria-checked": ctx.showMarkers ? tree.checkedState(node.id) === "mixed" ? "mixed" : tree.checkedState(node.id) === "checked" : void 0,
      "aria-disabled": tree.isDisabled(node.id) || void 0,
      "aria-busy": open && isLoading || void 0,
      tabIndex: ctx.focusedId === node.id ? 0 : -1,
      "data-tree-id": node.id,
      onFocus: (event) => {
        if (event.target === event.currentTarget) ctx.onRowFocus(node.id);
      },
      className: ROW_FOCUS_RING,
      children: [
        /* @__PURE__ */ jsx(TreeRow, { node, depth, ctx, reserve, rowId, open, lastChain }),
        branch && children == null && open && (isLoading || hasFailed) ? /* @__PURE__ */ jsx("div", { children: /* @__PURE__ */ jsx("ul", { role: "group", children: isLoading ? (
          /* TWO bars, not one: a single bar reads as a real row that failed to render. Always
             `aria-hidden` — `aria-busy` on the treeitem is what announces the state. */
          /* @__PURE__ */ jsxs("li", { role: "none", className: cn("flex flex-col gap-1.5", EMPTY_ROW[size]), style: groupRowStyle, children: [
            groupRules,
            /* @__PURE__ */ jsx(Skeleton, { className: cn(SKELETON_ROW[size], "w-3/5") }),
            /* @__PURE__ */ jsx(Skeleton, { className: cn(SKELETON_ROW[size], "w-4/5") })
          ] })
        ) : (
          /* The ONE genuinely focusable control inside a tree, and it needs the care: a `<button>`
             in `<li role="none">` — a SIBLING of the treeitems, never inside one, so it never
             joins a row's accessible name. It is a real second tab stop, which APG allows for
             interactive content in a tree, and it is NOT in `tree.visible`, so ↑↓ skip it. */
          /* @__PURE__ */ jsxs("li", { role: "none", className: cn("flex items-center gap-2", EMPTY_ROW[size]), style: groupRowStyle, children: [
            groupRules,
            /* @__PURE__ */ jsx("span", { className: "text-error-primary", children: t.loadError }),
            /* @__PURE__ */ jsx("button", { type: "button", onClick: () => tree.retryLoad(node.id), className: RETRY_BUTTON, children: t.retry })
          ] })
        ) }) }) : null,
        branch && children != null ? /* @__PURE__ */ jsx(
          "div",
          {
            className: cn(
              "grid transition-[grid-template-rows,visibility] duration-200 ease-out",
              open ? "visible grid-rows-[1fr]" : "invisible grid-rows-[0fr]"
            ),
            children: /* @__PURE__ */ jsx("div", { className: "overflow-hidden", children: /* @__PURE__ */ jsx("ul", { role: "group", children: children.length > 0 ? /* @__PURE__ */ jsx(TreeRows, { nodes: children, depth: depth + 1, ctx, parentChain: lastChain }) : (
              /* The third empty state, and the one that gets forgotten: an EXPANDED EMPTY BRANCH.
                 `children: []` is a branch (`nodes.ts`), so it keeps its chevron and opens to this
                 instead of silently reading as a leaf. `role="group"` has no required owned
                 elements, so a bare `<li role="none">` is legal here. */
              /* @__PURE__ */ jsxs("li", { role: "none", className: EMPTY_ROW[size], style: groupRowStyle, children: [
                groupRules,
                emptyMessage
              ] })
            ) }) })
          }
        ) : null
      ]
    }
  );
}
function TreeRows({
  nodes,
  depth,
  ctx,
  parentChain
}) {
  const rows = ctx.keptIds === null ? nodes : nodes.filter((node) => ctx.keptIds.has(node.id));
  const reserve = rows.some((node) => node.leading != null);
  return /* @__PURE__ */ jsx(Fragment, { children: rows.map((node, index) => (
    /* "Last" is decided over the RENDERED rows, so a filter that drops the real last child
     * promotes the new one and the elbow follows it instead of hanging off a row that is gone. */
    /* @__PURE__ */ jsx(TreeItem, { node, depth, ctx, reserve, lastChain: [...parentChain, index === rows.length - 1] }, node.id)
  )) });
}
function Tree(props) {
  const { tree, size = "md", guide = "line", emptyMessage, labels, render, className, ...rest } = props;
  const t = useLabels("tree", TREE_LABELS, labels);
  const resolvedEmptyMessage = emptyMessage ?? t.emptyMessage;
  warnNeedsName("Tree", rest["aria-label"] != null || rest["aria-labelledby"] != null, "`aria-label` or `aria-labelledby`");
  const rootRef = React.useRef(null);
  const [focusedId, setFocusedId] = React.useState(null);
  const typeahead2 = React.useRef({ buffer: "", at: 0 });
  const anchorRef = React.useRef(null);
  const pendingFocus = React.useRef(null);
  const resolvedFocus = React.useMemo(() => {
    const landable2 = tree.visible.filter((v) => !tree.isDisabled(v.node.id));
    if (landable2.length === 0) return null;
    if (focusedId !== null && tree.visible.some((v) => v.node.id === focusedId)) return focusedId;
    if (focusedId !== null) {
      for (const ancestor of ancestorIds(tree.nodes, focusedId)) {
        if (tree.visible.some((v) => v.node.id === ancestor) && !tree.isDisabled(ancestor)) return ancestor;
      }
    }
    const selected = landable2.find((v) => tree.selected.has(v.node.id));
    return selected?.node.id ?? landable2[0].node.id;
  }, [focusedId, tree]);
  const moveFocus = React.useCallback((id) => {
    pendingFocus.current = id;
    setFocusedId(id);
  }, []);
  const hadFocus = React.useRef(false);
  const prevFocus = React.useRef(null);
  useIsomorphicLayoutEffect(() => {
    const root = rootRef.current;
    const explicit = pendingFocus.current !== null && pendingFocus.current === resolvedFocus;
    pendingFocus.current = null;
    const previous = prevFocus.current;
    prevFocus.current = resolvedFocus;
    if (!root || resolvedFocus === null) return;
    const rowFor = (id) => [...root.querySelectorAll('[role="treeitem"]')].find((el) => el.dataset.treeId === id);
    const active = document.activeElement;
    const treeHasFocus = active instanceof HTMLElement && root.contains(active);
    const vanished = hadFocus.current && !treeHasFocus && previous !== null && previous !== resolvedFocus && rowFor(previous) === void 0;
    if (!explicit && !vanished) return;
    const row = rowFor(resolvedFocus);
    row?.focus();
    row?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [resolvedFocus]);
  const onRowFocus = React.useCallback((id) => {
    hadFocus.current = true;
    setFocusedId(id);
  }, []);
  const [announcement, setAnnouncement] = React.useState("");
  const announceTimer = React.useRef(null);
  React.useEffect(() => () => clearTimeout(announceTimer.current ?? void 0), []);
  const announce = React.useCallback(
    (committed) => {
      const moved = tree.nodeById(committed.id);
      const target = tree.nodeById(committed.target);
      const name = typeof moved?.label === "string" ? moved.label : t.itemFallback;
      const into = typeof target?.label === "string" ? target.label : "";
      clearTimeout(announceTimer.current ?? void 0);
      const sentence = into ? t.moved({ name, position: committed.position, target: into }) : t.movedRoot({ name });
      announceTimer.current = setTimeout(() => setAnnouncement(sentence), ANNOUNCE_DEBOUNCE_MS);
    },
    [tree, t]
  );
  const onRowClick = React.useCallback(
    (id, event) => {
      const node = tree.nodeById(id);
      if (!node) return;
      if (tree.selection === "none") {
        tree.onActivate?.(node);
        return;
      }
      if (tree.selection === "single" && tree.checkedState(id) === "checked") {
        tree.onActivate?.(node);
        return;
      }
      tree.toggleSelected(id, { range: event.shiftKey, additive: event.ctrlKey || event.metaKey });
    },
    [tree]
  );
  const onRowDoubleClick = React.useCallback(
    (id) => {
      const node = tree.nodeById(id);
      if (node) tree.onActivate?.(node);
    },
    [tree]
  );
  const showMarkers = tree.selection === "multiple" && tree.checkboxes;
  const rowUnder = React.useCallback((pt) => {
    const root = rootRef.current;
    if (!root) return null;
    for (const item of root.querySelectorAll('[role="treeitem"]')) {
      const box = item.firstElementChild;
      if (!box) continue;
      const rect = box.getBoundingClientRect();
      if (pt.y < rect.top || pt.y > rect.bottom) continue;
      const id = item.dataset.treeId;
      if (id === void 0) return null;
      return { id, rect: { top: rect.top, bottom: rect.bottom, left: rect.left, height: rect.height } };
    }
    return null;
  }, []);
  const ancestorAt = React.useCallback(
    (id, up) => {
      const trail = ancestorIds(tree.nodes, id);
      return trail[trail.length - up] ?? null;
    },
    [tree.nodes]
  );
  const resolveDrop = React.useCallback(
    (draggedId, pt) => {
      const hit = rowUnder(pt);
      if (!hit) return { targetId: null, position: null, move: null };
      const row = tree.visible.find((v) => v.node.id === hit.id);
      const ctxHit = { indent: TREE_INDENT, depth: row?.depth ?? 0, canHaveChildren: tree.isBranch(hit.id) && !tree.failed.has(hit.id) };
      const position = rowHitbox(pt, hit.rect, ctxHit);
      if (position === null) return { targetId: hit.id, position: null, move: null };
      const candidate = toMove(draggedId, hit.id, position, outdentSteps(pt, hit.rect, ctxHit), ancestorAt);
      if (candidate === null || !tree.canMove(candidate)) return { targetId: hit.id, position: null, move: null };
      return { targetId: hit.id, position, move: candidate };
    },
    [ancestorAt, rowUnder, tree]
  );
  const hoverOpen = React.useRef(null);
  const cancelHoverOpen = React.useCallback(() => {
    if (hoverOpen.current) clearTimeout(hoverOpen.current.timer);
    hoverOpen.current = null;
  }, []);
  const autoScroll = useAutoScroll(rootRef);
  const { handlers: dragHandlers, draft: drag } = useDrag({
    onStart: (pt) => {
      if (!tree.reorderEnabled) return null;
      const hit = rowUnder(pt);
      if (!hit || tree.isDisabled(hit.id)) return null;
      const node = tree.nodeById(hit.id);
      if (!node) return null;
      autoScroll.arm();
      return { id: hit.id, targetId: null, position: null, point: pt, label: node.label };
    },
    onMove: (draft, pt) => {
      const { targetId, position } = resolveDrop(draft.id, pt);
      if (targetId !== null && position === "child" && tree.isBranch(targetId) && !tree.expanded.has(targetId)) {
        if (hoverOpen.current?.id !== targetId) {
          cancelHoverOpen();
          hoverOpen.current = { id: targetId, timer: setTimeout(() => tree.expand(targetId), HOVER_OPEN_MS) };
        }
      } else {
        cancelHoverOpen();
      }
      return { ...draft, targetId, position, point: pt };
    },
    onEnd: (draft) => {
      cancelHoverOpen();
      autoScroll.disarm();
      const { move: committed } = resolveDrop(draft.id, draft.point);
      if (committed) {
        tree.move(committed);
        announce(committed);
        moveFocus(committed.id);
      }
    },
    onCancel: () => {
      cancelHoverOpen();
      autoScroll.disarm();
    }
  });
  const keptIds = React.useMemo(
    () => tree.isFiltering ? new Set(tree.visible.map((v) => v.node.id)) : null,
    [tree.isFiltering, tree.visible]
  );
  const handleBlur = React.useCallback((event) => {
    const next = event.relatedTarget;
    const leaving = next !== null && !event.currentTarget.contains(next);
    if (leaving || next === null && event.target instanceof HTMLElement && event.target.isConnected) {
      hadFocus.current = false;
    }
  }, []);
  const handleKeyDown = React.useCallback(
    (event) => {
      const target = event.target;
      if (target && target !== event.currentTarget && target.closest("input, textarea, select, [contenteditable='true']")) return;
      const intent = treeKeydown(event.nativeEvent, {
        visible: tree.visible,
        expanded: tree.expanded,
        focusedId: resolvedFocus,
        selection: tree.selection,
        reorderEnabled: tree.reorderEnabled,
        isDisabled: tree.isDisabled,
        isBranch: tree.isBranch,
        hasSelection: tree.selected.size > 0,
        typeahead: typeahead2.current,
        now: Date.now()
      });
      if (intent === null) return;
      event.preventDefault();
      switch (intent.kind) {
        case "focus": {
          moveFocus(intent.id);
          if (intent.extend) tree.toggleSelected(intent.id, { range: true });
          else anchorRef.current = intent.id;
          return;
        }
        case "expand": {
          tree.expand(intent.id);
          return;
        }
        case "collapse": {
          tree.collapse(intent.id);
          return;
        }
        case "expandSiblings": {
          tree.expandSiblings(intent.id);
          return;
        }
        case "activate": {
          const node = tree.nodeById(intent.id);
          if (!node) return;
          if (tree.selection === "single") tree.toggleSelected(intent.id);
          tree.onActivate?.(node);
          return;
        }
        case "toggleSelect": {
          tree.toggleSelected(intent.id, { range: intent.range, additive: intent.additive });
          anchorRef.current = intent.id;
          return;
        }
        case "clearSelection": {
          tree.clearSelected();
          anchorRef.current = null;
          return;
        }
        case "move": {
          if (!tree.canMove(intent.move)) return;
          tree.move(intent.move);
          announce(intent.move);
          moveFocus(intent.move.id);
          return;
        }
      }
    },
    [announce, moveFocus, resolvedFocus, tree]
  );
  const ctx = React.useMemo(
    () => ({
      tree,
      size,
      guide,
      emptyMessage: resolvedEmptyMessage,
      t,
      focusedId: resolvedFocus,
      onRowFocus,
      showMarkers,
      keptIds,
      onRowClick,
      onRowDoubleClick,
      drag,
      dragHandlers
    }),
    [tree, size, guide, resolvedEmptyMessage, t, resolvedFocus, onRowFocus, showMarkers, keptIds, onRowClick, onRowDoubleClick, drag, dragHandlers]
  );
  const empty = tree.visible.length === 0;
  const element = useRender({
    defaultTagName: "ul",
    render,
    props: mergeProps(
      {
        // Dropped when there is nothing to render, deliberately. `role="tree"` REQUIRES owned
        // `treeitem`/`group` children, so an empty one is an aria-required-children violation — and
        // an empty tree is not a tree. Without the role it is an honest one-item list saying so.
        role: empty ? void 0 : "tree",
        // Announced on the ROOT, so AT describes the widget before the user reaches a row.
        "aria-multiselectable": tree.selection === "multiple" ? true : void 0,
        ref: rootRef,
        onKeyDown: handleKeyDown,
        onBlur: handleBlur,
        className: cn("", className),
        children: empty ? /* @__PURE__ */ jsx("li", { role: "none", className: EMPTY_ROW[size], children: tree.isFiltering ? t.noMatches({ query: tree.query }) : resolvedEmptyMessage }) : /* @__PURE__ */ jsx(TreeRows, { nodes: tree.nodes, depth: 0, ctx, parentChain: [] })
      },
      rest
    )
  });
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    element,
    /* @__PURE__ */ jsx("div", { role: "status", className: "sr-only", children: announcement }),
    drag !== null ? /* @__PURE__ */ jsx("div", { ...dragGhostProps, className: DRAG_PREVIEW, style: ghostPosition(drag.point, PREVIEW_MAX_PX), children: drag.label }) : null
  ] });
}
Tree.displayName = "Tree";

export { Tree, ancestorIds, applyTreeMove, attachChildren, isBranch, isDescendant, useTree, walkTree };
//# sourceMappingURL=chunk-5XSR757T.js.map
//# sourceMappingURL=chunk-5XSR757T.js.map