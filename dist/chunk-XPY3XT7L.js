import { snapToStep, useDrag } from './chunk-BH32X25C.js';
import { DropdownMenu } from './chunk-O7CPRU67.js';
import { Separator } from './chunk-7OFGPDYJ.js';
import { COLOR_PICKER_LABELS, useRovingIndex, ColorPicker, SwatchChip, resolveCssColor, swatchPaint } from './chunk-4P3JA653.js';
import { parseCss, sampleStops, sortStops, toCss } from './chunk-UHSGD4CD.js';
import { Popover } from './chunk-XNXBO44X.js';
import { ruleEdge, RULE_TEXTURES, RULE_WEIGHTS, ruleBox, rulePaint } from './chunk-EVINS473.js';
import { Select } from './chunk-UU6KUS5O.js';
import { Checkbox } from './chunk-LKUAVDWP.js';
import { useLinkElement } from './chunk-5AZKP4KZ.js';
import { useLocaleConfig } from './chunk-YIHKQ63K.js';
import { Button } from './chunk-3ZZZPT5G.js';
import { ButtonUtility } from './chunk-MVF7FA4D.js';
import { Input } from './chunk-7RD5RTHU.js';
import { NumberInput } from './chunk-5Z26DU23.js';
import { CONTROL_ICON, useFieldValidity, FieldFrame, CONTROL_TEXT, CONTROL_RADIUS } from './chunk-HB6UA6EF.js';
import { Slot } from './chunk-52IFGFTL.js';
import { TooltipExport } from './chunk-KTWTYK5U.js';
import { BetweenVerticalStartIcon, BetweenVerticalEndIcon, BetweenHorizontalStartIcon, BetweenHorizontalEndIcon, Rows3Icon, Columns3Icon, ArrowUpIcon, ArrowDownIcon, ArrowLeftIcon, ArrowRightIcon, TableCellsMergeIcon, TableCellsSplitIcon, PanelTopIcon, PanelLeftIcon, Trash2Icon, MoveIcon, MinusIcon, PlusIcon, Heading3Icon, Heading2Icon, Heading1Icon, PilcrowIcon, MinimizeIcon, MaximizeIcon, HighlighterIcon, BaselineIcon, TableIcon, ImageIcon, SubscriptIcon, SuperscriptIcon, AlignJustifyIcon, AlignRightIcon, AlignCenterIcon, AlignLeftIcon, ListTodoIcon, SquareCodeIcon, CodeIcon, QuoteIcon, Redo2Icon, Undo2Icon, LinkIcon, IndentDecreaseIcon, IndentIncreaseIcon, ListOrderedIcon, ListIcon, RemoveFormattingIcon, StrikethroughIcon, UnderlineIcon, ItalicIcon, BoldIcon, PaintbrushIcon, PaletteIcon, TableRowsSplitIcon, AlignVerticalJustifyStartIcon, AlignVerticalJustifyCenterIcon, AlignVerticalJustifyEndIcon, MoveHorizontalIcon, ChevronsRightLeftIcon, ChevronsLeftRightIcon, ChevronUpIcon, ChevronDownIcon, XIcon, ChevronLeftIcon, GripVerticalIcon, ExternalLinkIcon, PencilIcon, Unlink2Icon } from './chunk-KBI442IB.js';
import { cn } from './chunk-ZSNJ6UA3.js';
import { useLabels } from './chunk-ZIEGUI25.js';
import { warnNeedsName, warnPositiveInt, devWarn } from './chunk-SF3HCW4G.js';
import { token } from './chunk-3ZEEGXYF.js';
import { Field } from '@base-ui/react/field';
import * as React23 from 'react';
import { useEditorState, useEditor, EditorContent } from '@tiptap/react';
import { StarterKit } from '@tiptap/starter-kit';
import { Placeholder, Selection, CharacterCount } from '@tiptap/extensions';
import { Code } from '@tiptap/extension-code';
import { TaskList, TaskItem } from '@tiptap/extension-list';
import { TextAlign } from '@tiptap/extension-text-align';
import { Superscript } from '@tiptap/extension-superscript';
import { Subscript } from '@tiptap/extension-subscript';
import { Image as Image$1 } from '@tiptap/extension-image';
import { TableKit, TableView } from '@tiptap/extension-table';
import { Mark, Extension, Node as Node$1, mergeAttributes } from '@tiptap/core';
import { PluginKey, Plugin, NodeSelection, TextSelection } from '@tiptap/pm/state';
import { DecorationSet, Decoration } from '@tiptap/pm/view';
import { CellSelection, TableMap } from '@tiptap/pm/tables';
import { closeHistory } from '@tiptap/pm/history';
import { CodeBlockLowlight } from '@tiptap/extension-code-block-lowlight';
import { Toolbar } from '@base-ui/react/toolbar';
import { jsx, jsxs, Fragment } from 'react/jsx-runtime';
import bash from 'highlight.js/lib/languages/bash';
import css from 'highlight.js/lib/languages/css';
import javascript from 'highlight.js/lib/languages/javascript';
import json from 'highlight.js/lib/languages/json';
import markdown from 'highlight.js/lib/languages/markdown';
import python from 'highlight.js/lib/languages/python';
import sql from 'highlight.js/lib/languages/sql';
import typescript from 'highlight.js/lib/languages/typescript';
import xml from 'highlight.js/lib/languages/xml';
import { createLowlight } from 'lowlight';

// src/components/rich-text-editor/anchors.ts
var UNMEASURABLE = { x: -9999, y: -9999, width: 0, height: 0, top: -9999, right: -9999, bottom: -9999, left: -9999 };
function toRect(left, top, right, bottom) {
  return { x: left, y: top, width: right - left, height: bottom - top, top, right, bottom, left };
}
function rangeRect(editor, from, to) {
  if (editor.isDestroyed) return null;
  try {
    const start = editor.view.coordsAtPos(from);
    const end = from === to ? start : editor.view.coordsAtPos(to);
    return toRect(Math.min(start.left, end.left), Math.min(start.top, end.top), Math.max(start.right, end.right), Math.max(start.bottom, end.bottom));
  } catch {
    return null;
  }
}
function createRangeAnchor(editor, read) {
  let latched = null;
  return {
    getBoundingClientRect: () => {
      const range2 = read() ?? latched;
      if (range2) latched = range2;
      return (range2 && rangeRect(editor, range2.from, range2.to)) ?? UNMEASURABLE;
    },
    // A getter, not a value: `editor.view` throws before the view is mounted, and these anchors are
    // built in a `useMemo` during the first render — which is one render BEFORE `EditorContent` mounts
    // it. Read lazily, the property is only ever touched while a surface is actually open.
    get contextElement() {
      return editor.isDestroyed ? void 0 : editor.view.dom;
    }
  };
}
function createNodeAnchor(editor, read) {
  let latched = null;
  return {
    getBoundingClientRect: () => {
      const pos = read() ?? latched;
      if (pos !== null) latched = pos;
      if (pos === null || editor.isDestroyed) return UNMEASURABLE;
      const dom = editor.view.nodeDOM(pos);
      if (!(dom instanceof HTMLElement)) return UNMEASURABLE;
      const rect = dom.getBoundingClientRect();
      return toRect(rect.left, rect.top, rect.right, rect.bottom);
    },
    // A getter, not a value: `editor.view` throws before the view is mounted, and these anchors are
    // built in a `useMemo` during the first render — which is one render BEFORE `EditorContent` mounts
    // it. Read lazily, the property is only ever touched while a surface is actually open.
    get contextElement() {
      return editor.isDestroyed ? void 0 : editor.view.dom;
    }
  };
}
var EMITTED_LEDGER_MAX = 5e4;
function hashHtml(html) {
  let a = 2166136261;
  let b = 16777619;
  for (const ch of html) {
    const c = ch.codePointAt(0) ?? 0;
    a = Math.imul(a ^ c, 16777619) >>> 0;
    b = Math.imul(b ^ c, 2246822507) >>> 0;
  }
  return a + b % 2097152 * 4294967296;
}
function recordEmitted(ledger, html) {
  ledger.add(hashHtml(html));
  if (ledger.size > EMITTED_LEDGER_MAX) {
    const oldest = ledger.values().next().value;
    if (oldest !== void 0) ledger.delete(oldest);
  }
}
function clampSelection(from, to, docSize) {
  const ceiling = Math.max(0, docSize);
  const lo = Math.min(from, to);
  const hi = Math.max(from, to);
  const fit = (n) => Math.min(Math.max(n, 0), ceiling);
  return { from: fit(lo), to: fit(hi) };
}
function decideSync(input) {
  const { value, emitted, currentHTML, composing } = input;
  if (value === void 0) return "skip-uncontrolled";
  if (composing) return "skip-composing";
  if (value === currentHTML) return "skip-identical";
  if (emitted.has(hashHtml(value))) return "skip-echo";
  return "write";
}
function applySync(editor, html) {
  const { from, to } = editor.state.selection;
  editor.commands.setContent(html, { emitUpdate: false });
  editor.commands.setTextSelection(clampSelection(from, to, editor.state.doc.content.size));
}
function useDocumentSync(editor, value, onChange) {
  const emitted = React23.useRef(/* @__PURE__ */ new Set());
  const [compositionEpoch, setCompositionEpoch] = React23.useState(0);
  React23.useEffect(() => {
    const dom = editor?.view.dom;
    if (!dom) return;
    const bump = () => setCompositionEpoch((n) => n + 1);
    dom.addEventListener("compositionend", bump);
    return () => dom.removeEventListener("compositionend", bump);
  }, [editor]);
  const onUpdate = React23.useCallback(
    ({ editor: instance }) => {
      const html = instance.getHTML();
      recordEmitted(emitted.current, html);
      onChange?.(html);
    },
    [onChange]
  );
  const onBlur = React23.useCallback(() => {
    emitted.current.clear();
  }, []);
  React23.useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    const verdict = decideSync({
      value,
      emitted: emitted.current,
      currentHTML: editor.getHTML(),
      composing: editor.view.composing
    });
    if (verdict === "write" && value !== void 0) applySync(editor, value);
  }, [editor, value, compositionEpoch]);
  return { onUpdate, onBlur };
}

// src/components/rich-text-editor/range.ts
function saveRange(editor) {
  const { from, to } = editor.state.selection;
  return { from, to, empty: from === to };
}
function restoreRange(editor, range2) {
  const { from, to } = clampSelection(range2.from, range2.to, editor.state.doc.content.size);
  editor.chain().focus().setTextSelection({ from, to }).run();
}
var preventFocusSteal = { onMouseDown: (event) => event.preventDefault() };
function currentLinkHref(editor) {
  const href = editor.getAttributes("link").href;
  return typeof href === "string" && href.length > 0 ? href : void 0;
}
function linkRangeAt(editor) {
  const { selection, schema } = editor.state;
  if (!selection.empty) return null;
  const linkMark = schema.marks.link;
  if (!linkMark) return null;
  const $pos = selection.$from;
  const { parent, parentOffset } = $pos;
  let child = parent.childAfter(parentOffset);
  if (!child.node?.isText && child.offset === parentOffset) child = parent.childBefore(parentOffset);
  if (!child.node?.isText) return null;
  const mark = child.node.marks.find((candidate) => candidate.type === linkMark);
  const href = mark?.attrs.href;
  if (!mark || typeof href !== "string" || href.length === 0) return null;
  let startIndex = child.index;
  let from = $pos.start() + child.offset;
  let to = from + child.node.nodeSize;
  while (startIndex > 0 && mark.isInSet(parent.child(startIndex - 1).marks)) {
    startIndex -= 1;
    from -= parent.child(startIndex).nodeSize;
  }
  for (let endIndex = child.index + 1; endIndex < parent.childCount && mark.isInSet(parent.child(endIndex).marks); endIndex++) {
    to += parent.child(endIndex).nodeSize;
  }
  return { from, to, href };
}

// src/components/rich-text-editor/color.ts
var PROSE_COLOR_NAMES = ["neutral", "brand", "red", "amber", "green", "blue", "purple", "pink"];
var DEFAULT_RICH_TEXT_COLORS = PROSE_COLOR_NAMES;
var PROSE_COLOR_LABELS = {
  neutral: "colorNeutral",
  brand: "colorBrand",
  red: "colorRed",
  amber: "colorAmber",
  green: "colorGreen",
  blue: "colorBlue",
  purple: "colorPurple",
  pink: "colorPink"
};
var TEXT_COLOR_MARK = "textColor";
var HIGHLIGHT_MARK = "highlight";
var COLOR_CLASS = "jz-color";
var MARK_CLASS = "jz-mark";
var VALID_NAME = /^[A-Za-z][\w-]*$/;
var RESERVED_PROSE_NAMES = /* @__PURE__ */ new Set(["custom", "gradient"]);
function proseName(name) {
  return { kind: "name", name };
}
var CSS_COLOR = /^#[\da-f]{3,8}$|^(rgb|hsl)a?\([\d\s.,%/-]+\)$/i;
var CSS_GRADIENT = /^(?!.*url\()(linear|radial|conic)-gradient\([\w\s.,%()#/-]*\)$/i;
function isProseLiteral(value, kind) {
  if (/url\(/i.test(value)) return false;
  return (kind === "solid" ? CSS_COLOR : CSS_GRADIENT).test(value.trim());
}
function readName(element, base) {
  const prefix = `${base}--`;
  for (const cls of element.classList) if (cls.startsWith(prefix)) return cls.slice(prefix.length);
  return null;
}
var property = (base, gradient) => `--${base}${gradient ? "-gradient" : ""}`;
function readProseValue(element, base) {
  const name = readName(element, base);
  if (name === null) return null;
  if (name === "custom" || name === "gradient") {
    const kind = name === "custom" ? "solid" : "gradient";
    const raw = element.style.getPropertyValue(property(base, kind === "gradient")).trim();
    if (raw === "" || !isProseLiteral(raw, kind)) return null;
    return kind === "solid" ? { kind, color: raw } : { kind, gradient: raw };
  }
  return { kind: "name", name };
}
function proseValueAttributes(value, base) {
  if (value === null) return { class: base };
  if (value.kind === "name") return { class: `${base} ${base}--${value.name}` };
  const gradient = value.kind === "gradient";
  const literal = gradient ? value.gradient : value.color;
  return {
    class: `${base} ${base}--${gradient ? "gradient" : "custom"}`,
    // **The trailing `;` is load-bearing, not tidiness.** `style` is not an ordinary attribute: the
    // DOM parses it and re-serializes it, and every engine writes a terminating semicolon back out.
    // Emitting it here is what makes `getHTML()` byte-identical to the document that was loaded —
    // without it, opening a stored document produces an HTML string one character off the `value`
    // prop, and `sync.ts` compares those strings.
    style: `${property(base, gradient)}: ${literal};`
  };
}
var COLOR_MARK_PRIORITY = 1002;
var TextColor = Mark.create({
  name: TEXT_COLOR_MARK,
  priority: COLOR_MARK_PRIORITY,
  addAttributes() {
    return {
      color: {
        default: null,
        parseHTML: (element) => readProseValue(element, COLOR_CLASS),
        // The whole mark is one class-and-style pair, so the attribute renders nothing on its own —
        // see `renderHTML` below, which is the only writer.
        renderHTML: () => ({})
      }
    };
  },
  parseHTML() {
    return [
      {
        tag: `span.${COLOR_CLASS}`,
        getAttrs: (element) => {
          const color = readProseValue(element, COLOR_CLASS);
          return color ? { color } : false;
        }
      }
    ];
  },
  renderHTML({ mark }) {
    return ["span", proseValueAttributes(mark.attrs.color, COLOR_CLASS), 0];
  }
});
var Highlight = Mark.create({
  name: HIGHLIGHT_MARK,
  // One below `textColor`, so the pair keeps the nesting it has always had — see COLOR_MARK_PRIORITY.
  priority: COLOR_MARK_PRIORITY - 1,
  addAttributes() {
    return {
      color: {
        default: null,
        parseHTML: (element) => readProseValue(element, MARK_CLASS),
        renderHTML: () => ({})
      }
    };
  },
  parseHTML() {
    return [
      {
        tag: `mark.${MARK_CLASS}`,
        getAttrs: (element) => {
          const color = readProseValue(element, MARK_CLASS);
          return color ? { color } : false;
        }
      }
    ];
  },
  renderHTML({ mark }) {
    return ["mark", proseValueAttributes(mark.attrs.color, MARK_CLASS), 0];
  }
});
var CODE_EXCLUDES = ["bold", "italic", "underline", "strike", "link", "superscript", "subscript", "code"];
function resolveProseColors(colors, labelFor) {
  const resolved = [];
  const seen = /* @__PURE__ */ new Set();
  for (const entry of colors) {
    const name = typeof entry === "string" ? entry : entry.name;
    if (!VALID_NAME.test(name)) {
      devWarn(`RichTextEditor: \`colors\` entry ${JSON.stringify(name)} is not a CSS identifier, so no rule can match it \u2014 skipped.`);
      continue;
    }
    if (RESERVED_PROSE_NAMES.has(name)) {
      devWarn(
        `RichTextEditor: \`colors\` entry ${JSON.stringify(name)} is a reserved modifier \u2014 \`custom\` and \`gradient\` are how a run stores a literal, so a palette entry cannot claim either. Skipped.`
      );
      continue;
    }
    if (seen.has(name)) {
      devWarn(`RichTextEditor: \`colors\` lists ${JSON.stringify(name)} twice \u2014 the second chip is dropped.`);
      continue;
    }
    seen.add(name);
    resolved.push({ name, label: typeof entry === "string" ? labelFor(entry) : entry.label });
  }
  return resolved;
}
function proseColorValue(name) {
  return `var(--color-prose-${name})`;
}
function proseMarkValue(name) {
  return `var(--color-prose-${name}-mark)`;
}
function applyProseColor(editor, mark, value) {
  const chain2 = editor.chain().focus();
  if (value === null) chain2.unsetMark(mark).run();
  else chain2.setMark(mark, { color: value }).run();
}
function activeProseColor(editor, mark) {
  const value = editor.getAttributes(mark).color;
  return value === void 0 || value === null ? null : value;
}
function sameProseColor(a, b) {
  if (a === null || b === null) return a === b;
  if (a.kind !== b.kind) return false;
  if (a.kind === "name") return a.name === b.name;
  if (a.kind === "solid") return a.color.toLowerCase() === b.color.toLowerCase();
  return a.gradient === b.gradient;
}
var PROSE_COLOR_SCAN_LIMIT = 24;
function documentProseColors(editor, source) {
  if (editor.isDestroyed) return [];
  const found = [];
  const push = (value) => {
    if (value === null || value === void 0 || found.length >= PROSE_COLOR_SCAN_LIMIT) return;
    const colour = value;
    if (found.some((seen) => sameProseColor(seen, colour))) return;
    found.push(colour);
  };
  editor.state.doc.descendants((node) => {
    if (found.length >= PROSE_COLOR_SCAN_LIMIT) return false;
    if (source.kind === "node") {
      if (source.nodes.includes(node.type.name)) push(node.attrs[source.attribute]);
      return true;
    }
    for (const mark of node.marks) if (mark.type.name === source.mark) push(mark.attrs.color);
    return true;
  });
  return found;
}
function customProseColors(input) {
  const named = new Set(input.palette.map((color) => color.name));
  const out = [];
  for (const value of [...input.session, ...input.saved, ...input.content]) {
    if (out.length >= PROSE_COLOR_SCAN_LIMIT) break;
    if (value.kind === "name" && named.has(value.name)) continue;
    if (value.kind === "gradient" && !input.gradients) continue;
    if (out.some((seen) => sameProseColor(seen, value))) continue;
    out.push(value);
  }
  return out;
}
function proseColorText(value) {
  if (value.kind === "name") return value.name;
  return value.kind === "solid" ? value.color : value.gradient;
}

// src/components/rich-text-editor/table-style.ts
var TABLE_NODE = "table";
var TABLE_CELL_NODE = "tableCell";
var TABLE_HEADER_NODE = "tableHeader";
var CELL_NODES = [TABLE_CELL_NODE, TABLE_HEADER_NODE];
var TABLE_TREATMENT_ATTR = "data-treatment";
var CELL_ALIGN_ATTR = "data-valign";
var CELL_CLASS = "jz-cell";
function readTableTreatment(attrs) {
  const raw = attrs.treatment ?? attrs[TABLE_TREATMENT_ATTR];
  return raw === "striped" || raw === "plain" ? raw : "grid";
}
function parseTableTreatment(raw) {
  const treatment = readTableTreatment({ treatment: raw });
  return treatment === "grid" ? null : treatment;
}
function readCellAlign(attrs) {
  const raw = attrs.valign ?? attrs[CELL_ALIGN_ATTR];
  return raw === "middle" || raw === "bottom" ? raw : "top";
}
function parseCellAlign(raw) {
  const align2 = readCellAlign({ valign: raw });
  return align2 === "top" ? null : align2;
}
function parseCellFill(element) {
  return readProseValue(element, CELL_CLASS);
}
var COLUMN_WIDTH_PX = { narrow: 120, wide: 320 };
function readColumnWidth(colwidth) {
  if (colwidth === null || colwidth === void 0) return "auto";
  if (!Array.isArray(colwidth) || colwidth.length === 0) return "auto";
  const first = Number(colwidth[0]);
  if (!Number.isFinite(first) || first <= 0) return "auto";
  for (const step of ["narrow", "wide"]) if (COLUMN_WIDTH_PX[step] === first) return step;
  return null;
}
function findAncestorIn(state, names) {
  const { $anchor } = state.selection;
  for (let depth = $anchor.depth; depth > 0; depth--) {
    const node = $anchor.node(depth);
    if (names.includes(node.type.name)) return { pos: $anchor.before(depth), node, depth };
  }
  return null;
}
function findAncestor(editor, names) {
  return editor.isDestroyed ? null : findAncestorIn(editor.state, names);
}
function readTableStyle(editor) {
  const table = findAncestor(editor, [TABLE_NODE]);
  if (!table) return null;
  const cell = findAncestor(editor, CELL_NODES);
  return {
    treatment: readTableTreatment(table.node.attrs),
    inCell: cell !== null,
    align: cell ? readCellAlign(cell.node.attrs) : null,
    fill: cell ? cell.node.attrs.background ?? null : null,
    width: cell ? readColumnWidth(cell.node.attrs.colwidth) : null,
    simple: isSimpleTable(table.node)
  };
}
function tableStyleEqual(a, b) {
  if (a === null || b === null) return a === b;
  return a.treatment === b.treatment && a.inCell === b.inCell && a.align === b.align && a.width === b.width && a.simple === b.simple && sameProseColor(a.fill, b.fill);
}
function isSimpleTable(table) {
  for (let rowIndex = 0; rowIndex < table.childCount; rowIndex++) {
    const row = table.child(rowIndex);
    for (let cellIndex = 0; cellIndex < row.childCount; cellIndex++) {
      const { colspan, rowspan } = row.child(cellIndex).attrs;
      if (Number(colspan) > 1 || Number(rowspan) > 1) return false;
    }
  }
  return true;
}
function applyTableTreatment(editor, treatment) {
  editor.commands.updateAttributes(TABLE_NODE, { treatment: treatment === "grid" ? null : treatment });
}
function applyCellAlign(editor, align2) {
  editor.commands.setCellAttribute("valign", align2 === "top" ? null : align2);
}
function applyCellFill(editor, value) {
  editor.commands.setCellAttribute("background", value);
}
function applyColumnWidth(editor, width) {
  return editor.commands.command(({ tr, state, dispatch }) => {
    const table = findAncestorIn(state, [TABLE_NODE]);
    const cell = findAncestorIn(state, CELL_NODES);
    if (!table || !cell || !isSimpleTable(table.node)) return false;
    if (!dispatch) return true;
    const column = state.selection.$anchor.index(cell.depth - 1);
    const value = width === "auto" ? null : [COLUMN_WIDTH_PX[width]];
    let rowPos = table.pos + 1;
    for (let rowIndex = 0; rowIndex < table.node.childCount; rowIndex++) {
      const row = table.node.child(rowIndex);
      let cellPos = rowPos + 1;
      for (let cellIndex = 0; cellIndex < row.childCount; cellIndex++) {
        const node = row.child(cellIndex);
        if (cellIndex === column) tr.setNodeMarkup(cellPos, void 0, { ...node.attrs, colwidth: value });
        cellPos += node.nodeSize;
      }
      rowPos += row.nodeSize;
    }
    return true;
  });
}
var TableStyleAttributes = Extension.create({
  name: "tableStyle",
  addGlobalAttributes() {
    return [
      {
        types: [TABLE_NODE],
        attributes: {
          treatment: {
            default: null,
            // Normalised on the way IN, never stored verbatim: a document from another tool cannot
            // smuggle a `data-treatment="zebra"` the stylesheet has no rule for.
            parseHTML: (element) => parseTableTreatment(element.getAttribute(TABLE_TREATMENT_ATTR)),
            renderHTML: (attributes) => attributes.treatment ? { [TABLE_TREATMENT_ATTR]: attributes.treatment } : {}
          }
        }
      },
      {
        types: [...CELL_NODES],
        attributes: {
          valign: {
            default: null,
            parseHTML: (element) => parseCellAlign(element.getAttribute(CELL_ALIGN_ATTR)),
            renderHTML: (attributes) => attributes.valign ? { [CELL_ALIGN_ATTR]: attributes.valign } : {}
          },
          background: {
            default: null,
            parseHTML: (element) => parseCellFill(element),
            // The class-and-style pair `color.ts` already writes for a coloured run, on a `<td>`.
            // Sharing the serializer is what keeps ONE spelling of a stored colour in the document.
            renderHTML: (attributes) => attributes.background ? proseValueAttributes(attributes.background, CELL_CLASS) : {}
          }
        }
      }
    ];
  }
});
var TABLE_STYLE_AXES = [
  {
    key: "treatment",
    label: "tableTreatment",
    read: (reading) => reading.treatment,
    // The table always has a treatment, so this axis is never unavailable — the caret being anywhere
    // in the table is the whole precondition, and there is no reading without that.
    available: () => true,
    members: [
      // The glyphs draw the OUTCOME rather than naming it: a full grid, banded rows, and a single
      // rule. `TableRowsSplit` is the one Lucide mark that shows a table reduced to one horizontal
      // rule, which is exactly what `plain` paints.
      { value: "grid", label: "tableTreatmentGrid", icon: TableIcon, apply: (e) => applyTableTreatment(e, "grid") },
      { value: "striped", label: "tableTreatmentStriped", icon: Rows3Icon, apply: (e) => applyTableTreatment(e, "striped") },
      { value: "plain", label: "tableTreatmentPlain", icon: TableRowsSplitIcon, apply: (e) => applyTableTreatment(e, "plain") }
    ]
  },
  {
    key: "cellAlign",
    label: "tableCellAlign",
    read: (reading) => reading.align,
    available: (reading) => reading.inCell,
    members: [
      { value: "top", label: "tableAlignTop", icon: AlignVerticalJustifyStartIcon, apply: (e) => applyCellAlign(e, "top") },
      { value: "middle", label: "tableAlignMiddle", icon: AlignVerticalJustifyCenterIcon, apply: (e) => applyCellAlign(e, "middle") },
      { value: "bottom", label: "tableAlignBottom", icon: AlignVerticalJustifyEndIcon, apply: (e) => applyCellAlign(e, "bottom") }
    ]
  },
  {
    key: "columnWidth",
    label: "tableColumnWidth",
    read: (reading) => reading.width,
    // The one axis with a real unavailable state — see {@link applyColumnWidth} and the file header.
    available: (reading) => reading.inCell && reading.simple,
    members: [
      { value: "auto", label: "tableWidthAuto", icon: MoveHorizontalIcon, apply: (e) => void applyColumnWidth(e, "auto") },
      { value: "narrow", label: "tableWidthNarrow", icon: ChevronsRightLeftIcon, apply: (e) => void applyColumnWidth(e, "narrow") },
      { value: "wide", label: "tableWidthWide", icon: ChevronsLeftRightIcon, apply: (e) => void applyColumnWidth(e, "wide") }
    ]
  }
];
var ProseTableView = class extends TableView {
  update(node) {
    if (!node.sameMarkup(this.node)) return false;
    return super.update(node);
  }
};

// src/components/rich-text-editor/table-move.ts
function readContext(state) {
  const { $anchor } = state.selection;
  for (let depth = $anchor.depth; depth > 0; depth--) {
    if (!CELL_NODES.includes($anchor.node(depth).type.name)) continue;
    const tableDepth = depth - 2;
    if (tableDepth < 1) return null;
    const table = $anchor.node(tableDepth);
    if (table.type.name !== TABLE_NODE || !isSimpleTable(table)) return null;
    return { pos: $anchor.before(tableDepth), table, row: $anchor.index(tableDepth), column: $anchor.index(depth - 1) };
  }
  return null;
}
function inBounds(index, count) {
  return index >= 0 && index < count;
}
function cellStart(rows, tablePos, row, column) {
  let pos = tablePos + 1;
  for (let index = 0; index < row; index++) pos += rows[index].nodeSize;
  pos += 1;
  const target = rows[row];
  for (let index = 0; index < column && index < target.childCount; index++) pos += target.child(index).nodeSize;
  return pos + 1;
}
function swapped(items, a, b) {
  const next = [...items];
  const first = next[a];
  next[a] = next[b];
  next[b] = first;
  return next;
}
function rowsOf(table) {
  const rows = [];
  for (let index = 0; index < table.childCount; index++) rows.push(table.child(index));
  return rows;
}
function cellsOf(row) {
  const cells = [];
  for (let index = 0; index < row.childCount; index++) cells.push(row.child(index));
  return cells;
}
function moveRow(editor, delta) {
  return runMove(editor, delta, "row");
}
function moveColumn(editor, delta) {
  return runMove(editor, delta, "column");
}
function canMoveRow(editor, delta) {
  if (editor.isDestroyed) return false;
  const context = readContext(editor.state);
  return context !== null && inBounds(context.row + delta, context.table.childCount);
}
function canMoveColumn(editor, delta) {
  if (editor.isDestroyed) return false;
  const context = readContext(editor.state);
  if (context === null) return false;
  const columns = context.table.firstChild?.childCount ?? 0;
  return inBounds(context.column + delta, columns);
}
function runMove(editor, delta, axis) {
  return editor.commands.command(({ tr, state, dispatch }) => {
    const context = readContext(state);
    if (context === null) return false;
    const { pos, table, row, column } = context;
    const isRow = axis === "row";
    const from = isRow ? row : column;
    const to = from + delta;
    const count = isRow ? table.childCount : table.firstChild?.childCount ?? 0;
    if (!inBounds(to, count)) return false;
    if (!dispatch) return true;
    const rows = isRow ? swapped(rowsOf(table), from, to) : (
      // Every row swaps the SAME pair of indices — that is what a column move is, and it is only
      // expressible because the table is simple.
      rowsOf(table).map((source) => source.type.create(source.attrs, swapped(cellsOf(source), from, to)))
    );
    tr.replaceWith(pos, pos + table.nodeSize, table.type.create(table.attrs, rows));
    const caret = cellStart(rows, pos, isRow ? to : row, isRow ? column : to);
    tr.setSelection(TextSelection.near(tr.doc.resolve(caret)));
    return true;
  });
}

// src/components/rich-text-editor/table.ts
function tableShape(editor) {
  const found = findTable(editor);
  if (!found) return null;
  const { node } = found;
  let columns = 0;
  for (let rowIndex = 0; rowIndex < node.childCount; rowIndex++) {
    const row = node.child(rowIndex);
    let width = 0;
    for (let cellIndex = 0; cellIndex < row.childCount; cellIndex++) {
      const span = Number(row.child(cellIndex).attrs.colspan);
      width += Number.isFinite(span) && span > 0 ? span : 1;
    }
    columns = Math.max(columns, width);
  }
  return { rows: node.childCount, columns };
}
function selectedTable(editor) {
  return findTable(editor)?.pos ?? null;
}
function findTable(editor) {
  if (editor.isDestroyed) return null;
  const { $anchor } = editor.state.selection;
  for (let depth = $anchor.depth; depth > 0; depth--) {
    const node = $anchor.node(depth);
    if (node.type.name === "table") return { pos: $anchor.before(depth), node };
  }
  return null;
}
var TABLE_OPS = [
  // Lucide's `between-*` family names the direction the new thing ENTERS from, not the axis of what is
  // already there: `between-vertical-start` is two side-by-side columns with a chevron pointing DOWN
  // into the space above them, i.e. a row inserted at the top. Read off the glyph geometry
  // (`lucide-react/dist/esm/icons/*.mjs`), not off the name, because the name reads backwards.
  {
    key: "addRowBefore",
    label: "tableAddRowBefore",
    icon: BetweenVerticalStartIcon,
    group: "insert",
    run: (e) => void e.commands.addRowBefore(),
    can: (e) => e.can().addRowBefore()
  },
  {
    key: "addRowAfter",
    label: "tableAddRowAfter",
    icon: BetweenVerticalEndIcon,
    group: "insert",
    run: (e) => void e.commands.addRowAfter(),
    can: (e) => e.can().addRowAfter()
  },
  {
    key: "addColumnBefore",
    label: "tableAddColumnBefore",
    icon: BetweenHorizontalStartIcon,
    group: "insert",
    run: (e) => void e.commands.addColumnBefore(),
    can: (e) => e.can().addColumnBefore()
  },
  {
    key: "addColumnAfter",
    label: "tableAddColumnAfter",
    icon: BetweenHorizontalEndIcon,
    group: "insert",
    run: (e) => void e.commands.addColumnAfter(),
    can: (e) => e.can().addColumnAfter()
  },
  // The `> 1` clauses are the correction to `can()` — deleting the last row or column is refused by
  // the engine, silently, so the button must say so. "Delete the whole thing" already has its own
  // button in the last group.
  {
    key: "deleteRow",
    label: "tableDeleteRow",
    icon: Rows3Icon,
    group: "delete",
    destructive: true,
    run: (e) => void e.commands.deleteRow(),
    can: (e) => e.can().deleteRow() && (tableShape(e)?.rows ?? 0) > 1
  },
  {
    key: "deleteColumn",
    label: "tableDeleteColumn",
    icon: Columns3Icon,
    group: "delete",
    destructive: true,
    run: (e) => void e.commands.deleteColumn(),
    can: (e) => e.can().deleteColumn() && (tableShape(e)?.columns ?? 0) > 1
  },
  /**
   * **Reordering — the one axis prosemirror-tables does not ship a command for.**
   *
   * Add, delete, merge, split and the header toggles are all one call into the package; changing the
   * ORDER of what is already there is not offered at all, so before these four the only way to move a
   * row up was to add one above it, retype it, and delete the original. `table-move.ts` writes the
   * transform; its `can` half is what greys the first row's "up" instead of leaving it live and
   * inert, and it also refuses a table carrying a merged cell (the reasoning is in that file).
   *
   * Plain arrows rather than a `move-*` mark: the label already says what is moving, so the glyph only
   * has to say which WAY — and Lucide's `MoveVertical`/`MoveHorizontal` are double-headed, i.e. they
   * say "this axis" where the row needs "this direction".
   */
  {
    key: "moveRowUp",
    label: "tableMoveRowUp",
    icon: ArrowUpIcon,
    group: "move",
    run: (e) => void moveRow(e, -1),
    can: (e) => canMoveRow(e, -1)
  },
  {
    key: "moveRowDown",
    label: "tableMoveRowDown",
    icon: ArrowDownIcon,
    group: "move",
    run: (e) => void moveRow(e, 1),
    can: (e) => canMoveRow(e, 1)
  },
  {
    key: "moveColumnLeft",
    label: "tableMoveColumnLeft",
    icon: ArrowLeftIcon,
    group: "move",
    run: (e) => void moveColumn(e, -1),
    can: (e) => canMoveColumn(e, -1)
  },
  {
    key: "moveColumnRight",
    label: "tableMoveColumnRight",
    icon: ArrowRightIcon,
    group: "move",
    run: (e) => void moveColumn(e, 1),
    can: (e) => canMoveColumn(e, 1)
  },
  {
    key: "mergeCells",
    label: "tableMergeCells",
    icon: TableCellsMergeIcon,
    group: "cell",
    run: (e) => void e.commands.mergeCells(),
    can: (e) => e.can().mergeCells()
  },
  {
    key: "splitCell",
    label: "tableSplitCell",
    icon: TableCellsSplitIcon,
    group: "cell",
    run: (e) => void e.commands.splitCell(),
    can: (e) => e.can().splitCell()
  },
  {
    key: "toggleHeaderRow",
    label: "tableToggleHeaderRow",
    icon: PanelTopIcon,
    group: "header",
    run: (e) => void e.commands.toggleHeaderRow(),
    can: (e) => e.can().toggleHeaderRow()
  },
  {
    key: "toggleHeaderColumn",
    label: "tableToggleHeaderColumn",
    icon: PanelLeftIcon,
    group: "header",
    run: (e) => void e.commands.toggleHeaderColumn(),
    can: (e) => e.can().toggleHeaderColumn()
  },
  {
    key: "deleteTable",
    label: "tableDelete",
    icon: Trash2Icon,
    group: "table",
    destructive: true,
    run: (e) => void e.commands.deleteTable(),
    can: (e) => e.can().deleteTable(),
    closes: true
  }
];
var GROUP_META = {
  // Plus / minus rather than a table-with-a-row glyph: at 16px the four `between-*` marks the OPS wear
  // are only distinguishable from each other, not from a distance, and the group trigger has to read
  // as "add something" / "remove something" at a glance. The colour carries the rest — the delete
  // group is all-destructive, so its trigger is red (see `destructive` above).
  insert: { label: "tableGroupInsert", icon: PlusIcon },
  delete: { label: "tableGroupDelete", icon: MinusIcon },
  // The four-way `Move` mark, which is the one glyph that says "reorder" without naming an axis — the
  // members below it each carry their own direction.
  move: { label: "tableGroupMove", icon: MoveIcon },
  cell: { label: "tableGroupCells", icon: TableCellsMergeIcon },
  header: { label: "tableGroupHeader", icon: PanelTopIcon }
};
var TABLE_MENU_GROUPS = (() => {
  const groups = [];
  for (const op of TABLE_OPS) {
    if (op.group === "table") continue;
    const last = groups.at(-1);
    if (last && last.group === op.group) last.ops.push(op);
    else groups.push({ group: op.group, ops: [op] });
  }
  return groups.map(({ group, ops }) => ({ group, ...GROUP_META[group], destructive: ops.every((op) => op.destructive === true), ops }));
})();
var TABLE_STANDALONE_OPS = TABLE_OPS.filter((op) => op.group === "table");
function readTableFlags(editor) {
  const next = { inTable: editor.isActive("table") };
  for (const op of TABLE_OPS) next[op.key] = op.can(editor);
  return next;
}
function tableFlagsEqual(a, b) {
  if (a === null || b === null) return a === b;
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  for (const key of keys) if (a[key] !== b[key]) return false;
  return true;
}
function tableOpItems(ops, flags, labels, run) {
  return ops.map((op) => ({
    id: op.key,
    label: labels[op.label],
    // The op's own fixed mark, not a caller slot — but it still travels through the row's `leading`,
    // which is the ONE wrapper a leading node is placed by (AGENTS §4 · Slots).
    leading: /* @__PURE__ */ jsx(op.icon, { "aria-hidden": true }),
    // The same fact the strip paints, read from the same table rather than re-decided here.
    variant: op.destructive === true ? "destructive" : void 0,
    disabled: !(flags?.[op.key] ?? true),
    // See the file header: an op leaves the menu open unless it is the one that ends the table.
    closeOnClick: op.closes === true,
    onClick: () => run(op)
  }));
}
function tableStyleItems(editor, reading, labels, onOpenCellColor) {
  const items = [];
  if (onOpenCellColor) {
    items.push(
      {
        id: "cellFill",
        label: labels.tableCellFill,
        leading: /* @__PURE__ */ jsx(PaletteIcon, { "aria-hidden": true }),
        // A cell must be under the caret for there to be anything to fill.
        disabled: !(reading?.inCell ?? true),
        closeOnClick: true,
        onClick: onOpenCellColor
      },
      { separator: true }
    );
  }
  for (const axis of TABLE_STYLE_AXES) {
    const available = reading === null || axis.available(reading);
    items.push({
      type: "radio",
      id: axis.key,
      label: labels[axis.label],
      // Controlled, never `defaultValue`: the answer lives in the document, so a menu opened twice on
      // two different cells must show two different ticks. An uncontrolled cluster would show the
      // first cell's answer for the rest of the session.
      //
      // `undefined` when the axis reads a value that is none of its members — a pasted column at some
      // arbitrary pixel width — which renders the cluster with nothing ticked rather than ticking
      // `auto` for a column that is plainly not auto.
      value: reading === null ? void 0 : axis.read(reading) ?? void 0,
      options: axis.members.map((member) => ({
        value: member.value,
        label: labels[member.label],
        leading: /* @__PURE__ */ jsx(member.icon, { "aria-hidden": true }),
        disabled: !available
      })),
      // The MEMBER owns its command (AGENTS §4), so nothing here narrows the value back down — the
      // lookup is the whole of the dispatch.
      onValueChange: (value) => axis.members.find((member) => member.value === value)?.apply(editor)
    });
  }
  return items;
}
function tableMenuItems(flags, labels, run, style) {
  const groups = TABLE_MENU_GROUPS.map((spec) => ({
    id: spec.group,
    label: labels[spec.label],
    leading: /* @__PURE__ */ jsx(spec.icon, { "aria-hidden": true }),
    items: tableOpItems(spec.ops, flags, labels, run),
    // A group is unreachable only when every op behind it is — a submenu that opens onto four dead
    // rows is worse than a dead trigger, and this is derived rather than declared for the same reason
    // the group's own destructive tone is.
    disabled: spec.ops.every((op) => !(flags?.[op.key] ?? true))
  }));
  if (style)
    groups.push({
      id: "style",
      label: labels.tableGroupStyle,
      leading: /* @__PURE__ */ jsx(PaintbrushIcon, { "aria-hidden": true }),
      items: tableStyleItems(style.editor, style.reading, labels, style.onOpenCellColor)
    });
  const standalone = tableOpItems(TABLE_STANDALONE_OPS, flags, labels, run);
  return standalone.length > 0 ? [...groups, { separator: true }, ...standalone] : groups;
}
function useTableOpFlags(editor) {
  return useEditorState({
    editor,
    selector: ({ editor: instance }) => instance ? readTableFlags(instance) : null,
    equalityFn: tableFlagsEqual
  });
}
function useTableStyle(editor) {
  return useEditorState({
    editor,
    selector: ({ editor: instance }) => instance ? readTableStyle(instance) : null,
    equalityFn: tableStyleEqual
  });
}
function TableMenu({ editor, labels, size, trigger, items, open, onOpenChange, onOpenCellColor }) {
  const flags = useTableOpFlags(editor);
  const style = useTableStyle(editor);
  const run = React23.useCallback(
    (op) => {
      op.run(editor);
      if (op.closes && !editor.isDestroyed) editor.commands.focus();
    },
    [editor]
  );
  return /* @__PURE__ */ jsx(
    DropdownMenu,
    {
      items: items ? items(flags, labels, run) : tableMenuItems(flags, labels, run, { editor, reading: style, onOpenCellColor }),
      trigger,
      size,
      side: "bottom",
      align: "start",
      modal: false,
      open,
      onOpenChange
    }
  );
}

// src/components/rich-text-editor/image.ts
var IMAGE_NODE = "image";
var IMAGE_ALIGN_ATTR = "data-align";
var IMAGE_WIDTH_ATTR = "data-width";
var IMAGE_WIDTH_MIN = 20;
var IMAGE_WIDTH_MAX = 100;
var IMAGE_WIDTH_STEP = 5;
Array.from(
  { length: (IMAGE_WIDTH_MAX - IMAGE_WIDTH_MIN) / IMAGE_WIDTH_STEP + 1 },
  (_unused, index) => IMAGE_WIDTH_MIN + index * IMAGE_WIDTH_STEP
);
function snapImageWidth(percent, floor = IMAGE_WIDTH_MIN) {
  if (!Number.isFinite(percent)) return IMAGE_WIDTH_MAX;
  const snapped = snapToStep(percent, IMAGE_WIDTH_STEP);
  return Math.min(Math.max(snapped, floor), IMAGE_WIDTH_MAX);
}
function imageWidthFloor(naturalPercent) {
  if (!Number.isFinite(naturalPercent) || naturalPercent <= 0) return IMAGE_WIDTH_MIN;
  return Math.max(Math.min(IMAGE_WIDTH_MIN, snapToStep(naturalPercent, IMAGE_WIDTH_STEP)), IMAGE_WIDTH_STEP);
}
function readImageAlign(attrs) {
  const raw = attrs.align ?? attrs[IMAGE_ALIGN_ATTR];
  return raw === "center" || raw === "right" ? raw : "left";
}
function readImageWidth(attrs) {
  const raw = attrs.width ?? attrs[IMAGE_WIDTH_ATTR];
  if (typeof raw !== "string" && typeof raw !== "number") return null;
  if (raw === "") return null;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return null;
  return snapImageWidth(parsed);
}
function parseImageAlign(raw) {
  const align2 = readImageAlign({ align: raw });
  return align2 === "left" ? null : align2;
}
function parseImageWidth(raw) {
  return readImageWidth({ width: raw });
}
function selectedImage(editor) {
  const { selection } = editor.state;
  if (!(selection instanceof NodeSelection)) return void 0;
  const { node } = selection;
  if (node.type.name !== IMAGE_NODE) return void 0;
  const attrs = node.attrs;
  return { pos: selection.from, node, align: readImageAlign(attrs), width: readImageWidth(attrs) };
}
function resizeEdges(align2) {
  if (align2 === "center") return ["left", "right"];
  return align2 === "right" ? ["left"] : ["right"];
}
function widthFromDrag(options) {
  const { startWidth, dx, hostWidth, align: align2, edge, floor } = options;
  if (hostWidth <= 0) return snapImageWidth(startWidth, floor);
  const direction = edge === "right" ? 1 : -1;
  const reach = align2 === "center" ? 2 : 1;
  return snapImageWidth(startWidth + dx * direction * reach / hostWidth * 100, floor);
}
function stepImageWidth(width, direction, floor) {
  return snapImageWidth(snapImageWidth(width, floor) + direction * IMAGE_WIDTH_STEP, floor);
}
function applyImageAlign(editor, align2) {
  editor.chain().focus().updateAttributes(IMAGE_NODE, { align: align2 === "left" ? null : align2 }).run();
}
function applyImageWidth(editor, width) {
  const value = width === null || width < IMAGE_WIDTH_MIN ? null : String(snapImageWidth(width));
  editor.chain().focus().updateAttributes(IMAGE_NODE, { width: value }).run();
}

// src/components/rich-text-editor/tools.ts
var PRESSABLE_KIND = { toggle: true, view: true, action: false, select: false, popover: false };
function isPressable(id) {
  return PRESSABLE_KIND[TOOL_REGISTRY[id].kind];
}
var SELECT_TOOL_SET = { blockType: true, codeLanguage: true };
var POPOVER_TOOL_SET = { link: true, image: true, table: true, textColor: true, highlight: true };
var VIEW_TOOL_SET = { fullscreen: true };
var SELECT_TOOLS = new Set(Object.keys(SELECT_TOOL_SET));
var POPOVER_TOOLS = new Set(Object.keys(POPOVER_TOOL_SET));
var VIEW_TOOLS = new Set(Object.keys(VIEW_TOOL_SET));
function isSelectTool(id) {
  return SELECT_TOOLS.has(id);
}
function isViewTool(id) {
  return VIEW_TOOLS.has(id);
}
function isPopoverTool(id) {
  return POPOVER_TOOLS.has(id);
}
var chain = (editor) => editor.chain().focus();
var itemType = (editor) => editor.isActive("taskItem") ? "taskItem" : "listItem";
function clearFormatting(editor) {
  const { selection } = editor.state;
  if (!selection.empty) {
    chain(editor).unsetAllMarks().clearNodes().run();
    return;
  }
  const { $from } = selection;
  const offset = $from.pos - $from.start();
  chain(editor).setTextSelection({ from: $from.start(), to: $from.end() }).unsetAllMarks().clearNodes().command(({ tr, commands }) => {
    const $caret = tr.selection.$from;
    return commands.setTextSelection(Math.min($caret.start() + offset, $caret.end()));
  }).run();
}
function activeAlignment(editor) {
  const image = selectedImage(editor);
  if (image) return image.align;
  if (editor.isActive({ textAlign: "center" })) return "center";
  if (editor.isActive({ textAlign: "right" })) return "right";
  if (editor.isActive({ textAlign: "justify" })) return "justify";
  return "left";
}
function align(editor, to) {
  if (selectedImage(editor)) {
    applyImageAlign(editor, to);
    return;
  }
  if (to === "left") chain(editor).unsetTextAlign().run();
  else chain(editor).setTextAlign(to).run();
}
var TOOL_REGISTRY = {
  bold: {
    icon: BoldIcon,
    label: "bold",
    shortcut: "Mod+B",
    requires: ["bold"],
    kind: "toggle",
    run: (e) => chain(e).toggleBold().run(),
    isActive: (e) => e.isActive("bold")
  },
  italic: {
    icon: ItalicIcon,
    label: "italic",
    shortcut: "Mod+I",
    requires: ["italic"],
    kind: "toggle",
    run: (e) => chain(e).toggleItalic().run(),
    isActive: (e) => e.isActive("italic")
  },
  underline: {
    icon: UnderlineIcon,
    label: "underline",
    shortcut: "Mod+U",
    requires: ["underline"],
    kind: "toggle",
    run: (e) => chain(e).toggleUnderline().run(),
    isActive: (e) => e.isActive("underline")
  },
  strike: {
    icon: StrikethroughIcon,
    label: "strike",
    shortcut: "Mod+Shift+S",
    requires: ["strike"],
    kind: "toggle",
    run: (e) => chain(e).toggleStrike().run(),
    isActive: (e) => e.isActive("strike")
  },
  clearFormat: {
    icon: RemoveFormattingIcon,
    label: "clearFormat",
    requires: [],
    kind: "action",
    // BOTH halves, deliberately: `unsetAllMarks` drops bold/italic/link but leaves the block a
    // heading, and `clearNodes` drops the heading but leaves the marks. A "clear formatting" that
    // left one of the two behind would be the button people press twice and still not trust.
    //
    // **The link mark goes with the rest, and that is the decision** (owner, 2026-08-13). Tiptap's
    // Link declares no `clearable: false`, so `unsetAllMarks` already removes it; this comment
    // exists because Google Docs and Word both KEEP hyperlinks through their own "clear
    // formatting", so the opposite is what a reader is likely to assume. Here a link IS formatting:
    // the text stays, the href goes.
    run: clearFormatting,
    // An ACTION, not a state — it has no "on".
    isActive: () => false
  },
  blockType: {
    label: "blockType",
    requires: ["heading"],
    kind: "select",
    // Driven by the Select's own onChange, which calls `setBlockType` directly with the chosen
    // member. A `run` that toggled something would be a second, contradictory way to reach the same
    // state — so this one is deliberately inert and the Select owns it.
    run: () => {
    },
    isActive: () => false
  },
  bulletList: {
    icon: ListIcon,
    label: "bulletList",
    shortcut: "Mod+Shift+8",
    requires: ["bulletList", "listItem"],
    kind: "toggle",
    run: (e) => chain(e).toggleBulletList().run(),
    isActive: (e) => e.isActive("bulletList"),
    slash: { keywords: ["bullet", "unordered", "ul", "point"] }
  },
  orderedList: {
    icon: ListOrderedIcon,
    label: "orderedList",
    shortcut: "Mod+Shift+7",
    requires: ["orderedList", "listItem"],
    kind: "toggle",
    run: (e) => chain(e).toggleOrderedList().run(),
    isActive: (e) => e.isActive("orderedList"),
    slash: { keywords: ["numbered", "ordered", "ol", "number"] }
  },
  indent: {
    icon: IndentIncreaseIcon,
    label: "indent",
    requires: ["listItem"],
    kind: "action",
    // Indent in a ProseMirror document is list NESTING, not a margin — there is no indent property
    // to increment on a paragraph. So it sinks the list item, and is unavailable outside a list
    // rather than pretending to do something.
    run: (e) => chain(e).sinkListItem(itemType(e)).run(),
    isActive: () => false,
    isDisabled: (e) => !e.can().sinkListItem(itemType(e))
  },
  outdent: {
    icon: IndentDecreaseIcon,
    label: "outdent",
    requires: ["listItem"],
    kind: "action",
    run: (e) => chain(e).liftListItem(itemType(e)).run(),
    isActive: () => false,
    isDisabled: (e) => !e.can().liftListItem(itemType(e))
  },
  link: {
    icon: LinkIcon,
    label: "link",
    shortcut: "Mod+K",
    requires: ["link"],
    kind: "popover",
    // Opening the popover is the Toolbar's job (it owns the trigger and the saved range), so `run` is
    // inert for the same reason `blockType`'s is.
    run: () => {
    },
    isActive: (e) => e.isActive("link")
  },
  undo: {
    icon: Undo2Icon,
    label: "undo",
    shortcut: "Mod+Z",
    requires: ["undoRedo"],
    kind: "action",
    run: (e) => chain(e).undo().run(),
    isActive: () => false,
    isDisabled: (e) => !e.can().undo()
  },
  redo: {
    icon: Redo2Icon,
    label: "redo",
    shortcut: "Mod+Shift+Z",
    requires: ["undoRedo"],
    kind: "action",
    run: (e) => chain(e).redo().run(),
    isActive: () => false,
    isDisabled: (e) => !e.can().redo()
  },
  /* ---------------------------------------------------------------- phase 3 · Tier 2 */
  blockquote: {
    icon: QuoteIcon,
    label: "blockquote",
    shortcut: "Mod+Shift+B",
    requires: ["blockquote"],
    kind: "toggle",
    run: (e) => chain(e).toggleBlockquote().run(),
    isActive: (e) => e.isActive("blockquote"),
    slash: { keywords: ["quote", "citation", "blockquote"] }
  },
  hr: {
    icon: MinusIcon,
    label: "hr",
    requires: ["horizontalRule"],
    kind: "action",
    // A rule has no text position of its own, so the caret lands on the gapcursor beside it —
    // which is why `prose.ts` has to PAINT `.ProseMirror-gapcursor`. Without that paint this tool
    // reads as "inserts a line and loses the cursor".
    run: (e) => chain(e).setHorizontalRule().run(),
    isActive: () => false,
    slash: { keywords: ["divider", "rule", "separator", "line", "hr"] }
  },
  code: {
    icon: CodeIcon,
    label: "code",
    shortcut: "Mod+E",
    requires: ["code"],
    kind: "toggle",
    run: (e) => chain(e).toggleCode().run(),
    isActive: (e) => e.isActive("code")
  },
  codeBlock: {
    icon: SquareCodeIcon,
    label: "codeBlock",
    shortcut: "Mod+Alt+C",
    requires: ["codeBlock"],
    kind: "toggle",
    run: (e) => chain(e).toggleCodeBlock().run(),
    isActive: (e) => e.isActive("codeBlock"),
    slash: { keywords: ["code", "snippet", "pre", "monospace"] }
  },
  codeLanguage: {
    label: "codeLanguage",
    requires: ["codeBlock"],
    kind: "select",
    // The Select owns it, same as `blockType` — see that member.
    run: () => {
    },
    isActive: () => false,
    // The one tool whose availability is a QUESTION rather than a capability: a language picker
    // outside a code block has no node to write the attribute onto. Painted through `data-disabled`
    // by the toolbar, never the `disabled:` variant, which Base UI's toolbar button never emits.
    isDisabled: (e) => !e.isActive("codeBlock")
  },
  taskList: {
    icon: ListTodoIcon,
    label: "taskList",
    shortcut: "Mod+Shift+9",
    requires: ["taskList", "taskItem"],
    kind: "toggle",
    run: (e) => chain(e).toggleTaskList().run(),
    isActive: (e) => e.isActive("taskList"),
    slash: { keywords: ["todo", "task", "checkbox", "checklist"] }
  },
  // Four members of ONE question, so exactly one is active at a time and the preset groups them
  // together — see {@link activeAlignment} for why "exactly one" needs a helper rather than four
  // independent `isActive` reads.
  alignLeft: {
    icon: AlignLeftIcon,
    label: "alignLeft",
    shortcut: "Mod+Shift+L",
    requires: ["textAlign"],
    kind: "toggle",
    // **UNSETS rather than setting `left`.** `TextAlign`'s `renderHTML` writes the style attribute
    // whenever the value is truthy, so `setTextAlign("left")` would stamp `style="text-align: left"`
    // onto a block that was already rendering left — bloat in every saved document, and a `value`
    // that changed without the text changing. Left is the resting state; returning to it is a reset.
    run: (e) => align(e, "left"),
    isActive: (e) => activeAlignment(e) === "left"
  },
  alignCenter: {
    icon: AlignCenterIcon,
    label: "alignCenter",
    shortcut: "Mod+Shift+E",
    requires: ["textAlign"],
    kind: "toggle",
    run: (e) => align(e, "center"),
    isActive: (e) => activeAlignment(e) === "center"
  },
  alignRight: {
    icon: AlignRightIcon,
    label: "alignRight",
    shortcut: "Mod+Shift+R",
    requires: ["textAlign"],
    kind: "toggle",
    run: (e) => align(e, "right"),
    isActive: (e) => activeAlignment(e) === "right"
  },
  alignJustify: {
    icon: AlignJustifyIcon,
    label: "alignJustify",
    shortcut: "Mod+Shift+J",
    requires: ["textAlign"],
    kind: "toggle",
    run: (e) => chain(e).setTextAlign("justify").run(),
    isActive: (e) => activeAlignment(e) === "justify",
    // The one member of the question a picture has no answer to: justification distributes the space
    // BETWEEN a line's words, and an image has neither. Disabled rather than silently no-op, because a
    // button that runs and does nothing is the failure AGENTS §4 singles out as worse than an error.
    isDisabled: (e) => selectedImage(e) !== void 0
  },
  // **The exclusivity is enforced HERE because the schema does not enforce it.** Neither mark
  // declares `excludes` upstream (checked at 3.30.1), so without the unset a character could carry
  // both and render as a superscript inside a subscript. Unsetting the sibling first is also why
  // these are toggles rather than one three-member question: "neither" is the resting state, and the
  // user reaches it by pressing the lit button again.
  superscript: {
    icon: SuperscriptIcon,
    label: "superscript",
    shortcut: "Mod+.",
    requires: ["superscript"],
    kind: "toggle",
    run: (e) => chain(e).unsetSubscript().toggleSuperscript().run(),
    isActive: (e) => e.isActive("superscript")
  },
  subscript: {
    icon: SubscriptIcon,
    label: "subscript",
    shortcut: "Mod+,",
    requires: ["subscript"],
    kind: "toggle",
    run: (e) => chain(e).unsetSuperscript().toggleSubscript().run(),
    isActive: (e) => e.isActive("subscript")
  },
  image: {
    icon: ImageIcon,
    label: "image",
    requires: ["image"],
    kind: "popover",
    // Inert for the same reason `link`'s is: the surface is opened by the host, which owns both the
    // open state and the saved range.
    run: () => {
    },
    isActive: (e) => e.isActive("image"),
    slash: { keywords: ["picture", "photo", "img", "media"] }
  },
  table: {
    icon: TableIcon,
    label: "table",
    requires: ["table"],
    kind: "popover",
    run: () => {
    },
    // Not decoration: the popover's CONTENT switches on this — an insert grid outside a table, the
    // op list inside one. One tool rather than a dozen conditional buttons.
    isActive: (e) => e.isActive("table"),
    slash: { keywords: ["grid", "rows", "columns", "spreadsheet"] }
  },
  textColor: {
    // `Baseline` is the A-with-a-bar glyph every editor uses for this — Lucide's own name for it.
    // NOT `Palette`, which is what a picker that emits a VALUE would wear, and this one emits a name.
    icon: BaselineIcon,
    label: "textColor",
    requires: ["textColor"],
    kind: "popover",
    // Inert like every popover tool: the surface is opened by the host, which owns the open state and
    // the saved range.
    run: () => {
    },
    isActive: (e) => e.isActive("textColor")
    // **No `slash` entry, for both colour tools.** The slash menu inserts a BLOCK at an empty caret;
    // a colour applies to a run that is already there, so it would offer a command whose effect is
    // invisible at the moment it is reachable. Same reason `bold` has no entry.
  },
  highlight: {
    icon: HighlighterIcon,
    label: "highlight",
    requires: ["highlight"],
    kind: "popover",
    run: () => {
    },
    isActive: (e) => e.isActive("highlight")
  },
  /**
   * The one tool that formats nothing.
   *
   * `requires: []` is honest rather than lazy: full screen is a property of the BOX, so there is no
   * extension whose absence could make it a no-op — which is also why `warnMissingExtensions` has
   * nothing to say about it. `run` is inert and `isActive` answers `false` for the same reason
   * `link`'s do: the editor cannot know either answer. The host dispatches it through
   * {@link isViewTool} and supplies the on state from {@link RichTextViewState}.
   *
   * **No `slash` entry.** The slash menu inserts and converts BLOCKS — every row there changes the
   * document, and a row that resized the window instead would be the one command in the menu you
   * cannot undo with ⌘Z.
   */
  fullscreen: {
    icon: MaximizeIcon,
    iconActive: MinimizeIcon,
    label: "fullscreen",
    requires: [],
    kind: "view",
    run: () => {
    },
    isActive: () => false
  }
};
var BLOCK_TYPES = {
  paragraph: {
    label: "paragraph",
    icon: PilcrowIcon,
    apply: (e) => chain(e).setParagraph().run(),
    isActive: (e) => e.isActive("paragraph"),
    slash: { keywords: ["text", "body", "plain", "p"] }
  },
  heading1: {
    label: "heading1",
    icon: Heading1Icon,
    apply: (e) => chain(e).setHeading({ level: 1 }).run(),
    isActive: (e) => e.isActive("heading", { level: 1 }),
    slash: { keywords: ["h1", "title", "big"] }
  },
  heading2: {
    label: "heading2",
    icon: Heading2Icon,
    apply: (e) => chain(e).setHeading({ level: 2 }).run(),
    isActive: (e) => e.isActive("heading", { level: 2 }),
    slash: { keywords: ["h2", "subtitle", "section"] }
  },
  heading3: {
    label: "heading3",
    icon: Heading3Icon,
    apply: (e) => chain(e).setHeading({ level: 3 }).run(),
    isActive: (e) => e.isActive("heading", { level: 3 }),
    slash: { keywords: ["h3", "subsection"] }
  }
};
var BLOCK_TYPE_ORDER = ["paragraph", "heading1", "heading2", "heading3"];
var CODE_LANGUAGES = {
  // `null`, not `"plain"`: it is `CodeBlock`'s own attribute default, so choosing it produces a bare
  // `<pre><code>` rather than a `class="language-plain"` no renderer knows.
  plain: { attr: null },
  bash: { name: "Bash", attr: "bash" },
  css: { name: "CSS", attr: "css" },
  html: { name: "HTML", attr: "html" },
  javascript: { name: "JavaScript", attr: "javascript" },
  json: { name: "JSON", attr: "json" },
  markdown: { name: "Markdown", attr: "markdown" },
  python: { name: "Python", attr: "python" },
  sql: { name: "SQL", attr: "sql" },
  tsx: { name: "TSX", attr: "tsx" },
  typescript: { name: "TypeScript", attr: "typescript" }
};
var CODE_LANGUAGE_ORDER = [
  "plain",
  "bash",
  "css",
  "html",
  "javascript",
  "json",
  "markdown",
  "python",
  "sql",
  "tsx",
  "typescript"
];
function readCodeLanguage(editor) {
  const attr = editor.getAttributes("codeBlock").language;
  if (typeof attr !== "string") return "plain";
  return CODE_LANGUAGE_ORDER.find((key) => CODE_LANGUAGES[key].attr === attr) ?? "plain";
}
var TOOLBAR_PRESETS = {
  /** What a comment box needs and nothing more. */
  basic: [["bold", "italic", "underline"], ["bulletList", "orderedList"], ["link"]],
  /**
   * Everything Tier 1 + Tier 2 ships. Later phases extend this array; `basic` is deliberately frozen —
   * it is what a comment box needs, and a preset that grows every phase would eventually put a table
   * button in a comment box.
   *
   * Grouping is the argument the strip makes: text style · marks · scripts · alignment · lists ·
   * blocks · insertions · history. `codeLanguage` sits beside `codeBlock` because it is that tool's
   * second half, and it is inert (greyed) everywhere else.
   */
  full: [
    ["blockType"],
    ["bold", "italic", "underline", "strike", "code"],
    // Colour sits with the marks it composes with rather than with the insertions, and in its own
    // group because both members open a surface: a strip where a press sometimes formats and
    // sometimes opens a grid reads better when the two kinds are not interleaved.
    ["textColor", "highlight"],
    ["superscript", "subscript"],
    ["alignLeft", "alignCenter", "alignRight", "alignJustify"],
    ["bulletList", "orderedList", "taskList", "indent", "outdent"],
    ["blockquote", "codeBlock", "codeLanguage", "hr"],
    ["link", "image", "table", "clearFormat"],
    ["undo", "redo"],
    // Its own group, at the end, because it is the one button here that does not touch the document —
    // a view control interleaved with the formatting ones reads as a formatting one.
    ["fullscreen"]
  ]
};
function resolveToolbar(toolbar) {
  if (toolbar === "none") return [];
  if (toolbar === "basic") return TOOLBAR_PRESETS.basic;
  if (toolbar === "full") return TOOLBAR_PRESETS.full;
  return toolbar;
}
var EMPTY_SNAPSHOT = { active: {}, disabled: {}, blockType: "paragraph", codeLanguage: "plain" };
function readSnapshot(editor, tools) {
  const active = {};
  const disabled = {};
  for (const id of tools) {
    const spec = TOOL_REGISTRY[id];
    active[id] = spec.isActive(editor);
    disabled[id] = spec.isDisabled?.(editor) ?? false;
  }
  let blockType = "paragraph";
  for (const key of BLOCK_TYPE_ORDER) {
    if (BLOCK_TYPES[key].isActive(editor)) {
      blockType = key;
      break;
    }
  }
  return { active, disabled, blockType, codeLanguage: readCodeLanguage(editor) };
}
function snapshotsEqual(a, b) {
  if (a === null || b === null) return a === b;
  if (a.blockType !== b.blockType) return false;
  if (a.codeLanguage !== b.codeLanguage) return false;
  return flagsEqual(a.active, b.active) && flagsEqual(a.disabled, b.disabled);
}
function flagsEqual(a, b) {
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  for (const key of keys) if (a[key] !== b[key]) return false;
  return true;
}
var STRIP_SEAM = ruleEdge("line", "bottom");
var STRIP = {
  sm: "gap-0.5 px-2 py-1.5",
  md: "gap-0.5 px-2.5 py-2",
  lg: "gap-1 px-3 py-2"
};
var SURFACE = {
  band: cn("flex-wrap", STRIP_SEAM),
  bubble: "flex-nowrap"
};
var BUBBLE_GAP = { sm: "gap-0.5", md: "gap-0.5", lg: "gap-1" };
var SURFACE_SIZE = {
  band: STRIP,
  bubble: BUBBLE_GAP
};
var BUTTON = "inline-flex shrink-0 items-center justify-center rounded-md text-fg-quaternary transition-colors outline-none select-none hover:bg-ghost-hover hover:text-fg-quaternary_hover focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-focus-ring data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50 data-[disabled]:hover:bg-transparent data-[disabled]:hover:text-fg-quaternary";
var BUTTON_ON = "bg-brand-primary text-fg-brand-secondary hover:bg-brand-primary hover:text-fg-brand-secondary_hover";
var BUTTON_SIZE = {
  sm: "size-7",
  md: "size-8",
  lg: "size-9"
};
function ToolButtonFace({ id, size, labels, active, disabled, onRun, onClick, onMouseDown, ...rest }) {
  const spec = TOOL_REGISTRY[id];
  const Icon = (active ? spec.iconActive : void 0) ?? spec.icon;
  if (!Icon) return null;
  const name = labels[spec.label];
  const isToggle = isPressable(id);
  return /* @__PURE__ */ jsx(
    Toolbar.Button,
    {
      "aria-label": name,
      "aria-pressed": isToggle ? active : void 0,
      disabled,
      className: cn(BUTTON, BUTTON_SIZE[size], CONTROL_ICON[size], active && BUTTON_ON),
      onClick: (event) => {
        onRun?.(id, event.currentTarget);
        onClick?.(event);
      },
      onMouseDown: (event) => {
        preventFocusSteal.onMouseDown(event);
        onMouseDown?.(event);
      },
      ...rest,
      children: /* @__PURE__ */ jsx(Icon, { "aria-hidden": true })
    }
  );
}
function toolTooltip(id, labels) {
  const spec = TOOL_REGISTRY[id];
  const name = labels[spec.label];
  return spec.shortcut ? labels.shortcut({ name, keys: formatShortcut(spec.shortcut, isApplePlatform()) }) : name;
}
function ToolButton(props) {
  return /* @__PURE__ */ jsx(TooltipExport, { content: toolTooltip(props.id, props.labels), children: /* @__PURE__ */ jsx(ToolButtonFace, { ...props }) });
}
function TableMenuTrigger({
  editor,
  size,
  labels,
  disabled,
  onOpenCellColor
}) {
  return /* @__PURE__ */ jsx(
    TableMenu,
    {
      editor,
      labels,
      size,
      onOpenCellColor,
      trigger: /* @__PURE__ */ jsx(TooltipExport, { content: toolTooltip("table", labels), children: /* @__PURE__ */ jsx(ToolButtonFace, { id: "table", size, labels, active: true, disabled }) })
    }
  );
}
var APPLE_KEYS = { Mod: "\u2318", Shift: "\u21E7", Alt: "\u2325", Ctrl: "\u2303" };
var OTHER_KEYS = { Mod: "Ctrl" };
function formatShortcut(shortcut, isApple) {
  const table = isApple ? APPLE_KEYS : OTHER_KEYS;
  const parts = shortcut.split("+").map((part) => table[part] ?? part);
  return parts.join(isApple ? "" : "+");
}
function isApplePlatform() {
  if (typeof navigator === "undefined") return false;
  return /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
}
function ToolbarViewImpl(props) {
  const { editor, groups, size, labels, snapshot, disabled, surface = "band", ariaLabel, view, onOpenPopover, onOpenSurface, onToggleView } = props;
  const run = React23.useCallback(
    (id, element) => {
      if (isPopoverTool(id)) {
        onOpenPopover(id, element);
        return;
      }
      if (isViewTool(id)) {
        onToggleView?.(id);
        return;
      }
      TOOL_REGISTRY[id].run(editor);
    },
    [editor, onOpenPopover, onToggleView]
  );
  const setBlock = React23.useCallback(
    (next) => {
      BLOCK_TYPES[next].apply(editor);
    },
    [editor]
  );
  const setLanguage = React23.useCallback(
    (next) => {
      editor.chain().focus().updateAttributes("codeBlock", { language: CODE_LANGUAGES[next].attr }).run();
    },
    [editor]
  );
  const blockOptions = React23.useMemo(() => BLOCK_TYPE_ORDER.map((key) => ({ value: key, label: labels[BLOCK_TYPES[key].label] })), [labels]);
  const languageOptions = React23.useMemo(
    () => CODE_LANGUAGE_ORDER.map((key) => ({ value: key, label: CODE_LANGUAGES[key].name ?? labels.codeLanguagePlain })),
    [labels]
  );
  return /* @__PURE__ */ jsx(Toolbar.Root, { "aria-label": ariaLabel, disabled, className: cn("flex items-center", SURFACE[surface], SURFACE_SIZE[surface][size]), children: groups.map((group, index) => (
    // The group's identity is its membership — a stable, meaningful key without an index, except
    // that two presets could in principle declare the same group twice, so the index disambiguates.
    /* @__PURE__ */ jsxs(React23.Fragment, { children: [
      index > 0 ? (
        // The rule vocabulary, not a hand-spelled `w-px bg-border-secondary` (AGENTS §4 / rule:check).
        /* @__PURE__ */ jsx(Separator, { orientation: "vertical", length: "full", className: "mx-1 self-stretch" })
      ) : null,
      /* @__PURE__ */ jsx(Toolbar.Group, { className: "flex items-center gap-0.5", children: group.filter((id) => onToggleView !== void 0 || !isViewTool(id)).map(
        (id) => isSelectTool(id) ? id === "blockType" ? /* @__PURE__ */ jsx(
          ToolSelect,
          {
            id,
            size,
            name: labels.blockType,
            value: snapshot.blockType,
            options: blockOptions,
            onChange: setBlock,
            disabled,
            width: "w-36"
          },
          id
        ) : /* @__PURE__ */ jsx(
          ToolSelect,
          {
            id,
            size,
            name: labels.codeLanguage,
            value: snapshot.codeLanguage,
            options: languageOptions,
            onChange: setLanguage,
            disabled: disabled || (snapshot.disabled[id] ?? false),
            width: "w-32"
          },
          id
        ) : id === "table" && (snapshot.active[id] ?? false) ? (
          /* The ONE tool whose button changes what it IS with the caret. Inside a table it opens
           the two-level op menu, as that menu's own TRIGGER rather than by handing an anchor to
           the host: a Base UI menu that is positioned by `anchor` registers no floating node id,
           so its first submenu reads as a SIBLING and closes the whole menu (measured —
           `TableMenu`'s header). Outside a table it is an ordinary popover tool and the insert
           grid is anchored to the button as before. */
          /* @__PURE__ */ jsx(
            TableMenuTrigger,
            {
              editor,
              size,
              labels,
              disabled: disabled || (snapshot.disabled[id] ?? false),
              onOpenCellColor: onOpenSurface ? () => onOpenSurface("cellColor") : void 0
            },
            id
          )
        ) : /* @__PURE__ */ jsx(
          ToolButton,
          {
            id,
            size,
            labels,
            active: isViewTool(id) ? view?.[id] ?? false : snapshot.active[id] ?? false,
            disabled: disabled || (snapshot.disabled[id] ?? false),
            onRun: run
          },
          id
        )
      ) })
    ] }, `${group.join(",")}-${index}`)
  )) });
}
var ToolbarView = React23.memo(ToolbarViewImpl);
function ToolSelect({ id, size, name, value, options, onChange, disabled, width }) {
  return /* @__PURE__ */ jsx(
    Select,
    {
      "aria-label": name,
      options,
      value,
      onValueChange: (next) => {
        if (next !== null) onChange(next);
      },
      disabled,
      size: size === "lg" ? "md" : "sm",
      seamless: true,
      fullWidth: false,
      className: width,
      ...preventFocusSteal
    },
    id
  );
}
function warnMissingExtensions(tools, present) {
  for (const id of tools) {
    const missing = TOOL_REGISTRY[id].requires.filter((key) => !present.has(key));
    if (missing.length > 0) {
      devWarn(
        `<RichTextEditor toolbar> lists "${id}", but its extension${missing.length > 1 ? "s" : ""} ${missing.map((m) => `"${m}"`).join(", ")} ${missing.length > 1 ? "are" : "is"} not enabled \u2014 the button would do nothing. Remove the tool or enable the extension.`
      );
    }
  }
}
var NO_SELECTION = { active: false, from: 0, to: 0 };
function readSelectionState(editor) {
  const { selection, doc } = editor.state;
  const { from, to, empty } = selection;
  if (empty) return NO_SELECTION;
  return { active: doc.textBetween(from, to, " ").trim().length > 0, from, to };
}
function selectionsEqual(a, b) {
  if (a === null || b === null) return a === b;
  return a.active === b.active && a.from === b.from && a.to === b.to;
}
function useEditorFocus(editor) {
  const [focused, setFocused] = React23.useState(false);
  React23.useEffect(() => {
    const onFocus = () => setFocused(true);
    const onBlur = () => setFocused(false);
    editor.on("focus", onFocus);
    editor.on("blur", onBlur);
    return () => {
      editor.off("focus", onFocus);
      editor.off("blur", onBlur);
    };
  }, [editor]);
  return focused;
}
function BubbleToolbar({ editor, groups, size, labels, snapshot, anchor, view, onOpenPopover, onToggleView }) {
  const selection = useEditorState({
    editor,
    selector: ({ editor: instance }) => instance ? readSelectionState(instance) : NO_SELECTION,
    equalityFn: selectionsEqual
  });
  const focused = useEditorFocus(editor);
  const [dismissed, setDismissed] = React23.useState(false);
  const { active = false, from = 0, to = 0 } = selection ?? {};
  React23.useEffect(() => {
    setDismissed(false);
  }, [from, to]);
  const open = active && focused && !dismissed;
  return /* @__PURE__ */ jsx(
    Popover,
    {
      open,
      onOpenChange: (next) => {
        if (!next) setDismissed(true);
      },
      anchor,
      autoFocus: false,
      side: "top",
      align: "center",
      size: "lg",
      padding: "none",
      className: "p-1",
      "aria-label": labels.bubbleToolbar,
      children: /* @__PURE__ */ jsx(
        ToolbarView,
        {
          editor,
          groups,
          size,
          labels,
          snapshot,
          disabled: false,
          surface: "bubble",
          ariaLabel: labels.bubbleToolbar,
          view,
          onOpenPopover,
          onToggleView
        }
      )
    }
  );
}

// src/components/rich-text-editor/hr.ts
var HR_NODE = "horizontalRule";
var HR_TEXTURE_ATTR = "data-texture";
var HR_WEIGHT_ATTR = "data-weight";
RULE_TEXTURES.filter((texture) => texture !== "line");
RULE_WEIGHTS.filter((weight) => weight !== "hairline");
var HR_TEXTURE_LABELS = {
  line: "hrTextureLine",
  dashed: "hrTextureDashed",
  dot: "hrTextureDot"
};
function readHrTexture(attrs) {
  const raw = attrs.texture ?? attrs[HR_TEXTURE_ATTR];
  return raw === "dot" || raw === "dashed" ? raw : "line";
}
function readHrWeight(attrs) {
  const raw = attrs.weight ?? attrs[HR_WEIGHT_ATTR];
  return raw === "thick" ? "thick" : "hairline";
}
function parseHrTexture(raw) {
  const texture = readHrTexture({ texture: raw });
  return texture === "line" ? null : texture;
}
function parseHrWeight(raw) {
  const weight = readHrWeight({ weight: raw });
  return weight === "hairline" ? null : weight;
}
function parseHrColor(element) {
  const value = readProseValue(element, COLOR_CLASS);
  return value === null || value.kind === "gradient" ? null : value;
}
function selectedHr(editor) {
  const { selection } = editor.state;
  if (!(selection instanceof NodeSelection)) return void 0;
  const { node } = selection;
  if (node.type.name !== HR_NODE) return void 0;
  const attrs = node.attrs;
  const color = attrs.color;
  return {
    pos: selection.from,
    node,
    texture: readHrTexture(attrs),
    weight: readHrWeight(attrs),
    // The attribute holds the parsed union already — it is only ever written by this file.
    color: color === null || color === void 0 ? null : color
  };
}
function applyHrLayout(editor, patch) {
  const attrs = {};
  if (patch.texture !== void 0) attrs.texture = patch.texture === "line" ? null : patch.texture;
  if (patch.weight !== void 0) attrs.weight = patch.weight === "hairline" ? null : patch.weight;
  if (patch.color !== void 0) attrs.color = patch.color === null || patch.color.kind === "gradient" ? null : patch.color;
  editor.chain().focus().updateAttributes(HR_NODE, attrs).run();
}
var HrLayoutAttributes = Extension.create({
  name: "hrLayout",
  addGlobalAttributes() {
    return [
      {
        types: [HR_NODE],
        attributes: {
          texture: {
            default: null,
            // Normalised on the way IN, never stored verbatim: a document from another tool cannot
            // smuggle a `data-texture="wavy"` the stylesheet has no rule for.
            parseHTML: (element) => parseHrTexture(element.getAttribute(HR_TEXTURE_ATTR)),
            renderHTML: (attributes) => attributes.texture ? { [HR_TEXTURE_ATTR]: attributes.texture } : {}
          },
          weight: {
            default: null,
            parseHTML: (element) => parseHrWeight(element.getAttribute(HR_WEIGHT_ATTR)),
            renderHTML: (attributes) => attributes.weight ? { [HR_WEIGHT_ATTR]: attributes.weight } : {}
          },
          color: {
            default: null,
            parseHTML: (element) => parseHrColor(element),
            // The class-and-style pair `color.ts` already writes for a coloured run, on an `<hr>`.
            // Sharing the serializer is what keeps ONE spelling of a stored colour in the document.
            renderHTML: (attributes) => attributes.color ? proseValueAttributes(attributes.color, COLOR_CLASS) : {}
          }
        }
      }
    ];
  }
});
var COLUMNS = 9;
var GROUP_HEADING = "text-sm font-semibold text-secondary";
var NONE_PAINT = `linear-gradient(to top right, transparent calc(50% - 1px), ${token("border-strong")} calc(50% - 1px), ${token("border-strong")} calc(50% + 1px), transparent calc(50% + 1px))`;
var FALLBACK = { kind: "solid", color: "#000000" };
function ApplyRow({ onCancel, onApply }) {
  const t = useLabels("colorPicker", COLOR_PICKER_LABELS, void 0);
  return (
    // The footer node owns its own gutter, on the same 16px as the panel's rows — `padding="none"`
    // hands ALL spacing to the caller, and that is what gives the seam above it no overhang.
    /* @__PURE__ */ jsxs("div", { className: "flex w-full items-center justify-end gap-3 px-4 py-3", children: [
      /* @__PURE__ */ jsx(Button, { type: "button", variant: "secondary", color: "neutral", size: "sm", onClick: onCancel, children: t.cancel }),
      /* @__PURE__ */ jsx(Button, { type: "button", size: "sm", onClick: onApply, children: t.apply })
    ] })
  );
}
function ColorPopover({
  editor,
  labels,
  target,
  colors,
  modes,
  savedColors,
  sessionColors,
  onSaveColor,
  open,
  onOpenChange,
  anchor
}) {
  const t = useLabels("colorPicker", COLOR_PICKER_LABELS, void 0);
  const isHighlight = target.kind === "mark" && target.mark === HIGHLIGHT_MARK;
  const isCell2 = target.kind === "cell";
  const wash = isHighlight || isCell2;
  const title = isHighlight ? labels.highlight : target.kind === "hr" ? labels.hrColor : isCell2 ? labels.tableCellFill : labels.textColor;
  const canCustom = modes.length > 0;
  const gradients = target.kind !== "hr";
  const [pane, setPane] = React23.useState("grid");
  const picking = pane === "picker" && canCustom;
  const active = useEditorState({
    editor,
    // The three targets read from different places — a mark from the caret's stored marks, a rule
    // from the selected node's attributes, a cell from the one the caret is in — but all of them
    // answer with the same union, which is what lets ONE subscription and one set of chips serve
    // every colour tool in this editor.
    selector: ({ editor: instance }) => {
      if (!instance) return null;
      if (target.kind === "mark") return activeProseColor(instance, target.mark);
      if (target.kind === "cell") return readTableStyle(instance)?.fill ?? null;
      return selectedHr(instance)?.color ?? null;
    },
    equalityFn: sameProseColor
  });
  const [content, setContent] = React23.useState([]);
  const custom = React23.useMemo(
    () => customProseColors({ session: sessionColors, saved: savedColors, content, palette: colors, gradients }),
    [sessionColors, savedColors, content, colors, gradients]
  );
  const paletteCount = colors.length + 1;
  const paletteColumns = Math.min(paletteCount, COLUMNS);
  const palette = useRovingIndex(paletteCount, paletteColumns);
  const saved = useRovingIndex(custom.length, null);
  const refocus = React23.useRef(false);
  React23.useEffect(() => {
    if (open || !refocus.current) return;
    refocus.current = false;
    if (!editor.isDestroyed) editor.commands.focus();
  }, [open, editor]);
  const choose = React23.useCallback(
    (value) => {
      refocus.current = true;
      if (target.kind === "mark") applyProseColor(editor, target.mark, value);
      else if (target.kind === "cell") applyCellFill(editor, value);
      else applyHrLayout(editor, { color: value });
      onOpenChange(false);
    },
    [editor, target, onOpenChange]
  );
  const [draft, setDraft] = React23.useState(FALLBACK);
  React23.useEffect(() => {
    if (!open) return;
    setPane("grid");
    setDraft(seed(active, wash, editor));
    setContent(documentProseColors(editor, scanSource(target)));
  }, [open]);
  const applyDraft = () => {
    const value = draft.kind === "solid" ? { kind: "solid", color: draft.color } : { kind: "gradient", gradient: toCss(draft) };
    onSaveColor(value);
    choose(value);
  };
  const paint = wash ? proseMarkValue : proseColorValue;
  const swatchLabel = isCell2 ? labels.cellSwatch : isHighlight ? labels.markSwatch : labels.colorSwatch;
  return /* @__PURE__ */ jsx(
    Popover,
    {
      open,
      onOpenChange,
      anchor,
      "aria-label": title,
      side: "bottom",
      align: "start",
      size: picking ? "panel" : "md",
      padding: "none",
      dividers: picking ? "line" : "none",
      footer: picking ? () => /* @__PURE__ */ jsx(ApplyRow, { onCancel: () => setPane("grid"), onApply: applyDraft }) : void 0,
      children: picking ? /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsxs("div", { className: cn("flex items-center gap-2 px-4 pt-4 pb-3", ruleEdge("line", "bottom")), children: [
          /* @__PURE__ */ jsx(Button, { type: "button", variant: "tertiary", color: "neutral", size: "sm", leading: /* @__PURE__ */ jsx(ChevronLeftIcon, {}), onClick: () => setPane("grid"), children: labels.colorBack }),
          /* @__PURE__ */ jsx("p", { className: GROUP_HEADING, children: labels.colorCustom })
        ] }),
        /* @__PURE__ */ jsx(ColorPicker, { value: draft, onValueChange: setDraft, modes })
      ] }) : /* @__PURE__ */ jsxs("div", { className: "flex flex-col gap-4 p-4", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex flex-col gap-2", children: [
          /* @__PURE__ */ jsx("p", { className: GROUP_HEADING, children: labels.colorPalette }),
          /* @__PURE__ */ jsxs(
            "div",
            {
              role: "listbox",
              "aria-label": labels.colorPalette,
              className: "grid w-max gap-2",
              style: { gridTemplateColumns: `repeat(${paletteColumns}, max-content)` },
              children: [
                /* @__PURE__ */ jsx(
                  SwatchChip,
                  {
                    shape: "color",
                    size: "md",
                    paint: NONE_PAINT,
                    outline: token("border-strong"),
                    label: labels.colorNone,
                    title: labels.colorNone,
                    selected: active === null,
                    onSelect: () => choose(null),
                    itemProps: palette.itemProps(0)
                  }
                ),
                colors.map((color, index) => /* @__PURE__ */ jsx(
                  SwatchChip,
                  {
                    shape: "color",
                    size: "md",
                    paint: paint(color.name),
                    outline: paint(color.name),
                    label: swatchLabel({ color: color.label }),
                    title: color.label,
                    selected: sameProseColor(active, proseName(color.name)),
                    onSelect: () => choose(proseName(color.name)),
                    itemProps: palette.itemProps(index + 1)
                  },
                  color.name
                ))
              ]
            }
          )
        ] }),
        canCustom || custom.length > 0 ? /* @__PURE__ */ jsxs("div", { className: "flex flex-col gap-2", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3", children: [
            /* @__PURE__ */ jsx("p", { className: cn(GROUP_HEADING, "flex-1"), children: labels.colorCustom }),
            canCustom ? /* @__PURE__ */ jsx(
              Button,
              {
                type: "button",
                variant: "link",
                color: "neutral",
                size: "sm",
                leading: /* @__PURE__ */ jsx(PlusIcon, {}),
                "aria-label": labels.colorAddCustom,
                onClick: () => setPane("picker"),
                children: t.add
              }
            ) : null
          ] }),
          custom.length === 0 ? null : /* @__PURE__ */ jsx("div", { role: "listbox", "aria-label": labels.colorCustom, className: "flex flex-wrap gap-2", children: custom.map((value, index) => /* @__PURE__ */ jsx(
            SwatchChip,
            {
              shape: value.kind === "gradient" ? "ramp" : "color",
              size: "md",
              paint: chipPaint(value, paint),
              outline: chipOutline(value, paint),
              label: swatchLabel({ color: proseColorText(value) }),
              title: void 0,
              selected: sameProseColor(active, value),
              onSelect: () => choose(value),
              itemProps: saved.itemProps(index)
            },
            `${value.kind}-${proseColorText(value)}`
          )) })
        ] }) : null
      ] })
    }
  );
}
function chipPaint(value, paint) {
  if (value.kind === "name") return paint(value.name);
  return swatchPaint(value.kind === "solid" ? value.color : value.gradient);
}
function chipOutline(value, paint) {
  if (value.kind === "name") return paint(value.name);
  if (value.kind === "solid") return value.color;
  const parsed = parseCss(value.gradient);
  return parsed !== null && parsed.kind === "gradient" ? sampleStops(sortStops(parsed.stops), 0.5) : token("border-strong");
}
function seed(active, wash, editor) {
  if (active === null) return FALLBACK;
  if (active.kind === "solid") return parseCss(active.color) ?? FALLBACK;
  if (active.kind === "gradient") return parseCss(active.gradient) ?? FALLBACK;
  const host = editor.view.dom;
  const resolved = resolveCssColor(host, (wash ? proseMarkValue : proseColorValue)(active.name));
  return resolved === null ? FALLBACK : { kind: "solid", color: resolved };
}
function scanSource(target) {
  if (target.kind === "mark") return { kind: "mark", mark: target.mark };
  if (target.kind === "cell") return { kind: "node", nodes: CELL_NODES, attribute: "background" };
  return { kind: "node", nodes: [HR_NODE], attribute: "color" };
}
var EMPTY_COUNTS = { characters: 0, words: 0 };
function countsEqual(a, b) {
  if (a === null || b === null) return a === b;
  return a.characters === b.characters && a.words === b.words;
}
var BAR_SEAM = ruleEdge("line", "top");
var BAR = {
  sm: "gap-3 px-2 py-1",
  md: "gap-3 px-2.5 py-1.5",
  lg: "gap-4 px-3 py-1.5"
};
var BAR_TEXT = "flex shrink-0 items-center justify-end text-xs text-tertiary tabular-nums";
var OVER_LIMIT = "text-error-primary";
function CountBar({ editor, count, maxLength, size, labels }) {
  const app = useLocaleConfig();
  const format = React23.useMemo(() => new Intl.NumberFormat(app.locale?.code), [app.locale?.code]);
  const counts = useEditorState({
    editor,
    selector: ({ editor: instance }) => instance ? { characters: instance.storage.characterCount.characters(), words: instance.storage.characterCount.words() } : null,
    equalityFn: countsEqual
  });
  const { characters, words } = counts ?? EMPTY_COUNTS;
  const showCharacters = count === "characters" || count === "both";
  const showWords = count === "words" || count === "both";
  const over = maxLength !== void 0 && characters > maxLength;
  return (
    // `role="status"` rather than a live region: the numbers must be READABLE on demand and must not be
    // announced on every keystroke, which is what a polite live region would do while someone types.
    /* @__PURE__ */ jsxs("div", { role: "status", "aria-label": labels.counter, className: cn(BAR_SEAM, BAR[size], BAR_TEXT), children: [
      showWords ? /* @__PURE__ */ jsx("span", { children: labels.wordCount({ count: format.format(words) }) }) : null,
      showCharacters ? /* @__PURE__ */ jsx("span", { className: cn(over && OVER_LIMIT), children: maxLength === void 0 ? labels.characterCount({ count: format.format(characters) }) : labels.characterLimit({ count: format.format(characters), limit: format.format(maxLength) }) }) : null
    ] })
  );
}
var DRAG_GUTTER = "pl-9";
var GRIP = "absolute left-2 z-2 flex size-5 cursor-grab items-center justify-center rounded-sm text-fg-quaternary transition-opacity duration-100 ease-linear hover:bg-ghost-hover active:cursor-grabbing outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2";
var GRIP_OFFSET = 2;
var DROP_LINE = "pointer-events-none absolute inset-x-2 z-2 h-0.5 -translate-y-px rounded-full bg-brand-solid";
var GHOST = "pointer-events-none max-h-24 overflow-hidden rounded-lg bg-primary px-3 py-2 text-sm text-primary shadow-lg ring-1 ring-secondary_alt ring-inset jz-prose";
var GHOST_GRAB = 12;
function blockAt(editor, left, top) {
  const { view } = editor;
  const coords = view.posAtCoords({ left, top });
  if (!coords) return null;
  const $pos = view.state.doc.resolve(coords.pos);
  if ($pos.depth < 1) return null;
  return $pos.before(1);
}
function topLevelBlocks(editor) {
  if (editor.isDestroyed) return [];
  const { view } = editor;
  const { doc } = view.state;
  const boxes = [];
  let pos = 0;
  for (let index = 0; index < doc.childCount; index++) {
    const child = doc.child(index);
    const dom = view.nodeDOM(pos);
    if (dom instanceof HTMLElement) {
      const rect = dom.getBoundingClientRect();
      boxes.push({ pos, end: pos + child.nodeSize, top: rect.top, bottom: rect.bottom });
    }
    pos += child.nodeSize;
  }
  return boxes;
}
function blockNear(editor, left, top) {
  const direct = blockAt(editor, left, top);
  if (direct !== null) return direct;
  const boxes = topLevelBlocks(editor);
  const first = boxes[0];
  const last = boxes.at(-1);
  if (!first || !last || top < first.top || top > last.bottom) return null;
  let best = null;
  let bestDistance = Infinity;
  for (const box of boxes) {
    const distance = top < box.top ? box.top - top : top > box.bottom ? top - box.bottom : 0;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = box;
    }
  }
  return best?.pos ?? null;
}
function dropGapAt(editor, top) {
  const boxes = topLevelBlocks(editor);
  if (boxes.length === 0) return null;
  for (const box of boxes) {
    if (top < (box.top + box.bottom) / 2) return { pos: box.pos, y: box.top };
  }
  const last = boxes.at(-1);
  return last ? { pos: last.end, y: last.bottom } : null;
}
function moveBlock(editor, from, to) {
  const { view } = editor;
  const { state } = view;
  if (from < 0 || from >= state.doc.content.size) return false;
  const node = state.doc.nodeAt(from);
  if (!node) return false;
  const end = from + node.nodeSize;
  if (to >= from && to <= end) return false;
  const tr = state.tr;
  tr.delete(from, end);
  const target = tr.mapping.map(to);
  tr.insert(target, node);
  try {
    tr.setSelection(NodeSelection.create(tr.doc, target));
  } catch {
  }
  view.dispatch(tr.scrollIntoView());
  return true;
}
function DragHandle({ editor, containerRef, labels }) {
  const [target, setTarget] = React23.useState(null);
  const [drop, setDrop] = React23.useState(null);
  const dragging = React23.useRef(null);
  React23.useEffect(() => {
    if (editor.isDestroyed) return;
    const shell = containerRef.current;
    const scroller = editor.view.dom.parentElement;
    if (!shell || !scroller) return;
    const over = (clientX, clientY) => {
      const bounds = scroller.getBoundingClientRect();
      return clientX >= bounds.left && clientX <= bounds.right && clientY >= bounds.top && clientY <= bounds.bottom;
    };
    const probeX = (clientX) => {
      const editable = editor.view.dom.getBoundingClientRect();
      return Math.min(Math.max(clientX, editable.left + 1), editable.right - 1);
    };
    const onMouseMove = (event) => {
      if (!over(event.clientX, event.clientY)) {
        setTarget(null);
        return;
      }
      const pos = blockNear(editor, probeX(event.clientX), event.clientY);
      if (pos === null) {
        setTarget(null);
        return;
      }
      const node = editor.view.nodeDOM(pos);
      if (!(node instanceof HTMLElement)) {
        setTarget(null);
        return;
      }
      const blockRect = node.getBoundingClientRect();
      const shellRect = shell.getBoundingClientRect();
      setTarget({ pos, top: blockRect.top - shellRect.top + GRIP_OFFSET });
    };
    const onDragOver = (event) => {
      if (dragging.current === null) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
      if (!over(event.clientX, event.clientY)) {
        setDrop(null);
        return;
      }
      const gap = dropGapAt(editor, event.clientY);
      const shellRect = shell.getBoundingClientRect();
      setDrop(gap ? { pos: gap.pos, top: gap.y - shellRect.top } : null);
    };
    const onDrop = (event) => {
      const from = dragging.current;
      if (from === null) return;
      event.preventDefault();
      event.stopPropagation();
      const gap = over(event.clientX, event.clientY) ? dropGapAt(editor, event.clientY) : null;
      dragging.current = null;
      editor.view.dragging = null;
      setDrop(null);
      if (gap) moveBlock(editor, from, gap.pos);
      editor.view.focus();
    };
    const onLeave = () => setTarget(null);
    shell.addEventListener("mousemove", onMouseMove);
    shell.addEventListener("mouseleave", onLeave);
    shell.addEventListener("dragover", onDragOver, { capture: true });
    shell.addEventListener("drop", onDrop, { capture: true });
    scroller.addEventListener("scroll", onLeave);
    return () => {
      shell.removeEventListener("mousemove", onMouseMove);
      shell.removeEventListener("mouseleave", onLeave);
      shell.removeEventListener("dragover", onDragOver, { capture: true });
      shell.removeEventListener("drop", onDrop, { capture: true });
      scroller.removeEventListener("scroll", onLeave);
    };
  }, [editor, containerRef]);
  const selectBlock = React23.useCallback(
    (pos, focus) => {
      const { view } = editor;
      if (pos < 0 || pos > view.state.doc.content.size) return null;
      let selection;
      try {
        selection = NodeSelection.create(view.state.doc, pos);
      } catch {
        return null;
      }
      view.dispatch(view.state.tr.setSelection(selection));
      if (focus) view.focus();
      return selection;
    },
    [editor]
  );
  return /* @__PURE__ */ jsxs(Fragment, { children: [
    target ? /* @__PURE__ */ jsx(
      "button",
      {
        type: "button",
        draggable: true,
        "aria-label": labels.dragBlock,
        className: cn(GRIP),
        style: { top: target.top },
        onClick: () => selectBlock(target.pos, true),
        onDragStart: (event) => {
          const selection = selectBlock(target.pos, false);
          if (!selection) {
            event.preventDefault();
            return;
          }
          const { view } = editor;
          view.dragging = { slice: selection.content(), move: true };
          dragging.current = target.pos;
          event.dataTransfer.effectAllowed = "move";
          const node = view.nodeDOM(target.pos);
          const element = node instanceof HTMLElement ? node : null;
          event.dataTransfer.setData("text/plain", selection.node.textContent);
          if (element) {
            const clean = element.cloneNode(true);
            clean.classList.remove("ProseMirror-selectednode");
            event.dataTransfer.setData("text/html", clean.outerHTML);
            showGhost(event.dataTransfer, clean, element.getBoundingClientRect().width);
          }
        },
        onDragEnd: () => {
          dragging.current = null;
          editor.view.dragging = null;
          setDrop(null);
        },
        children: /* @__PURE__ */ jsx(GripVerticalIcon, { "aria-hidden": true, className: "size-4" })
      }
    ) : null,
    drop ? /* @__PURE__ */ jsx("div", { "aria-hidden": true, className: DROP_LINE, style: { top: drop.top } }) : null
  ] });
}
function showGhost(transfer, content, width) {
  if (typeof document === "undefined") return;
  const stage = document.createElement("div");
  stage.className = GHOST;
  stage.style.position = "fixed";
  stage.style.top = "-10000px";
  stage.style.left = "0px";
  stage.style.width = `${Math.round(width)}px`;
  stage.append(content);
  document.body.append(stage);
  transfer.setDragImage(stage, GHOST_GRAB, GHOST_GRAB);
  requestAnimationFrame(() => stage.remove());
}

// src/components/rich-text-editor/find.ts
var EMPTY_STATE = { term: "", caseSensitive: false, matches: [], index: 0 };
var FIND_MATCH_CLASS = "jz-rte-match";
var FIND_CURRENT_CLASS = "jz-rte-match-current";
function findMatches(doc, term, caseSensitive) {
  if (term.length === 0) return [];
  const matches = [];
  const needle = caseSensitive ? term : term.toLowerCase();
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return true;
    const raw = node.textBetween(0, node.content.size, void 0, "\uFFFC");
    const haystack = caseSensitive ? raw : raw.toLowerCase();
    let at = haystack.indexOf(needle);
    while (at !== -1) {
      matches.push({ from: pos + 1 + at, to: pos + 1 + at + term.length });
      at = haystack.indexOf(needle, at + term.length);
    }
    return false;
  });
  return matches;
}
var FIND_PLUGIN_KEY = new PluginKey("jzFindReplace");
function clampIndex(index, count) {
  if (count === 0) return 0;
  return (index % count + count) % count;
}
function decorationsFor(doc, state) {
  if (state.matches.length === 0) return DecorationSet.empty;
  return DecorationSet.create(
    doc,
    state.matches.map(
      (match, position) => Decoration.inline(match.from, match.to, {
        class: position === state.index ? `${FIND_MATCH_CLASS} ${FIND_CURRENT_CLASS}` : FIND_MATCH_CLASS
      })
    )
  );
}
var FindReplace = Extension.create({
  name: "jzFindReplace",
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: FIND_PLUGIN_KEY,
        state: {
          init: () => EMPTY_STATE,
          apply(transaction, value, _oldState, newState) {
            const meta = transaction.getMeta(FIND_PLUGIN_KEY);
            if (!meta && !transaction.docChanged) return value;
            const term = meta?.term ?? value.term;
            const caseSensitive = meta?.caseSensitive ?? value.caseSensitive;
            const matches = meta?.term === void 0 && meta?.caseSensitive === void 0 && !transaction.docChanged ? value.matches : findMatches(newState.doc, term, caseSensitive);
            return { term, caseSensitive, matches, index: clampIndex(meta?.index ?? value.index, matches.length) };
          }
        },
        props: {
          decorations(state) {
            const found = FIND_PLUGIN_KEY.getState(state);
            return found ? decorationsFor(state.doc, found) : DecorationSet.empty;
          }
        }
      })
    ];
  }
});
function readFindState(editor) {
  return FIND_PLUGIN_KEY.getState(editor.state) ?? EMPTY_STATE;
}
function setFindTerm(editor, term, caseSensitive) {
  const transaction = editor.state.tr.setMeta(FIND_PLUGIN_KEY, { term, caseSensitive, index: 0 });
  editor.view.dispatch(transaction);
}
function stepFindMatch(editor, delta) {
  const state = readFindState(editor);
  if (state.matches.length === 0) return;
  const index = clampIndex(state.index + delta, state.matches.length);
  const match = state.matches[index];
  if (!match) return;
  const transaction = editor.state.tr.setMeta(FIND_PLUGIN_KEY, { index });
  editor.view.dispatch(transaction);
  editor.chain().setTextSelection({ from: match.from, to: match.to }).scrollIntoView().run();
}
function replaceCurrent(editor, replacement) {
  const state = readFindState(editor);
  const match = state.matches[state.index];
  if (!match) return;
  editor.view.dispatch(editor.state.tr.insertText(replacement, match.from, match.to));
}
function replaceAllMatches(editor, replacement) {
  const state = readFindState(editor);
  if (state.matches.length === 0) return;
  const transaction = editor.state.tr;
  for (let index = state.matches.length - 1; index >= 0; index -= 1) {
    const match = state.matches[index];
    if (!match) continue;
    transaction.insertText(replacement, match.from, match.to);
  }
  editor.view.dispatch(transaction);
}
var lowlight = createLowlight({
  bash,
  css,
  javascript,
  json,
  markdown,
  python,
  sql,
  typescript,
  xml
});
var codeHighlighter = {
  ...lowlight,
  /** No guessing — see the block above. An empty root is "highlight nothing", which is what both
   *  `plain` and an unrecognised `language-*` must render as. */
  highlightAuto: () => ({ type: "root", children: [] })
};

// src/components/rich-text-editor/mention.ts
var MENTION_ID_ATTRIBUTE = "data-mention-id";
var Mention = Node$1.create({
  name: "mention",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,
  draggable: false,
  addAttributes() {
    return {
      id: {
        default: "",
        parseHTML: (element) => element.dataset.mentionId ?? "",
        renderHTML: (attributes) => ({ [MENTION_ID_ATTRIBUTE]: String(attributes.id ?? "") })
      },
      label: {
        default: "",
        parseHTML: (element) => element.dataset.mentionLabel ?? "",
        renderHTML: (attributes) => ({ "data-mention-label": String(attributes.label ?? "") })
      }
    };
  },
  parseHTML() {
    return [{ tag: "span[data-mention]" }];
  },
  renderHTML({ HTMLAttributes, node }) {
    return ["span", mergeAttributes({ "data-mention": "" }, HTMLAttributes), `@${String(node.attrs.label ?? "")}`];
  },
  /** What `editor.getText()` and a plain-text copy produce. Without it a mention serializes to nothing
   *  at all, so a copied paragraph loses the name it was about. */
  renderText({ node }) {
    return `@${String(node.attrs.label ?? "")}`;
  }
});
function insertMention(editor, item) {
  editor.chain().focus().insertContent([
    { type: "mention", attrs: { id: item.id, label: item.label } },
    { type: "text", text: " " }
  ]).run();
}

// src/components/rich-text-editor/table-selection.ts
var TOUCHED_KEY = new PluginKey("jzTableSelectionTouched");
var CELL_ACTIVE_CLASS = "jz-rte-cell-active";
var CELL_SELECTED_CLASS = "jz-rte-cell-sel";
var CELL_EDGE_CLASS = { top: "jz-rte-cell-sel-t", right: "jz-rte-cell-sel-r", bottom: "jz-rte-cell-sel-b", left: "jz-rte-cell-sel-l" };
function isCell(node) {
  return node.type.name === "tableCell" || node.type.name === "tableHeader";
}
function activeCellPos(state) {
  const { $anchor } = state.selection;
  for (let depth = $anchor.depth; depth > 0; depth--) {
    if (isCell($anchor.node(depth))) return $anchor.before(depth);
  }
  return null;
}
function selectedCellEdges(state) {
  const selection = state.selection;
  if (!(selection instanceof CellSelection)) return [];
  const $anchor = selection.$anchorCell;
  const tableDepth = $anchor.depth - 1;
  const table = $anchor.node(tableDepth);
  const tableStart = $anchor.start(tableDepth);
  const map = TableMap.get(table);
  const rect = map.rectBetween($anchor.pos - tableStart, selection.$headCell.pos - tableStart);
  return map.cellsInRect(rect).map((relative) => {
    const cell = map.findCell(relative);
    return {
      pos: tableStart + relative,
      top: cell.top === rect.top,
      right: cell.right === rect.right,
      bottom: cell.bottom === rect.bottom,
      left: cell.left === rect.left
    };
  });
}
function edgeClasses(edges) {
  const classes = [CELL_SELECTED_CLASS];
  if (edges.top) classes.push(CELL_EDGE_CLASS.top);
  if (edges.right) classes.push(CELL_EDGE_CLASS.right);
  if (edges.bottom) classes.push(CELL_EDGE_CLASS.bottom);
  if (edges.left) classes.push(CELL_EDGE_CLASS.left);
  return classes.join(" ");
}
function tableSelectionDecorations(state, touched = true) {
  const selected = selectedCellEdges(state);
  if (selected.length > 0) {
    return DecorationSet.create(
      state.doc,
      selected.map((edges) => {
        const node2 = state.doc.nodeAt(edges.pos);
        return Decoration.node(edges.pos, edges.pos + (node2?.nodeSize ?? 1), { class: edgeClasses(edges) });
      })
    );
  }
  if (!touched) return DecorationSet.empty;
  const active = activeCellPos(state);
  if (active === null) return DecorationSet.empty;
  const node = state.doc.nodeAt(active);
  if (!node) return DecorationSet.empty;
  return DecorationSet.create(state.doc, [Decoration.node(active, active + node.nodeSize, { class: CELL_ACTIVE_CLASS })]);
}
var TableSelectionMarks = Extension.create({
  name: "jzTableSelection",
  addProseMirrorPlugins() {
    const editor = this.editor;
    return [
      new Plugin({
        key: TOUCHED_KEY,
        // One flag, one direction: it flips on the view's first `focus` and never flips back. Blur is
        // deliberately NOT tracked — see the header on why a live-focus gate hides the mark exactly
        // when the op menu is open.
        state: {
          init: () => false,
          apply: (transaction, value) => value || transaction.getMeta(TOUCHED_KEY) === true
        },
        props: {
          handleDOMEvents: {
            focus: (view) => {
              if (!TOUCHED_KEY.getState(view.state)) view.dispatch(view.state.tr.setMeta(TOUCHED_KEY, true));
              return false;
            }
          },
          decorations(state) {
            return editor.isEditable ? tableSelectionDecorations(state, TOUCHED_KEY.getState(state) === true) : DecorationSet.empty;
          }
        }
      })
    ];
  }
});
function tableAt(state) {
  const { $anchor } = state.selection;
  for (let depth = $anchor.depth; depth > 0; depth--) {
    const node = $anchor.node(depth);
    if (node.type.name === "table") return { table: node, start: $anchor.start(depth), map: TableMap.get(node) };
  }
  return null;
}
function cellAtSlot(map, row, column) {
  return map.map[row * map.width + column];
}
function selectBand(editor, band) {
  if (editor.isDestroyed) return false;
  const { state } = editor.view;
  const found = tableAt(state);
  if (!found) return false;
  const { start, map } = found;
  if (band.kind === "column" && (band.index < 0 || band.index >= map.width)) return false;
  if (band.kind === "row" && (band.index < 0 || band.index >= map.height)) return false;
  const corners = band.kind === "column" ? [cellAtSlot(map, 0, band.index), cellAtSlot(map, map.height - 1, band.index)] : band.kind === "row" ? [cellAtSlot(map, band.index, 0), cellAtSlot(map, band.index, map.width - 1)] : [cellAtSlot(map, 0, 0), cellAtSlot(map, map.height - 1, map.width - 1)];
  const [from, to] = corners;
  if (from === void 0 || to === void 0) return false;
  const { doc } = state;
  const $from = doc.resolve(start + from);
  const $to = doc.resolve(start + to);
  const selection = band.kind === "column" ? CellSelection.colSelection($from, $to) : band.kind === "row" ? CellSelection.rowSelection($from, $to) : CellSelection.create(doc, start + from, start + to);
  editor.view.dispatch(state.tr.setSelection(selection));
  editor.view.focus();
  return true;
}
function selectedBands(state) {
  const empty = { columns: [], rows: [], whole: false };
  const selection = state.selection;
  if (!(selection instanceof CellSelection)) return empty;
  const found = tableAt(state);
  if (!found) return empty;
  const { start, map } = found;
  const rect = map.rectBetween(selection.$anchorCell.pos - start, selection.$headCell.pos - start);
  const columns = rect.top === 0 && rect.bottom === map.height ? range(rect.left, rect.right) : [];
  const rows = rect.left === 0 && rect.right === map.width ? range(rect.top, rect.bottom) : [];
  return { columns, rows, whole: columns.length === map.width && rows.length === map.height };
}
function range(from, to) {
  const out = [];
  for (let index = from; index < to; index++) out.push(index);
  return out;
}

// src/components/rich-text-editor/url.ts
var ALLOWED_PROTOCOLS = /* @__PURE__ */ new Set(["http:", "https:", "mailto:", "tel:"]);
var LINK_REL = "noopener noreferrer nofollow";
function normalizeHref(raw) {
  const trimmed = raw.trim();
  if (trimmed.length === 0) return "";
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) return trimmed;
  if (trimmed.startsWith("//") || trimmed.startsWith("/") || trimmed.startsWith("#")) return trimmed;
  return `https://${trimmed}`;
}
function safeHref(raw) {
  const href = normalizeHref(raw);
  if (href.length === 0) return null;
  const scheme = /^([a-zA-Z][a-zA-Z0-9+.-]*:)/.exec(href)?.[1];
  if (scheme === void 0) return href;
  return ALLOWED_PROTOCOLS.has(scheme.toLowerCase()) ? href : null;
}

// src/components/rich-text-editor/extensions.ts
var BLURRED_SELECTION_CLASS = "jz-rte-selection";
function buildExtensions(options) {
  const { placeholder, editable, maxLength } = options;
  return [
    StarterKit.configure({
      // **Taken out here and re-added extended below** — the only way to reach a schema FIELD on a
      // bundled member. `configure()` sets options; `excludes` is not one. See `engine.ts`.
      code: false,
      // Taken out for the same SHAPE of reason as `code` above, though the thing being reached for is
      // a PLUGIN rather than a schema field: `CodeBlockLowlight` is `CodeBlock.extend(…)` carrying one
      // decoration plugin, and `configure()` cannot add a plugin to a bundled member. Re-added below.
      codeBlock: false,
      // The line that shows where a dragged block will land. StarterKit enables the extension but its
      // default `color` is `currentColor`, which paints the drop indicator in the PROSE colour — a
      // near-black hairline that reads as a stray rule rather than as a target. Brand, and 2px, so it
      // is unmistakably an indicator. `var(--color-…)` rather than a literal because §7 forbids a raw
      // value in a component, and this option takes a CSS colour string rather than a class — the same
      // escape the task-list checkbox's `accent-[var(--color-bg-brand-solid)]` already uses.
      dropcursor: { color: token("bg-brand-solid"), width: 2 },
      link: {
        // In an editor a link click must place the caret, not navigate. Read-only is the opposite:
        // there the document is being CONSUMED, so a link should behave like a link.
        openOnClick: !editable,
        // Never let a pasted `javascript:` URL become a live mark. Tiptap's own default allowlist is
        // http/https/ftp/mailto/tel; naming it here means a future default change cannot widen ours.
        protocols: ["http", "https", "mailto", "tel"],
        autolink: true,
        HTMLAttributes: {
          // A new tab without `rel` leaks the referrer — the same invariant the link policy states
          // for nav components (AGENTS §4), applied to content the user authored.
          rel: LINK_REL
        }
      }
    }),
    Placeholder.configure({ placeholder: placeholder ?? "" }),
    Selection.configure({ className: BLURRED_SELECTION_CLASS }),
    /* ---------------------------------------------------------------- phase 3 · Tier 2 */
    TaskList,
    // A task under a task is what pressing `indent` inside one already implies, so the schema had
    // better allow it — otherwise the button is enabled and the command silently does nothing.
    TaskItem.configure({ nested: true }),
    // Only the two block types a caller can actually align. Adding `listItem` here would let a list
    // marker and its text disagree about which edge they hang from, and `image` is not a candidate at
    // all: `TextAlign` writes `style="text-align: …"` ON the node, and `text-align` on an `<img>`
    // positions nothing — an image is aligned by its own margins. It gets its own attribute below,
    // and the four align TOOLS reach both (see `tools.ts`).
    TextAlign.configure({ types: ["heading", "paragraph"] }),
    Superscript,
    Subscript,
    // **`inline: false` — an image is always its own block, and the reason is the LAYOUT vocabulary.**
    // (This replaces an earlier note claiming the reason was gapcursor reachability. That is backwards:
    // the gapcursor is a CONSEQUENCE of being a block — the caret cannot sit beside one — and an inline
    // image would need no gapcursor at all.)
    //
    // `data-width` is a percentage of the COLUMN and `data-align` is `margin-inline: auto`. Both are
    // block mechanisms: an inline image's alignment is its paragraph's `text-align`, and its width is
    // relative to nothing in particular. So `inline: true` would not extend the feature below — it
    // would need a SECOND, incompatible vocabulary for the same node, which is the "two ways to write
    // one thing" AGENTS §11 exists to prevent.
    //
    // The cost, measured rather than assumed (`image.test.ts` pins all three): an image inside a
    // paragraph is LIFTED out of it, so `<p>a <img> b</p>` becomes three blocks, `<p><img></p>` — the
    // shape most CMSes emit — leaves an empty paragraph behind, and an `<a>` wrapping an `<img>` used
    // to lose its href outright, because `link` is a MARK and a block node cannot carry one. The first
    // two are accepted; the third was a capability gap rather than a trade-off, and is what the `href`
    // attribute below exists for.
    //
    // `allowBase64: false` is the other load-bearing one: a pasted screenshot would otherwise inline a
    // megabyte of data URL into `value`, and `onChange` re-emits that entire string on every
    // subsequent keystroke.
    //
    // **`.extend()`, not a NodeView.** The two layout attributes need to reach the SCHEMA (a parse
    // rule and a render rule); the affordances that set them are overlays positioned against the
    // document, the way `DragHandle` already works. A NodeView would put a React tree inside every
    // image in every document — including a read-only one — to paint two grips that only ever exist
    // while one node is selected.
    //
    // Both `renderHTML`s return `{}` for the resting state rather than a `null` attribute value, and
    // that is what keeps an untouched image byte-identical to the HTML this component emitted before
    // this phase: a `data-align="null"` in every document would move every stored `value` and
    // every baseline. See `image.ts` for why the resting state is absence in the first place.
    //
    // **Upstream already declares `width` AND `height`, as raw presentational attributes** (read from
    // `@tiptap/extension-image` 3.30.1, not assumed — a test asserts it stays true). That is a
    // collision, not a coincidence, and both halves of it need answering:
    //
    // - our `width` SHADOWS theirs, which is the intent: one width vocabulary, closed and snapped and
    //   paintable, rather than a percentage step and a raw pixel count that can disagree in the same
    //   node (AGENTS §11 — two ways to write one thing);
    // - `height` is then declared away, because leaving it would let a document round-trip a raw
    //   `height="480"` that `jz-prose`'s `h-auto` overrides on screen and `sanitize.ts` strips on
    //   write — the editor and the renderer disagreeing about the same document, which is the one
    //   outcome this whole phase exists to prevent.
    //
    // The accepted cost, stated: a foreign document's `width="640"` is dropped rather than converted.
    // It cannot be converted — a pixel count means nothing without the column it was measured in, and
    // that column belongs to the site the document is being rendered on, not to the one it came from.
    Image$1.extend({
      addAttributes() {
        return {
          // `this.parent()` IS Tiptap's extend protocol — the config object's methods are invoked with
          // the extension as `this` — and dropping the call would silently delete `src`/`alt`/`title`
          // from the schema, i.e. every image in every document.
          // eslint-disable-next-line unicorn/no-this-outside-of-class -- see above.
          ...this.parent?.(),
          align: {
            default: null,
            // Normalised on the way IN, not stored verbatim — see `parseImageAlign`. A document from
            // another tool cannot smuggle a value the stylesheet has no rule for.
            parseHTML: (element) => parseImageAlign(element.getAttribute(IMAGE_ALIGN_ATTR)),
            renderHTML: (attributes) => attributes.align ? { [IMAGE_ALIGN_ATTR]: attributes.align } : {}
          },
          width: {
            default: null,
            parseHTML: (element) => parseImageWidth(element.getAttribute(IMAGE_WIDTH_ATTR)),
            renderHTML: (attributes) => attributes.width ? { [IMAGE_WIDTH_ATTR]: String(attributes.width) } : {}
          },
          /**
           * **Where a linked picture stores its destination.**
           *
           * A block node cannot carry the `link` MARK — marks live on inline content — so before this
           * attribute existed, `<a href="…"><img></a>` parsed to a bare `<img>` and the destination
           * was gone with no warning and no trace in `value`. That is not the inline-vs-block
           * trade-off (which is accepted, see the note above); it was a capability hole, and a banner
           * that links, a logo that links and a thumbnail that opens an article are all ordinary.
           *
           * Read from the WRAPPING anchor, not from the `<img>`: that is the shape every other
           * authoring tool emits, and it is what this node renders below, so a document round-trips
           * through itself. `safeHref` is the load-bearing part — see `url.ts` for why the image node
           * needs an allowlist the link mark gets from Tiptap for free.
           */
          href: {
            default: null,
            parseHTML: (element) => safeHref(element.parentElement?.closest("a")?.getAttribute("href") ?? ""),
            // Never an attribute ON the image — the node's `renderHTML` below turns it into a wrapper.
            // Left to the default, `href` would land on the `<img>`, where it means nothing and
            // `sanitize.ts` would strip it.
            renderHTML: () => ({})
          },
          // Declared purely to UNDECLARE it — see the note above. A `parseHTML` that always answers
          // `null` is how an inherited attribute is removed from the schema; deleting the key would
          // just fall back to the parent's definition.
          height: { default: null, parseHTML: () => null, renderHTML: () => ({}) }
        };
      },
      /**
       * The anchor wrapper — the only reason this node overrides `renderHTML` at all.
       *
       * `rel` is FORCED rather than stored, exactly as `extensions.ts` forces it on the link mark and
       * `sanitize.ts` forces it again on write: the value in a document is whatever the authoring tool
       * happened to write, and a missing `rel` leaks the referrer. `target` is deliberately absent, so
       * a linked picture opens in the same tab — the same answer our links already give.
       */
      renderHTML({ HTMLAttributes, node }) {
        const img = ["img", mergeAttributes(this.options.HTMLAttributes, HTMLAttributes)];
        const href = node.attrs.href;
        return href ? ["a", { href, rel: LINK_REL }, img] : img;
      }
    }).configure({ inline: false, allowBase64: false }),
    // `resizable: false` deliberately. The resize plugin paints a `.column-resize-handle` and wraps
    // the table in its own `TableView` div, and an affordance we do not paint is worse than one we do
    // not offer — the same reason the gapcursor's CSS is ours rather than imported. Column widths
    // still round-trip through the `<colgroup>`.
    //
    // **The node view is REPLACED, not removed, and that pair is load-bearing.** `resizable: false`
    // does not mean "no node view": `Table.addNodeView()` returns `null` only when `isResizable ||
    // !View`, and `View` defaults to `TableView` — so turning resizing off *installs* one, and that
    // class applies the node's attributes in its constructor only. See `ProseTableView`, which
    // declines the in-place update when the table's own markup changed and hands everything else to
    // upstream so the `<colgroup>` keeps tracking `colwidth`.
    TableKit.configure({ table: { resizable: false, View: ProseTableView } }),
    // What the table selection LOOKS like — the caret's cell, and the four edges of a selected
    // rectangle, as decorations `prose.ts` paints. Always mounted (the extension set's length must not
    // change with a prop) and inert outside a table; see `table-selection.ts`.
    TableSelectionMarks,
    /**
     * The table's LOOK — treatment on the table, fill and vertical alignment on every cell, plus the
     * `colwidth` writer that makes the three width steps reachable (`table-style.ts`).
     *
     * A global-attribute extension for the same reason `HrLayoutAttributes` below is one: an
     * attribute is a schema field, and `TableKit.configure()` sets OPTIONS. Mounting it separately
     * also keeps `TableKit` the single bundled table import this file documents.
     *
     * Always mounted, never behind a prop — the third time this file makes that call and the same
     * reason each time: a document that ARRIVES with a striped table must parse in every editor, and
     * a set whose LENGTH tracks a prop is a schema swapped under a live document (invariant 5).
     */
    TableStyleAttributes,
    /* ---------------------------------------------------------------- phase 5 · Tier 3 */
    // Our own node, not `@tiptap/extension-mention` — see `mention.ts` for why the package is
    // deliberately absent. Always mounted, like Placeholder: the extension set's LENGTH must not
    // change with a prop, because a set that grows or shrinks between renders is a different schema
    // and swapping schemas under a live document is worse than a wasted node type. Without the `@`
    // menu nothing can insert one; a document that ARRIVES with one still parses, which is the more
    // important half — a stored mention must not be silently dropped because the app that renders it
    // passes no `mentions` function.
    Mention,
    // Counts the document and, given a `limit`, refuses the transaction that would exceed it. The
    // word counter is replaced because upstream's default splits on a literal `" "`, so a line break
    // or a double space merges two words into one; `\s+` is what anybody reading "words" means.
    CharacterCount.configure({
      limit: maxLength ?? null,
      wordCounter: (text) => text.split(/\s+/).filter((word) => word !== "").length
    }),
    // The search DECORATION, always mounted for the same reason as `Mention`: a plugin holding an empty
    // term costs one `if` per transaction, while a set whose LENGTH depends on a prop is a schema that
    // changes under a live document. Nothing it does reaches the document — see `find.ts`.
    FindReplace,
    /* ---------------------------------------------------------------- phase 9 · colour */
    // Our own marks, not `@tiptap/extension-color` / `-highlight` — see `color.ts`. Always mounted,
    // for the third time and the same reason: a document that ARRIVES with a coloured run must parse
    // even in an editor whose `colors` prop is empty, and a set whose LENGTH tracks a prop is a
    // schema swapped under a live document.
    TextColor,
    Highlight,
    /**
     * Inline `code`, with its exclusion list narrowed from "everything" to "everything except a
     * colour" — decision E, and it needs a schema change rather than a UI one.
     *
     * Upstream's `excludes: "_"` is right about formatting and wrong about paint: a code run is
     * verbatim, so bold and italic inside it are meaningless, but a COLOUR is how the run is
     * displayed and not a claim about the code. Left alone, the mark produces the defect this
     * component has already paid for once with `indent` — with the caret inside a code run every
     * colour chip is live and every press does nothing, because `setMark` is refused by the schema
     * and refuses silently.
     *
     * It sits at the END of the array rather than beside its StarterKit siblings so it reads next
     * to the two marks it makes room for. **Array position is not the rank, though, and the rank is
     * load-bearing**: Tiptap orders the schema by `priority`, and a mark's rank decides which element
     * ends up outermost — which decides how many elements one marked range serializes to, which the
     * two gradient paints depend on. Both colour marks therefore declare a priority of their own; the
     * reasoning is written out at `COLOR_MARK_PRIORITY` in `color.ts`. (This clause used to say the
     * ordering "affects only the serialization nesting, which nothing here depends on" — it did.)
     */
    Code.extend({ excludes: CODE_EXCLUDES.join(" ") }),
    /**
     * The code BLOCK, taken out of StarterKit above and re-added with a highlighter.
     *
     * Same node name, same commands, same ` ``` ` input rule — it is `CodeBlock.extend(…)` — so
     * `toggleCodeBlock()`, `isActive("codeBlock")` and the toolbar's
     * `updateAttributes("codeBlock", { language })` all keep working untouched. What it adds is one
     * plugin emitting `Decoration.inline` spans, which is why the `language` attribute finally paints
     * something and why `value` is nevertheless byte-identical to what it was before (a decoration
     * never enters the document). `codeHighlighter` refuses auto-detection, so `plain` and an
     * unrecognised `language-*` both paint nothing — see `engine.ts`.
     *
     * Not gated behind a prop: highlighting is always on. A `highlight?: boolean` would change the
     * set's LENGTH between renders, which is invariant 5 at the top of this file.
     */
    CodeBlockLowlight.configure({ lowlight: codeHighlighter }),
    /* ---------------------------------------------------------------- the divider's own layout */
    /**
     * Texture, weight and colour on StarterKit's `horizontalRule` — three attributes, no new node.
     *
     * A global-attribute extension rather than a member taken out of `StarterKit.configure` and
     * re-added: `code` above has to make that trip because `excludes` is a schema FIELD, and there
     * is no equivalent here. See `hr.ts` for why the storage is two closed `data-*` sets plus the
     * colour cascade `color.ts` already owns.
     */
    HrLayoutAttributes
  ];
}
function useExtensions(placeholder, editable, maxLength) {
  return React23.useMemo(() => buildExtensions({ placeholder, editable, maxLength }), [placeholder, editable, maxLength]);
}
var BAR_SEAM2 = ruleEdge("line", "bottom");
var BAR2 = {
  sm: "flex flex-wrap items-center gap-1.5 px-2 py-1.5",
  md: "flex flex-wrap items-center gap-2 px-2.5 py-2",
  lg: "flex flex-wrap items-center gap-2 px-3 py-2"
};
var COUNT = "shrink-0 px-1 text-xs text-tertiary tabular-nums";
var FIELD = "w-40";
function useFindBar(options) {
  const { editor, enabled, containerRef } = options;
  const [open, setOpen] = React23.useState(false);
  React23.useEffect(() => {
    if (!enabled) setOpen(false);
  }, [enabled]);
  React23.useEffect(() => {
    if (!enabled || !editor) return;
    const container = containerRef.current;
    if (!container) return;
    const onKeyDown = (event) => {
      if (event.key !== "f" || !(event.metaKey || event.ctrlKey)) return;
      const target = event.target;
      if (!(target instanceof Node) || !container.contains(target)) return;
      event.preventDefault();
      event.stopPropagation();
      setOpen(true);
    };
    container.addEventListener("keydown", onKeyDown, { capture: true });
    return () => container.removeEventListener("keydown", onKeyDown, { capture: true });
  }, [enabled, editor, containerRef]);
  const onClose = React23.useCallback(() => setOpen(false), []);
  return { open: open && enabled, onClose };
}
function FindBar({ editor, state, size, labels }) {
  const { open, onClose } = state;
  const [term, setTerm] = React23.useState("");
  const [replacement, setReplacement] = React23.useState("");
  const barRef = React23.useRef(null);
  React23.useEffect(() => {
    if (!open) return;
    const field = barRef.current?.querySelector("input");
    if (!field) return;
    field.focus();
    field.select();
  }, [open]);
  React23.useEffect(() => {
    if (!open) {
      if (readFindState(editor).term !== "") setFindTerm(editor, "", false);
      return;
    }
    setFindTerm(editor, term, false);
  }, [editor, open, term]);
  const found = useEditorState({
    editor,
    selector: ({ editor: instance }) => {
      const current = instance ? readFindState(instance) : null;
      return { total: current?.matches.length ?? 0, index: current?.index ?? 0 };
    },
    equalityFn: (a, b) => a?.total === b?.total && a?.index === b?.index
  });
  if (!open) return null;
  const total = found?.total ?? 0;
  const position = total === 0 ? 0 : (found?.index ?? 0) + 1;
  const onFieldKeyDown = (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      editor.commands.focus();
      return;
    }
    if (event.key !== "Enter") return;
    event.preventDefault();
    stepFindMatch(editor, event.shiftKey ? -1 : 1);
  };
  return /* @__PURE__ */ jsxs("div", { ref: barRef, className: cn(BAR_SEAM2, BAR2[size]), role: "search", "aria-label": labels.findReplace, children: [
    /* @__PURE__ */ jsx(
      Input,
      {
        size: "sm",
        fullWidth: false,
        className: FIELD,
        "aria-label": labels.findLabel,
        placeholder: labels.findLabel,
        value: term,
        onChange: (event) => setTerm(event.target.value),
        onKeyDown: onFieldKeyDown
      }
    ),
    /* @__PURE__ */ jsx("span", { className: COUNT, children: labels.findCount({ position: String(position), total: String(total) }) }),
    /* @__PURE__ */ jsx(
      ButtonUtility,
      {
        size: "xs",
        icon: /* @__PURE__ */ jsx(ChevronUpIcon, { className: CONTROL_ICON.sm }),
        tooltip: labels.findPrevious,
        disabled: total === 0,
        onClick: () => stepFindMatch(editor, -1)
      }
    ),
    /* @__PURE__ */ jsx(
      ButtonUtility,
      {
        size: "xs",
        icon: /* @__PURE__ */ jsx(ChevronDownIcon, { className: CONTROL_ICON.sm }),
        tooltip: labels.findNext,
        disabled: total === 0,
        onClick: () => stepFindMatch(editor, 1)
      }
    ),
    /* @__PURE__ */ jsx(
      Input,
      {
        size: "sm",
        fullWidth: false,
        className: FIELD,
        "aria-label": labels.replaceLabel,
        placeholder: labels.replaceLabel,
        value: replacement,
        onChange: (event) => setReplacement(event.target.value),
        onKeyDown: onFieldKeyDown
      }
    ),
    /* @__PURE__ */ jsx(Button, { size: "sm", variant: "secondary", disabled: total === 0, onClick: () => replaceCurrent(editor, replacement), children: labels.replace }),
    /* @__PURE__ */ jsx(Button, { size: "sm", variant: "secondary", disabled: total === 0, onClick: () => replaceAllMatches(editor, replacement), children: labels.replaceAll }),
    /* @__PURE__ */ jsx(
      ButtonUtility,
      {
        size: "xs",
        className: "ml-auto",
        icon: /* @__PURE__ */ jsx(XIcon, { className: CONTROL_ICON.sm }),
        tooltip: labels.findClose,
        onClick: () => {
          onClose();
          editor.commands.focus();
        }
      }
    )
  ] });
}
var STRIP2 = "flex items-center";
var PREVIEW = "w-4";
var PREVIEW_ON = "[--rule:var(--color-fg-brand-secondary)]";
function RulePreview({ texture, thick, on }) {
  const weight = thick ? "thick" : "hairline";
  return /* @__PURE__ */ jsx("span", { "aria-hidden": true, className: cn(PREVIEW, ruleBox(texture, "y", weight), rulePaint({ texture, weight }), on && PREVIEW_ON) });
}
function HrToolbar({ editor, size, labels, onOpenPopover }) {
  const reading = useEditorState({
    editor,
    selector: ({ editor: instance }) => {
      const hr = instance ? selectedHr(instance) : void 0;
      return hr ? { pos: hr.pos, texture: hr.texture, thick: hr.weight === "thick" } : null;
    },
    equalityFn: (a, b) => a === null || b === null ? a === b : a.pos === b.pos && a.texture === b.texture && a.thick === b.thick
  });
  const fallback = selectedHr(editor);
  const pos = reading ? reading.pos : fallback?.pos ?? null;
  const texture = reading ? reading.texture : fallback?.texture ?? "line";
  const thick = reading ? reading.thick : fallback?.weight === "thick";
  const focused = useEditorFocus(editor);
  const posRef = React23.useRef(pos);
  posRef.current = pos;
  const anchor = React23.useMemo(() => createNodeAnchor(editor, () => posRef.current), [editor]);
  const [dismissed, setDismissed] = React23.useState(false);
  React23.useEffect(() => {
    setDismissed(false);
  }, [pos]);
  React23.useEffect(() => {
    if (editor.isDestroyed) return;
    const dom = editor.view.dom;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setDismissed(true);
    };
    dom.addEventListener("keydown", onKeyDown, { capture: true });
    return () => dom.removeEventListener("keydown", onKeyDown, { capture: true });
  }, [editor]);
  return /* @__PURE__ */ jsx(
    Popover,
    {
      open: pos !== null && focused && !dismissed,
      onOpenChange: (next) => {
        if (!next) setDismissed(true);
      },
      dismissible: false,
      anchor,
      autoFocus: false,
      side: "bottom",
      align: "start",
      size: "panel",
      padding: "none",
      className: "p-1",
      "aria-label": labels.hrToolbar,
      children: /* @__PURE__ */ jsxs(Toolbar.Root, { "aria-label": labels.hrToolbar, className: cn(STRIP2, BUBBLE_GAP[size]), children: [
        RULE_TEXTURES.map((member) => {
          const name = labels[HR_TEXTURE_LABELS[member]];
          return /* @__PURE__ */ jsx(TooltipExport, { content: name, children: /* @__PURE__ */ jsx(
            Toolbar.Button,
            {
              "aria-label": name,
              "aria-pressed": texture === member,
              className: cn(BUTTON, BUTTON_SIZE[size], texture === member && BUTTON_ON),
              onClick: () => applyHrLayout(editor, { texture: member }),
              ...preventFocusSteal,
              children: /* @__PURE__ */ jsx(RulePreview, { texture: member, on: texture === member })
            }
          ) }, member);
        }),
        /* @__PURE__ */ jsx(Separator, { orientation: "vertical", length: "full", className: "mx-1 self-stretch" }),
        /* @__PURE__ */ jsx(TooltipExport, { content: labels.hrThick, children: /* @__PURE__ */ jsx(
          Toolbar.Button,
          {
            "aria-label": labels.hrThick,
            "aria-pressed": thick,
            className: cn(BUTTON, BUTTON_SIZE[size], thick && BUTTON_ON),
            onClick: () => applyHrLayout(editor, { weight: thick ? "hairline" : "thick" }),
            ...preventFocusSteal,
            children: /* @__PURE__ */ jsx(RulePreview, { texture, thick: true, on: thick })
          }
        ) }),
        /* @__PURE__ */ jsx(Separator, { orientation: "vertical", length: "full", className: "mx-1 self-stretch" }),
        /* @__PURE__ */ jsx(TooltipExport, { content: labels.hrColor, children: /* @__PURE__ */ jsx(
          Toolbar.Button,
          {
            "aria-label": labels.hrColor,
            className: cn(BUTTON, BUTTON_SIZE[size], CONTROL_ICON[size]),
            onClick: () => onOpenPopover("hrColor"),
            ...preventFocusSteal,
            children: /* @__PURE__ */ jsx(PaletteIcon, { "aria-hidden": true })
          }
        ) })
      ] })
    }
  );
}
function currentImage(editor) {
  const attrs = editor.getAttributes("image");
  const src = attrs.src;
  if (typeof src !== "string" || src.length === 0) return void 0;
  const alt = attrs.alt;
  const href = attrs.href;
  return { src, alt: typeof alt === "string" ? alt : "", href: typeof href === "string" ? href : "" };
}
function ImagePopover({ editor, labels, open, onOpenChange, anchor }) {
  const [src, setSrc] = React23.useState("");
  const [alt, setAlt] = React23.useState("");
  const [href, setHref] = React23.useState("");
  const range2 = React23.useRef(null);
  const existing = open ? currentImage(editor) : void 0;
  const editedPos = React23.useRef(null);
  React23.useEffect(() => {
    if (!open) return;
    range2.current = saveRange(editor);
    editedPos.current = selectedImage(editor)?.pos ?? null;
    const image = currentImage(editor);
    setSrc(image?.src ?? "");
    setAlt(image?.alt ?? "");
    setHref(image?.href ?? "");
  }, [open, editor]);
  const refocus = React23.useRef(false);
  React23.useEffect(() => {
    if (open || !refocus.current) return;
    refocus.current = false;
    if (!editor.isDestroyed) editor.commands.focus();
  }, [open, editor]);
  const close = React23.useCallback(() => {
    refocus.current = true;
    onOpenChange(false);
  }, [onOpenChange]);
  const toLink = React23.useCallback(() => {
    const url = src.trim();
    if (url.length === 0) return;
    const saved = range2.current;
    if (saved) restoreRange(editor, saved);
    editor.chain().focus().insertContent({ type: "text", text: url, marks: [{ type: "link", attrs: { href: url } }] }).run();
    close();
  }, [editor, src, close]);
  const apply = React23.useCallback(() => {
    const url = src.trim();
    if (url.length === 0) return;
    const saved = range2.current;
    const attrs = { src: url, alt, href: safeHref(href) };
    if (editedPos.current !== null) {
      editor.chain().focus().setNodeSelection(editedPos.current).updateAttributes(IMAGE_NODE, attrs).run();
    } else {
      if (saved) restoreRange(editor, saved);
      editor.chain().focus().setImage(attrs).run();
    }
    close();
  }, [editor, src, alt, href, close]);
  const remove = React23.useCallback(() => {
    const saved = range2.current;
    if (saved) restoreRange(editor, saved);
    editor.chain().focus().deleteSelection().run();
    close();
  }, [editor, close]);
  return /* @__PURE__ */ jsx(
    Popover,
    {
      open,
      onOpenChange,
      anchor,
      title: existing ? labels.editImage : labels.image,
      side: "bottom",
      align: "start",
      size: "sm",
      footer: (
        // `flex-wrap` because this row carries three controls at the `sm` size once a picture is
        // selected, and a footer that overflows its panel is worse than one that takes two lines.
        /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
          existing ? /* @__PURE__ */ jsx(Button, { variant: "tertiary", size: "sm", onClick: remove, children: labels.imageRemove }) : null,
          existing ? /* @__PURE__ */ jsx(Button, { variant: "tertiary", size: "sm", onClick: toLink, disabled: src.trim().length === 0, children: labels.imageToLink }) : null,
          /* @__PURE__ */ jsx(Button, { className: "ml-auto", size: "sm", onClick: apply, disabled: src.trim().length === 0, children: labels.imageApply })
        ] })
      ),
      children: /* @__PURE__ */ jsxs("div", { className: "flex flex-col gap-3", children: [
        /* @__PURE__ */ jsx(
          Input,
          {
            label: labels.imageUrl,
            value: src,
            onChange: (event) => setSrc(event.target.value),
            placeholder: "https://example.com/photo.jpg",
            onKeyDown: (event) => {
              if (event.key === "Escape") {
                refocus.current = true;
                return;
              }
              if (event.key !== "Enter") return;
              event.preventDefault();
              apply();
            }
          }
        ),
        /* @__PURE__ */ jsx(
          Input,
          {
            label: labels.imageAlt,
            hint: labels.imageAltHint,
            value: alt,
            onChange: (event) => setAlt(event.target.value),
            onKeyDown: (event) => {
              if (event.key === "Escape") {
                refocus.current = true;
                return;
              }
              if (event.key !== "Enter") return;
              event.preventDefault();
              apply();
            }
          }
        ),
        /* @__PURE__ */ jsx(
          Input,
          {
            label: labels.imageHref,
            hint: labels.imageHrefHint,
            value: href,
            onChange: (event) => setHref(event.target.value),
            placeholder: "https://example.com",
            onKeyDown: (event) => {
              if (event.key === "Escape") {
                refocus.current = true;
                return;
              }
              if (event.key !== "Enter") return;
              event.preventDefault();
              apply();
            }
          }
        )
      ] })
    }
  );
}
var GRIP2 = "absolute z-2 w-1.5 cursor-ew-resize touch-none rounded-full bg-brand-solid ring-2 ring-bg-primary";
var GRIP_HEIGHT = 32;
var GRIP_MIN_HEIGHT = 12;
function readTarget(editor) {
  const image = selectedImage(editor);
  return image ? { pos: image.pos, align: image.align, width: image.width } : null;
}
function targetsEqual(a, b) {
  if (a === null || b === null) return a === b;
  return a.pos === b.pos && a.align === b.align && a.width === b.width;
}
function hostWidthOf(element) {
  let parent = element.parentElement;
  while (parent && getComputedStyle(parent).display === "inline") parent = parent.parentElement;
  if (!parent) return 0;
  const style = getComputedStyle(parent);
  return parent.clientWidth - Number.parseFloat(style.paddingLeft || "0") - Number.parseFloat(style.paddingRight || "0");
}
function imageElementAt(editor, pos) {
  if (editor.isDestroyed) return null;
  const node = editor.view.nodeDOM(pos);
  if (node instanceof HTMLImageElement) return node;
  return node instanceof HTMLElement ? node.querySelector("img") : null;
}
function naturalPercentOf(element, hostWidth) {
  if (hostWidth <= 0 || element.naturalWidth <= 0) return IMAGE_WIDTH_MAX;
  return element.naturalWidth / hostWidth * 100;
}
function ImageResizer({ editor, containerRef, labels, onAnnounce }) {
  const target = useEditorState({
    editor,
    selector: ({ editor: instance }) => instance ? readTarget(instance) : null,
    equalityFn: targetsEqual
  });
  const [box, setBox] = React23.useState(null);
  const preview = React23.useRef(null);
  const pos = target?.pos ?? null;
  React23.useEffect(() => {
    if (pos === null || editor.isDestroyed) {
      setBox(null);
      return;
    }
    const shell = containerRef.current;
    const element = imageElementAt(editor, pos);
    if (!shell || !element) {
      setBox(null);
      return;
    }
    const scroller = editor.view.dom.parentElement;
    const measure = () => {
      const rect = element.getBoundingClientRect();
      const shellRect = shell.getBoundingClientRect();
      setBox({ top: rect.top - shellRect.top, left: rect.left - shellRect.left, width: rect.width, height: rect.height });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    observer.observe(shell);
    scroller?.addEventListener("scroll", measure);
    return () => {
      observer.disconnect();
      scroller?.removeEventListener("scroll", measure);
    };
  }, [editor, containerRef, pos, target?.width, target?.align]);
  const announceWidth = React23.useCallback(
    (width) => {
      if (width < IMAGE_WIDTH_MIN) {
        onAnnounce(labels.imageNaturalWidth);
        return;
      }
      onAnnounce(labels.imageWidth({ width: `${width}%` }));
    },
    [labels, onAnnounce]
  );
  const pressedEdge = React23.useRef("right");
  const drag = useDrag({
    onStart: (point) => {
      const image = selectedImage(editor);
      if (!image) return null;
      const element = imageElementAt(editor, image.pos);
      if (!element) return null;
      const hostWidth = hostWidthOf(element);
      const startWidth = hostWidth > 0 ? element.getBoundingClientRect().width / hostWidth * 100 : IMAGE_WIDTH_MAX;
      const floor = imageWidthFloor(naturalPercentOf(element, hostWidth));
      preview.current = element;
      return { edge: pressedEdge.current, align: image.align, element, hostWidth, floor, origin: point, startWidth, width: startWidth };
    },
    onMove: (draft, point) => {
      const width = widthFromDrag({
        startWidth: draft.startWidth,
        dx: point.x - draft.origin.x,
        hostWidth: draft.hostWidth,
        align: draft.align,
        edge: draft.edge,
        floor: draft.floor
      });
      draft.element.style.width = `${width}%`;
      return { ...draft, width };
    },
    onEnd: (draft) => {
      applyImageWidth(editor, draft.width);
      draft.element.style.removeProperty("width");
      preview.current = null;
      announceWidth(draft.width);
    },
    onCancel: () => {
      preview.current?.style.removeProperty("width");
      preview.current = null;
    }
  });
  React23.useEffect(() => {
    if (editor.isDestroyed) return;
    const dom = editor.view.dom;
    const onKeyDown = (event) => {
      if (!event.shiftKey || event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      if (event.altKey || event.metaKey || event.ctrlKey) return;
      const image = selectedImage(editor);
      if (!image) return;
      const element = imageElementAt(editor, image.pos);
      if (!element) return;
      event.preventDefault();
      event.stopPropagation();
      const hostWidth = hostWidthOf(element);
      const current = image.width ?? (hostWidth > 0 ? element.getBoundingClientRect().width / hostWidth * 100 : IMAGE_WIDTH_MAX);
      const floor = imageWidthFloor(naturalPercentOf(element, hostWidth));
      const next = stepImageWidth(current, event.key === "ArrowRight" ? 1 : -1, floor);
      if (next === image.width || image.width === null && next < IMAGE_WIDTH_MIN) return;
      applyImageWidth(editor, next);
      announceWidth(next);
    };
    dom.addEventListener("keydown", onKeyDown, { capture: true });
    return () => dom.removeEventListener("keydown", onKeyDown, { capture: true });
  }, [editor, announceWidth]);
  if (!target || !box) return null;
  const height = Math.max(Math.min(GRIP_HEIGHT, box.height - 8), GRIP_MIN_HEIGHT);
  const centre = box.top + box.height / 2;
  return /* @__PURE__ */ jsx(Fragment, { children: resizeEdges(target.align).map((edge) => /* @__PURE__ */ jsx(
    "span",
    {
      "aria-hidden": true,
      className: cn(GRIP2),
      style: {
        top: centre - height / 2,
        left: edge === "left" ? box.left : box.left + box.width,
        height,
        // Centred on the edge itself, so the grip reads as belonging to it rather than sitting
        // just inside or just outside the picture.
        transform: "translateX(-50%)"
      },
      onMouseDown: (event) => {
        event.preventDefault();
        pressedEdge.current = edge;
        drag.handlers.onMouseDown(event);
      },
      onTouchStart: (event) => {
        pressedEdge.current = edge;
        drag.handlers.onTouchStart(event);
      }
    },
    edge
  )) });
}
var IMAGE_TOOLBAR_GROUPS = [["alignLeft", "alignCenter", "alignRight"], ["image"]];
function ImageToolbar({ editor, size, labels, snapshot, onOpenPopover }) {
  const pos = useEditorState({
    editor,
    selector: ({ editor: instance }) => instance ? selectedImage(instance)?.pos ?? null : null
  });
  const focused = useEditorFocus(editor);
  const posRef = React23.useRef(pos);
  posRef.current = pos;
  const anchor = React23.useMemo(() => createNodeAnchor(editor, () => posRef.current), [editor]);
  const [dismissed, setDismissed] = React23.useState(false);
  React23.useEffect(() => {
    setDismissed(false);
  }, [pos]);
  React23.useEffect(() => {
    if (editor.isDestroyed) return;
    const dom = editor.view.dom;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setDismissed(true);
    };
    dom.addEventListener("keydown", onKeyDown, { capture: true });
    return () => dom.removeEventListener("keydown", onKeyDown, { capture: true });
  }, [editor]);
  return /* @__PURE__ */ jsx(
    Popover,
    {
      open: pos !== null && focused && !dismissed,
      onOpenChange: (next) => {
        if (!next) setDismissed(true);
      },
      dismissible: false,
      anchor,
      autoFocus: false,
      side: "top",
      align: "center",
      size: "lg",
      padding: "none",
      className: "p-1",
      "aria-label": labels.imageToolbar,
      children: /* @__PURE__ */ jsx(
        ToolbarView,
        {
          editor,
          groups: IMAGE_TOOLBAR_GROUPS,
          size,
          labels,
          snapshot,
          disabled: false,
          surface: "bubble",
          ariaLabel: labels.imageToolbar,
          onOpenPopover
        }
      )
    }
  );
}

// src/components/rich-text-editor/labels.ts
var RICH_TEXT_EDITOR_LABELS = {
  /** The `role="toolbar"` container's accessible name. */
  toolbar: "Text formatting",
  /** The editable region itself, when the caller supplies no `label`/`aria-label`. */
  editor: "Rich text editor",
  /** The bubble strip's own name. **Distinct from {@link RICH_TEXT_EDITOR_LABELS.toolbar} on purpose**:
   *  with a `bubbleToolbar` configured there are two `role="toolbar"` regions on the page, and two of
   *  them answering to "Text formatting" is a landmark list a screen-reader user cannot navigate. */
  bubbleToolbar: "Selection formatting",
  /** The slash menu's `role="listbox"`. It is not "Commands" — the name has to say how it was reached,
   *  because it is the only surface here a user opens by typing a punctuation mark. */
  slashMenu: "Insert block",
  /** The `@` menu's `role="listbox"`. */
  mentionMenu: "Mention someone",
  /** Shown in the `@` menu while the caller's `mentions` function has not answered yet. */
  mentionLoading: "Searching\u2026",
  /** Shown when it answered with nobody. **The one status message that is not optional**: an empty
   *  directory result is an ANSWER, and a surface that closed instead would read as the feature being
   *  broken. The SLASH menu still has no equivalent — there, no rows means the character was prose. */
  mentionEmpty: "No matches",
  /* ------------------------------------------------------------------ marks */
  bold: "Bold",
  italic: "Italic",
  underline: "Underline",
  strike: "Strikethrough",
  clearFormat: "Clear formatting",
  /* ------------------------------------------------------------------ blocks */
  /** The block-type `<Select>`'s accessible name. */
  blockType: "Text style",
  paragraph: "Paragraph",
  heading1: "Heading 1",
  heading2: "Heading 2",
  heading3: "Heading 3",
  bulletList: "Bulleted list",
  orderedList: "Numbered list",
  indent: "Increase indent",
  outdent: "Decrease indent",
  /* ------------------------------------------------------------------ link */
  link: "Link",
  /** The popover's own heading, when editing an existing link rather than adding one. */
  editLink: "Edit link",
  /** The URL field's visible label. */
  linkUrl: "URL",
  /** Confirm button in the link popover. */
  linkApply: "Apply",
  /** Removes the mark without touching the text it covered. */
  linkRemove: "Remove link",
  /** Opens the current target in a new tab. */
  linkOpen: "Open link",
  /** The strip that appears over a link the caret is sitting in. **Distinct from every other toolbar
   *  name in this table on purpose**, on the grounds {@link RICH_TEXT_EDITOR_LABELS.bubbleToolbar}
   *  gives: two `role="toolbar"` regions answering to one name is a landmark list nobody can
   *  navigate. "Actions" rather than "Link", which is already the TOOL's name. */
  linkToolbar: "Link actions",
  /* ------------------------------------------------------------------ blocks · Tier 2 */
  blockquote: "Quote",
  hr: "Divider",
  code: "Inline code",
  codeBlock: "Code block",
  /** The code-block language `<Select>`'s accessible name. The language NAMES themselves are not copy
   *  — they are proper nouns, and live in `CODE_LANGUAGES` (see its TSDoc). */
  codeLanguage: "Code language",
  /** The `plain` member's display name — the one language option that IS a word rather than a name. */
  codeLanguagePlain: "Plain text",
  taskList: "Task list",
  /* ------------------------------------------------------------------ alignment */
  alignLeft: "Align left",
  alignCenter: "Align center",
  alignRight: "Align right",
  alignJustify: "Justify",
  /* ------------------------------------------------------------------ scripts */
  superscript: "Superscript",
  subscript: "Subscript",
  /* ------------------------------------------------------------------ colour */
  /** The text-colour tool's accessible name and its popover's heading. */
  textColor: "Text colour",
  /** The highlight tool's. */
  highlight: "Highlight",
  /**
   * The "no colour" chip in each grid, and it is a REMOVE rather than a colour — the only way back
   * without it is Clear formatting, which also takes bold and italic with it.
   *
   * One key for both grids on purpose: a chip that removes a text colour and one that removes a
   * highlight say the same word in every language this could be translated into, and two keys would
   * be two things to keep in step for no gain.
   */
  colorNone: "None",
  /**
   * How a colour chip announces itself — the swatch is a coloured square with no text, so this is
   * its whole accessible name.
   *
   * A `Label<Ctx>` rather than a plain string because the colour's own name is the hole in the
   * sentence, and that name may be the CALLER's (a custom `{ name, label }` slot brings its own
   * label, which arrives here as `ctx.color`). The ctx carries an already-DISPLAY string, never a
   * token or a hue id — formatting is the component's decision and the label only orders words.
   */
  colorSwatch: (ctx) => `Text colour ${ctx.color}`,
  /** The highlight grid's equivalent. Separate from {@link colorSwatch} because the two grids are on
   *  screen at different times and "Highlight blue" is not "Text colour blue". */
  markSwatch: (ctx) => `Highlight ${ctx.color}`,
  /** The cell grid's equivalent. A third key rather than reusing {@link markSwatch}, even though the
   *  two grids paint from the SAME `--color-prose-*-mark` roles: what is being coloured is a table
   *  cell, not a run of text, and "Highlight blue" over a cell would name the wrong object. */
  cellSwatch: (ctx) => `Cell fill ${ctx.color}`,
  /**
   * The two group headings in the colour surface.
   *
   * `colorPalette` names the chips the SITE chose (`colors`); `colorCustom` names everything else —
   * a literal already in the document, one the caller passed, and one saved this session. "Custom"
   * rather than "Recent" or "In document" because it is the only word true of all three sources, and
   * it is also what the second pane is: the same word does both jobs, so a reader who presses `+`
   * lands somewhere that is still called what they pressed.
   */
  colorPalette: "Palette",
  colorCustom: "Custom",
  /**
   * The `+` that opens the picker.
   *
   * Its visible text is the picker's own `add` ("Add"), because the button belongs to the row it
   * sits in — but "Add" alone is not a name a screen-reader user can act on when the same panel also
   * offers eight colours, so the accessible name says what is added.
   */
  colorAddCustom: "Add a custom colour",
  /** Back to the swatch groups. The picker pane is a SECOND pane of the same popover, not a second
   *  popover — so the way out of it is Back, and Esc still closes the whole thing. */
  colorBack: "Back",
  /* The eight names the library ships. They are COPY — a chip announces them and nothing else names
   * the colour — so they are translatable, unlike the stored name itself, which is a class fragment
   * and part of the document. A caller's own colour brings its label as a prop instead
   * (`ProseColorSlot.label`), because the library cannot default a word for a colour it does not
   * ship. */
  colorNeutral: "Grey",
  colorBrand: "Brand",
  colorRed: "Red",
  colorAmber: "Amber",
  colorGreen: "Green",
  colorBlue: "Blue",
  colorPurple: "Purple",
  colorPink: "Pink",
  /* ------------------------------------------------------------------ image */
  image: "Image",
  /** The popover's heading when an image is already selected. */
  editImage: "Edit image",
  imageUrl: "Image URL",
  /** The alt field's visible label. Deliberately not marked optional in the copy: an empty alt is a
   *  decision (a decorative image), and the hint below says so. */
  imageAlt: "Alt text",
  imageAltHint: "Describe the image for screen readers. Leave empty if it is decorative.",
  imageApply: "Insert",
  imageRemove: "Remove image",
  /** Turns the picture back into a text link to its own URL — the discoverable form of the undo that
   *  a paste already offers, for anyone who does not know ⌘Z reverts a transformation before it
   *  reverts content. Deliberately NOT worded like `imageHref` below: that one says where a picture
   *  NAVIGATES when clicked, this one says the picture should not be a picture at all. */
  imageToLink: "Replace with link",
  /** Where the picture goes when clicked. Its own field rather than the link tool, because a picture is
   *  a block and cannot carry the link MARK — see `extensions.ts`. */
  imageHref: "Link to",
  imageHrefHint: "Optional. Leave empty for a picture that is not a link.",
  /** Announced when a pasted URL turned out to be an image and the link was swapped for one. The
   *  document changed without the user acting — a few hundred milliseconds after they pasted — so it
   *  is the one edit in this component that owes a live region. */
  imagePasteReplaced: "Pasted link replaced with an image.",
  /** The strip that appears over a selected picture. **Distinct from both other toolbars on purpose**,
   *  for the reason {@link RICH_TEXT_EDITOR_LABELS.bubbleToolbar} gives: two regions answering to one
   *  name is two regions a screen-reader user cannot tell apart. */
  imageToolbar: "Image layout",
  /**
   * Announced after a resize — by drag or by `Shift`+arrow — because the width is the one thing about
   * the picture that changed and nothing on screen says it in words.
   *
   * `ctx.width` arrives **already formatted**, as a display string. Formatting a percentage is the
   * component's decision (it owns the locale), and a label only orders the words around it — see
   * `docs/i18n-policy.md`.
   */
  imageWidth: (ctx) => `Image width ${ctx.width}`,
  /** The other end of the same announcement: a picture narrower than the smallest painted step carries
   *  no width at all, so there is no percentage to read out — see `applyImageWidth`. */
  imageNaturalWidth: "Image at its natural size",
  /* ------------------------------------------------------------------ the view */
  /** The full-screen toggle's name — and it does NOT flip to "Exit full screen" when it is on. The
   *  button carries `aria-pressed`, which is what states the mode, and a control that renames itself
   *  on press is one a screen-reader user cannot find twice. The GLYPH flips (see `ToolSpec.iconActive`),
   *  because sighted users read the arrows as the action rather than the state. */
  fullscreen: "Full screen",
  /* ------------------------------------------------------------------ table */
  table: "Table",
  tableRows: "Rows",
  tableColumns: "Columns",
  tableHeaderRow: "Header row",
  tableInsert: "Insert table",
  /** **Level 1 of the table menu — the four group names**, which are also the tooltips on the floating
   *  strip's four group triggers. Each one names the AXIS PAIR rather than the group's internal key
   *  ("Insert row or column", not "Insert"): a submenu row and a tooltip are both read on their own,
   *  with nothing beside them to say what is being inserted. */
  tableGroupInsert: "Insert row or column",
  tableGroupDelete: "Delete row or column",
  tableGroupCells: "Merge or split cells",
  tableGroupHeader: "Header row or column",
  tableAddRowBefore: "Add row above",
  tableAddRowAfter: "Add row below",
  tableAddColumnBefore: "Add column left",
  tableAddColumnAfter: "Add column right",
  tableDeleteRow: "Delete row",
  tableDeleteColumn: "Delete column",
  tableMergeCells: "Merge cells",
  tableSplitCell: "Split cell",
  /** The two header toggles. Distinct from {@link tableHeaderRow}, which names the CHECKBOX in the
   *  insert grid ("should the table I am about to make have one") — this one names the op that turns
   *  an existing row into a header and back, and a translation that reused the noun would read as a
   *  state rather than an action. */
  tableToggleHeaderRow: "Toggle header row",
  tableToggleHeaderColumn: "Toggle header column",
  tableDelete: "Delete table",
  /**
   * The three grips — a bar per column along the table's top edge, one per row down its left, and the
   * corner that takes every cell.
   *
   * A `Label<Ctx>` for the two that name a band, because the band's NUMBER is the hole in the sentence
   * and a `{token}` grammar could not express a language that orders it differently. The ctx carries an
   * already-formatted display string (the component decides that it is 1-based and how it is written),
   * never an index — same rule the colour swatch labels follow.
   */
  tableSelectColumn: (ctx) => `Select column ${ctx.index}`,
  tableSelectRow: (ctx) => `Select row ${ctx.index}`,
  /** The corner grip. "All cells" rather than "table": what it selects is every CELL, which is what the
   *  ops act on — selecting the table as a NODE is a different thing this does not do. */
  tableSelectAll: "Select all cells",
  /** The floating strip under a table the caret is inside. A SECOND `role="toolbar"` on the page, so it
   *  must not answer to the band's name — two toolbars called "Text formatting" is a list a screen
   *  reader user cannot navigate. Same rule as `bubbleToolbar` / `imageToolbar` / `linkToolbar`. */
  /** **Level 1 · the two style groups.** They name an axis pair for the reason the four structural
   *  groups do — a submenu row and a strip tooltip are both read with nothing beside them. */
  tableGroupMove: "Move row or column",
  tableGroupStyle: "Table style",
  tableMoveRowUp: "Move row up",
  tableMoveRowDown: "Move row down",
  tableMoveColumnLeft: "Move column left",
  tableMoveColumnRight: "Move column right",
  /** The three sub-headings inside the style group. Each names the axis, so the members below it can
   *  be one word each without losing what they are one word ABOUT. */
  /** Heading for the treatment cluster. "Table" rather than "Rows": the axis decides how the whole
   *  grid is ruled — `Grid` is not a statement about rows at all — and the members below it are the
   *  three looks. */
  tableTreatment: "Table",
  tableCellAlign: "Vertical alignment",
  tableColumnWidth: "Column width",
  /** The treatment members. "Grid" is the resting state and has a real name for the reason the union
   *  does (AGENTS §4 — the neither state gets a name), so a reader can choose it back deliberately
   *  rather than hunting for an off switch. */
  tableTreatmentGrid: "Grid",
  tableTreatmentStriped: "Striped",
  tableTreatmentPlain: "Plain",
  tableAlignTop: "Top",
  tableAlignMiddle: "Middle",
  tableAlignBottom: "Bottom",
  tableWidthAuto: "Auto",
  tableWidthNarrow: "Narrow",
  tableWidthWide: "Wide",
  /** The colour surface a cell opens — the THIRD target of the one shared grid, after the two text
   *  marks and the divider. It names what is filled ("Cell"), never how, because the same surface
   *  offers a palette name, a literal and a gradient. */
  tableCellFill: "Cell fill",
  tableToolbar: "Table controls",
  /* ------------------------------------------------------------------ the divider's own strip */
  /** The floating strip over a selected divider — a FIFTH `role="toolbar"` on the page, so it takes a
   *  distinct name for the reason every sibling above does. "Divider" alone is already the TOOL's
   *  name ({@link RICH_TEXT_EDITOR_LABELS.hr}), same collision `linkToolbar` avoids. */
  hrToolbar: "Divider options",
  /** The three textures. They are the HOUSE vocabulary's members (`src/lib/rule.ts`), so the words
   *  here name what a reader sees rather than translating the code's spelling: `line` is drawn solid,
   *  and "Solid" is what every other editor calls it. */
  hrTextureLine: "Solid",
  hrTextureDashed: "Dashed",
  hrTextureDot: "Dotted",
  /** The weight toggle. One button rather than a hairline/thick pair, because the axis has exactly
   *  two steps and the resting one needs no button of its own to return to. */
  hrThick: "Thick",
  /** The divider's colour surface. Distinct from {@link RICH_TEXT_EDITOR_LABELS.textColor} because the
   *  two write different things — a run's colour and a rule's — and a shared word would name one
   *  popover for both. */
  hrColor: "Divider colour",
  /* ------------------------------------------------------------------ history */
  undo: "Undo",
  redo: "Redo",
  /** The drag handle's accessible name. It is a real `<button>`, so it is reachable by keyboard and
   *  announces itself; pressing it selects the block, which is the keyboard-usable half of a feature
   *  whose main gesture is a mouse drag. */
  dragBlock: "Drag to move block",
  /* ------------------------------------------------------------------ find & replace */
  /** The band's `role="search"` region. */
  findReplace: "Find and replace",
  /** The search field's accessible name AND its placeholder — the same word does both jobs here, and
   *  a placeholder that repeats a visible label is the correct pattern for a control with no room for
   *  one. */
  findLabel: "Find",
  replaceLabel: "Replace with",
  /** The `n of m` readout. A function, because the two numbers arrive already formatted and a
   *  translation may want them in the other order. */
  findCount: (ctx) => `${ctx.position} of ${ctx.total}`,
  findPrevious: "Previous match",
  findNext: "Next match",
  /** The button that replaces the CURRENT match only. */
  replace: "Replace",
  replaceAll: "Replace all",
  findClose: "Close find",
  /* ------------------------------------------------------------------ counts */
  /**
   * The character and word readouts, and the limited form of the first.
   *
   * **Functions, because a count is a sentence with a hole in it** — and the hole carries an
   * already-FORMATTED string, never the raw number (`docs/i18n-policy.md`). The component owns the
   * formatting because it owns the locale; the label only decides where the number sits and what the
   * word around it is. That is also what makes a plural rule expressible: an override can call
   * `Intl.PluralRules` on its own, which a `{count} characters` token grammar could not.
   */
  characterCount: (ctx) => `${ctx.count} characters`,
  wordCount: (ctx) => `${ctx.count} words`,
  /** The limited form. Deliberately not "N characters of M": the readout sits under a live editor and
   *  is read at a glance, so it is a fraction. */
  characterLimit: (ctx) => `${ctx.count} / ${ctx.limit}`,
  /** The counter strip's own accessible name — it is a `role="status"`, so it needs one to be
   *  navigable rather than announced as a bare number. */
  counter: "Document length",
  /**
   * How a shortcut is appended to a control's name in its tooltip — NOT in its accessible name.
   *
   * A screen reader already announces the key binding from the platform, so folding it into
   * `aria-label` would make every button announce its shortcut twice. This key exists so the
   * bracketing punctuation is translatable; the keys themselves are not copy (see the header).
   */
  shortcut: (ctx) => `${ctx.name} (${ctx.keys})`
};
function LinkPopover({ editor, labels, open, onOpenChange, anchor }) {
  const [href, setHref] = React23.useState("");
  const range2 = React23.useRef(null);
  const existing = open ? currentLinkHref(editor) : void 0;
  React23.useEffect(() => {
    if (!open) return;
    range2.current = saveRange(editor);
    setHref(currentLinkHref(editor) ?? "");
  }, [open, editor]);
  const refocus = React23.useRef(false);
  React23.useEffect(() => {
    if (open || !refocus.current) return;
    refocus.current = false;
    if (!editor.isDestroyed) editor.commands.focus();
  }, [open, editor]);
  const close = React23.useCallback(() => {
    refocus.current = true;
    onOpenChange(false);
  }, [onOpenChange]);
  const apply = React23.useCallback(() => {
    const next = normalizeHref(href);
    const saved = range2.current;
    if (saved) restoreRange(editor, saved);
    if (next.length === 0) {
      editor.chain().focus().unsetLink().run();
    } else if (saved?.empty && linkRangeAt(editor) !== null) {
      editor.chain().focus().extendMarkRange("link").setLink({ href: next }).setTextSelection(saved.from).run();
    } else if (saved?.empty) {
      editor.chain().focus().insertContent({ type: "text", text: next, marks: [{ type: "link", attrs: { href: next } }] }).run();
    } else {
      editor.chain().focus().setLink({ href: next }).run();
    }
    close();
  }, [editor, href, close]);
  const remove = React23.useCallback(() => {
    const saved = range2.current;
    if (saved) restoreRange(editor, saved);
    editor.chain().focus().extendMarkRange("link").unsetLink().run();
    close();
  }, [editor, close]);
  return /* @__PURE__ */ jsx(
    Popover,
    {
      open,
      onOpenChange,
      anchor,
      title: existing ? labels.editLink : labels.link,
      side: "bottom",
      align: "start",
      size: "sm",
      footer: /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
        existing ? /* @__PURE__ */ jsx(Button, { variant: "tertiary", size: "sm", onClick: remove, children: labels.linkRemove }) : null,
        /* @__PURE__ */ jsx(Button, { size: "sm", onClick: apply, children: labels.linkApply })
      ] }),
      children: /* @__PURE__ */ jsx(
        Input,
        {
          label: labels.linkUrl,
          value: href,
          onChange: (event) => setHref(event.target.value),
          placeholder: "https://example.com",
          onKeyDown: (event) => {
            if (event.key === "Escape") {
              refocus.current = true;
              return;
            }
            if (event.key !== "Enter") {
              return;
            }
            event.preventDefault();
            apply();
          }
        }
      )
    }
  );
}
var READOUT = "min-w-0 max-w-56 truncate px-1.5 text-secondary";
function readingsEqual(a, b) {
  const left = a?.link ?? null;
  const right = b?.link ?? null;
  if (left === null || right === null) return left === right;
  return left.from === right.from && left.to === right.to && left.href === right.href;
}
function LinkToolbar({ editor, size, labels, onOpenPopover }) {
  const reading = useEditorState({
    editor,
    selector: ({ editor: instance }) => ({ link: instance ? linkRangeAt(instance) : null }),
    equalityFn: readingsEqual
  });
  const range2 = reading ? reading.link : linkRangeAt(editor);
  const focused = useEditorFocus(editor);
  const { from = -1, to = -1, href = "" } = range2 ?? {};
  const rangeRef = React23.useRef(range2);
  rangeRef.current = range2;
  const anchor = React23.useMemo(() => createRangeAnchor(editor, () => rangeRef.current), [editor]);
  const [dismissed, setDismissed] = React23.useState(false);
  React23.useEffect(() => {
    setDismissed(false);
  }, [from, to]);
  React23.useEffect(() => {
    if (editor.isDestroyed) return;
    const dom = editor.view.dom;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setDismissed(true);
    };
    dom.addEventListener("keydown", onKeyDown, { capture: true });
    return () => dom.removeEventListener("keydown", onKeyDown, { capture: true });
  }, [editor]);
  const destination = href.length > 0 ? safeHref(href) : null;
  const linkElement = useLinkElement(destination ?? void 0, { target: "_blank" });
  const edit = React23.useCallback(() => onOpenPopover("link"), [onOpenPopover]);
  const remove = React23.useCallback(() => {
    editor.chain().focus().extendMarkRange("link").unsetLink().run();
  }, [editor]);
  return /* @__PURE__ */ jsx(
    Popover,
    {
      open: range2 !== null && focused && !dismissed,
      onOpenChange: (next) => {
        if (!next) setDismissed(true);
      },
      dismissible: false,
      anchor,
      autoFocus: false,
      side: "bottom",
      align: "start",
      size: "lg",
      padding: "none",
      className: "p-1",
      "aria-label": labels.linkToolbar,
      children: /* @__PURE__ */ jsxs(Toolbar.Root, { "aria-label": labels.linkToolbar, className: cn("flex max-w-full flex-nowrap items-center", BUBBLE_GAP[size]), children: [
        /* @__PURE__ */ jsx("span", { className: cn(READOUT, CONTROL_TEXT[size]), children: href }),
        linkElement ? /* @__PURE__ */ jsx(TooltipExport, { content: labels.linkOpen, children: /* @__PURE__ */ jsx(
          Toolbar.Link,
          {
            render: React23.cloneElement(linkElement, { target: "_blank", rel: LINK_REL }),
            "aria-label": labels.linkOpen,
            className: cn(BUTTON, BUTTON_SIZE[size], CONTROL_ICON[size]),
            ...preventFocusSteal,
            children: /* @__PURE__ */ jsx(ExternalLinkIcon, { "aria-hidden": true })
          }
        ) }) : null,
        /* @__PURE__ */ jsx(TooltipExport, { content: labels.editLink, children: /* @__PURE__ */ jsx(Toolbar.Button, { "aria-label": labels.editLink, className: cn(BUTTON, BUTTON_SIZE[size], CONTROL_ICON[size]), onClick: edit, ...preventFocusSteal, children: /* @__PURE__ */ jsx(PencilIcon, { "aria-hidden": true }) }) }),
        /* @__PURE__ */ jsx(TooltipExport, { content: labels.linkRemove, children: /* @__PURE__ */ jsx(
          Toolbar.Button,
          {
            "aria-label": labels.linkRemove,
            className: cn(BUTTON, BUTTON_SIZE[size], CONTROL_ICON[size]),
            onClick: remove,
            ...preventFocusSteal,
            children: /* @__PURE__ */ jsx(Unlink2Icon, { "aria-hidden": true })
          }
        ) })
      ] })
    }
  );
}

// src/components/rich-text-editor/suggestion.ts
var MAX_QUERY = 24;
var TRIGGER_PATTERN = {
  "/": /(?:^|\s)\/([^\s/]*)$/,
  "@": /(?:^|\s)@([^\s@]*)$/
};
function readTriggerQuery(editor, trigger) {
  if (editor.isDestroyed) return null;
  const { selection } = editor.state;
  if (!selection.empty) return null;
  if (editor.view.composing) return null;
  const { $from } = selection;
  const parent = $from.parent;
  if (!parent.isTextblock) return null;
  if (parent.type.spec.code === true) return null;
  if (($from.nodeBefore ?? $from.nodeAfter)?.marks.some((mark) => mark.type.spec.code) === true) return null;
  const before = parent.textBetween(0, $from.parentOffset, void 0, "\uFFFC");
  const match = TRIGGER_PATTERN[trigger].exec(before);
  if (!match) return null;
  const query = match[1] ?? "";
  if (query.length > MAX_QUERY) return null;
  return { from: $from.pos - query.length - 1, to: $from.pos, query };
}
function triggerQueriesEqual(a, b) {
  if (a === null || b === null) return a === b;
  return a.from === b.from && a.to === b.to && a.query === b.query;
}
var MENU_KEYS = /* @__PURE__ */ new Set(["ArrowDown", "ArrowUp", "Enter", "Tab", "Escape"]);
function useTriggerQuery(editor, enabled, trigger) {
  return useEditorState({
    editor,
    selector: ({ editor: instance }) => instance && enabled ? readTriggerQuery(instance, trigger) : null,
    equalityFn: triggerQueriesEqual
  });
}
function useSuggestionMenu(options) {
  const { editor, enabled, trigger, query, rows, containerRef, pending = false, emptyMessage, loadingMessage, ariaLabel, onCommit } = options;
  const listId = React23.useId();
  const hasQuery = query !== null;
  const queryText = query?.query ?? "";
  const [dismissedAt, setDismissedAt] = React23.useState(null);
  React23.useEffect(() => {
    if (!hasQuery) setDismissedAt(null);
  }, [hasQuery]);
  const [activeIndex, setActiveIndex] = React23.useState(0);
  React23.useEffect(() => {
    setActiveIndex(0);
  }, [queryText]);
  const hasStatusRow = pending || emptyMessage !== void 0;
  const open = enabled && hasQuery && query.from !== dismissedAt && (rows.length > 0 || hasStatusRow);
  const active = rows.length === 0 ? 0 : Math.min(activeIndex, rows.length - 1);
  const queryRef = React23.useRef(query);
  queryRef.current = query;
  const anchor = React23.useMemo(
    () => editor ? (
      // Anchored to the trigger itself, collapsed — not to the query text, which grows to the right
      // as the user types and would drag the surface with it.
      createRangeAnchor(editor, () => {
        const current = queryRef.current;
        return current ? { from: current.from, to: current.from } : null;
      })
    ) : null,
    [editor]
  );
  const onSelect = React23.useCallback(
    (row) => {
      if (!editor) return;
      const current = readTriggerQuery(editor, trigger);
      if (current) editor.chain().focus().deleteRange({ from: current.from, to: current.to }).run();
      onCommit(row, editor);
    },
    [editor, trigger, onCommit]
  );
  const onDismiss = React23.useCallback(() => {
    setDismissedAt(queryRef.current?.from ?? null);
  }, []);
  React23.useEffect(() => {
    if (!open || !editor) return;
    const container = containerRef.current;
    if (!container) return;
    const onKeyDown = (event) => {
      const target = event.target;
      if (!(target instanceof Node) || !editor.view.dom.contains(target)) return;
      if (!MENU_KEYS.has(event.key)) return;
      if (rows.length === 0 && event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      switch (event.key) {
        case "ArrowDown": {
          setActiveIndex((index) => (index + 1) % rows.length);
          return;
        }
        case "ArrowUp": {
          setActiveIndex((index) => (index - 1 + rows.length) % rows.length);
          return;
        }
        case "Escape": {
          onDismiss();
          return;
        }
        default: {
          const row = rows[active];
          if (row) onSelect(row);
        }
      }
    };
    container.addEventListener("keydown", onKeyDown, { capture: true });
    return () => container.removeEventListener("keydown", onKeyDown, { capture: true });
  }, [open, editor, containerRef, rows, active, onSelect, onDismiss]);
  const activeRow = rows[active];
  const activeId = open && activeRow ? rowId(listId, activeRow) : void 0;
  return {
    open,
    rows,
    activeIndex: active,
    activeId,
    listId,
    anchor: anchor ?? void 0,
    pending,
    emptyMessage,
    loadingMessage,
    ariaLabel,
    onSelect,
    onHover: setActiveIndex,
    onDismiss
  };
}
function rowId(listId, row) {
  return `${listId}-${row.id}`;
}
function useActiveDescendant(editor, activeId, listId) {
  React23.useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    const dom = editor.view.dom;
    if (!activeId || !listId) {
      dom.removeAttribute("aria-activedescendant");
      dom.removeAttribute("aria-controls");
      return;
    }
    dom.setAttribute("aria-activedescendant", activeId);
    dom.setAttribute("aria-controls", listId);
  }, [editor, activeId, listId]);
}
var ROW = "flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm text-secondary select-none [&>svg]:size-4 [&>svg]:shrink-0";
var ROW_ACTIVE = "bg-secondary text-secondary_hover";
var STATUS_ROW = "px-2 py-1.5 text-sm text-tertiary";
var ROW_LEADING = "size-4 items-center justify-center";
var ROW_HINT = "ml-auto truncate pl-2 text-xs text-quaternary";
function SuggestionMenu({ state }) {
  const { open, rows, activeIndex, listId, anchor, pending, emptyMessage, loadingMessage, ariaLabel, onSelect, onHover, onDismiss } = state;
  const listRef = React23.useRef(null);
  React23.useEffect(() => {
    if (!open) return;
    const row = listRef.current?.children[activeIndex];
    if (row instanceof HTMLElement) row.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex]);
  const status = rows.length > 0 ? null : pending ? loadingMessage : emptyMessage;
  return /* @__PURE__ */ jsxs(
    Popover,
    {
      open,
      onOpenChange: (next) => {
        if (!next) onDismiss();
      },
      anchor,
      autoFocus: false,
      side: "bottom",
      align: "start",
      size: "sm",
      padding: "none",
      className: "max-h-72 overflow-y-auto p-1",
      "aria-label": ariaLabel,
      children: [
        status === null ? null : (
          // `aria-live` deliberately absent: the region already carries `aria-activedescendant`, and a
          // live region that announces "Searching…" on every keystroke talks over the user's own typing.
          /* @__PURE__ */ jsx("div", { className: STATUS_ROW, children: status })
        ),
        /* @__PURE__ */ jsx("div", { ref: listRef, id: listId, role: "listbox", "aria-label": ariaLabel, className: "flex flex-col", children: rows.map((row, index) => /* @__PURE__ */ jsxs(
          "div",
          {
            id: rowId(listId, row),
            role: "option",
            "aria-selected": index === activeIndex,
            className: cn(ROW, index === activeIndex && ROW_ACTIVE),
            ...preventFocusSteal,
            onClick: () => onSelect(row),
            onMouseEnter: () => onHover(index),
            children: [
              row.leading === void 0 ? null : /* @__PURE__ */ jsx(Slot, { className: ROW_LEADING, children: row.leading }),
              /* @__PURE__ */ jsx("span", { className: "truncate", children: row.label }),
              row.hint === void 0 ? null : /* @__PURE__ */ jsx("span", { className: ROW_HINT, children: row.hint })
            ]
          },
          row.id
        )) })
      ]
    }
  );
}

// src/components/rich-text-editor/MentionMenu.tsx
function useMentionMenu(options) {
  const { editor, enabled, source, labels, containerRef } = options;
  const active = enabled && source !== void 0;
  const query = useTriggerQuery(editor, active, "@");
  const queryText = query?.query ?? "";
  const hasQuery = query !== null;
  const [items, setItems] = React23.useState([]);
  const [pending, setPending] = React23.useState(false);
  const sequence = React23.useRef(0);
  React23.useEffect(() => {
    if (!active || !source || !hasQuery) {
      sequence.current += 1;
      setItems([]);
      setPending(false);
      return;
    }
    const ticket = sequence.current += 1;
    setPending(true);
    void (async () => {
      try {
        const result = await source(queryText);
        if (sequence.current !== ticket) return;
        setItems(result);
      } catch (error) {
        if (sequence.current !== ticket) return;
        devWarn(`<RichTextEditor> the \`mentions\` function rejected for query ${JSON.stringify(queryText)}: ${String(error)}`);
        setItems([]);
      } finally {
        if (sequence.current === ticket) setPending(false);
      }
    })();
  }, [active, source, hasQuery, queryText]);
  const rows = React23.useMemo(
    () => items.map((item) => ({ id: item.id, label: item.label, hint: item.hint, leading: item.leading })),
    [items]
  );
  const byId = React23.useMemo(() => new Map(items.map((item) => [item.id, item])), [items]);
  const onCommit = React23.useCallback(
    (row, instance) => {
      const item = byId.get(row.id);
      if (item) insertMention(instance, item);
    },
    [byId]
  );
  return useSuggestionMenu({
    editor,
    enabled: active,
    trigger: "@",
    query,
    rows,
    containerRef,
    pending,
    // Both present, and that is the difference from the slash menu: an `@` that matches nobody is an
    // ANSWER about the directory, not a sign the character was prose. Closing the surface there would
    // read as the feature being broken.
    emptyMessage: labels.mentionEmpty,
    loadingMessage: labels.mentionLoading,
    ariaLabel: labels.mentionMenu,
    onCommit
  });
}

// src/components/rich-text-editor/paste.ts
var KEEP_ATTRIBUTES = /* @__PURE__ */ new Set(["href", "src", "alt", "title", "colspan", "rowspan", "start", "type", "target", "rel"]);
var DROP_ELEMENTS = "style, script, meta, link, title, base, xml";
var DERIVED_MARKS = [
  { tag: "strong", matches: (style) => isBold(style.fontWeight) },
  { tag: "em", matches: (style) => style.fontStyle === "italic" || style.fontStyle === "oblique" },
  { tag: "u", matches: (style) => decoration(style).includes("underline") },
  { tag: "s", matches: (style) => decoration(style).includes("line-through") }
];
function isBold(weight) {
  if (weight === "bold" || weight === "bolder") return true;
  const numeric = Number(weight);
  return Number.isFinite(numeric) && numeric >= 600;
}
function decoration(style) {
  return `${style.textDecorationLine} ${style.textDecoration}`;
}
var KEEP_CLASS = ["language-", "jz-color", "jz-mark"];
function keepClass(value) {
  const kept = value.split(/\s+/).filter((name) => KEEP_CLASS.some((prefix) => name.startsWith(prefix)));
  return kept.length > 0 ? kept.join(" ") : null;
}
function cleanPastedHTML(html) {
  if (typeof DOMParser === "undefined") return html;
  let body = null;
  try {
    body = new DOMParser().parseFromString(html, "text/html").body;
  } catch {
    return html;
  }
  if (!body) return html;
  for (const node of body.querySelectorAll(DROP_ELEMENTS)) node.remove();
  removeComments(body);
  for (const element of body.querySelectorAll("*")) {
    if (element.tagName.includes(":")) {
      unwrap(element);
      continue;
    }
    if (element instanceof HTMLElement) applyDerivedMarks(element);
  }
  for (const element of body.querySelectorAll("*")) stripAttributes(element);
  for (const element of body.querySelectorAll("span, font")) {
    if (element.attributes.length === 0) unwrap(element);
  }
  return body.innerHTML;
}
function removeComments(root) {
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_COMMENT);
  const comments = [];
  let current = walker.nextNode();
  while (current) {
    comments.push(current);
    current = walker.nextNode();
  }
  for (const comment of comments) comment.remove();
}
function applyDerivedMarks(element) {
  const style = element.style;
  if (style.length === 0) return;
  const tag = element.tagName;
  if ((tag === "B" || tag === "STRONG") && !isBold(style.fontWeight) && style.fontWeight !== "") {
    unwrap(element);
    return;
  }
  const wanted = DERIVED_MARKS.filter((mark) => mark.matches(style)).map((mark) => mark.tag);
  if (wanted.length === 0) return;
  const document_ = element.ownerDocument;
  let outermost = null;
  let innermost = null;
  for (const name of wanted) {
    const wrapper = document_.createElement(name);
    if (innermost) innermost.append(wrapper);
    else outermost = wrapper;
    innermost = wrapper;
  }
  if (!outermost || !innermost) return;
  innermost.append(...element.childNodes);
  element.append(outermost);
}
var KEEP_ALIGNMENTS = /* @__PURE__ */ new Set(["center", "right", "justify"]);
function keepStyle(element) {
  for (const base of ["jz-color", "jz-mark"]) {
    if (!element.classList.contains(base)) continue;
    for (const property2 of [`--${base}`, `--${base}-gradient`]) {
      const value = element.style.getPropertyValue(property2).trim();
      if (value !== "") return `${property2}: ${value}`;
    }
  }
  const align2 = element.style.textAlign;
  return KEEP_ALIGNMENTS.has(align2) ? `text-align: ${align2}` : null;
}
function stripAttributes(element) {
  for (const attribute of [...element.attributes]) {
    const name = attribute.name.toLowerCase();
    if (name.startsWith("data-") || KEEP_ATTRIBUTES.has(name)) continue;
    if (name === "class") {
      const language = keepClass(attribute.value);
      if (language) {
        element.setAttribute("class", language);
        continue;
      }
    } else if (name === "style") {
      const kept = keepStyle(element);
      if (kept !== null) {
        element.setAttribute("style", kept);
        continue;
      }
    }
    element.removeAttribute(attribute.name);
  }
}
function unwrap(element) {
  element.replaceWith(...element.childNodes);
}

// src/components/rich-text-editor/prose.ts
var SURFACE2 = "[&_.ProseMirror]:outline-none [&_.ProseMirror]:whitespace-pre-wrap [&_.ProseMirror]:break-words";
var PLACEHOLDER = "[&_.ProseMirror_.is-editor-empty:first-child::before]:pointer-events-none [&_.ProseMirror_.is-editor-empty:first-child::before]:float-left [&_.ProseMirror_.is-editor-empty:first-child::before]:h-0 [&_.ProseMirror_.is-editor-empty:first-child::before]:text-quaternary [&_.ProseMirror_.is-editor-empty:first-child::before]:content-[attr(data-placeholder)]";
var GAPCURSOR = "[&_.ProseMirror-gapcursor]:pointer-events-none [&_.ProseMirror-gapcursor]:relative [&_.ProseMirror-gapcursor]:block [&_.ProseMirror-gapcursor]:text-fg-brand-secondary [&_.ProseMirror-gapcursor]:after:absolute [&_.ProseMirror-gapcursor]:after:top-[-2px] [&_.ProseMirror-gapcursor]:after:block [&_.ProseMirror-gapcursor]:after:h-[1.2em] [&_.ProseMirror-gapcursor]:after:w-0.5 [&_.ProseMirror-gapcursor]:after:bg-current [&_.ProseMirror-gapcursor]:after:content-['']";
var BLURRED_SELECTION = "[&_.jz-rte-selection]:bg-brand-primary [&_.jz-rte-selection]:text-primary";
var FIND_MATCH = [
  "[&_.jz-rte-match]:rounded-xs [&_.jz-rte-match]:bg-warning-primary [&_.jz-rte-match]:text-primary",
  "[&_.jz-rte-match-current]:bg-brand-solid [&_.jz-rte-match-current]:text-fg-white"
].join(" ");
var SELECTED_NODE = [
  /* **The rule's selected state is a RING WITH CLEARANCE, and it must not touch `--rule`.**
   *
   * Two wrong answers shipped here before this one, and each was right about the previous one's bug:
   *
   * 1. `border-brand` — worked only while the `<hr>` was a 1px BORDER. Once `jz-prose` paints it from
   *    the house rule vocabulary (a `background-image`, because a border cannot carry a texture) a
   *    border colour paints nothing at all, at any texture.
   * 2. `[--rule:var(--color-border-brand)]` — reached every texture and weight at once, since they
   *    all read `--rule`. But a rule's colour is now a thing the author SETS, and this overwrote it:
   *    the divider strip's colour surface hands you a palette, and the rule it is pointing at stayed
   *    brand purple for as long as it was selected, i.e. for the whole time you were choosing. You
   *    could only see the colour you had picked by clicking away from the rule. A selection mark that
   *    hides the one property being edited is not a selection mark.
   *
   * So the mark moves OFF the ink. `outline-offset-2` is what makes that possible on a 1px box: a
   * ring hugs the hairline, and a 2px ring around a 1px line is a 5px band whose middle stripe — the
   * actual rule — is swamped by it. The offset leaves the rule reading as itself with a brand box
   * around it, which is also what the image and the mention get, and what the comment above this
   * table has claimed all along.
   *
   * **`outline-solid` is load-bearing, not noise.** Tailwind v4 paints an outline WIDTH through
   * `--tw-outline-style`, so a width and an offset with no style resolve against `none` and draw
   * NOTHING — the defect that once left every toolbar button here with no visible focus ring. */
  "[&_.ProseMirror_hr.ProseMirror-selectednode]:outline-solid [&_.ProseMirror_hr.ProseMirror-selectednode]:outline-2 [&_.ProseMirror_hr.ProseMirror-selectednode]:outline-offset-2 [&_.ProseMirror_hr.ProseMirror-selectednode]:outline-focus-ring",
  "[&_.ProseMirror_img.ProseMirror-selectednode]:ring-2 [&_.ProseMirror_img.ProseMirror-selectednode]:ring-focus-ring",
  "[&_.ProseMirror_[data-mention].ProseMirror-selectednode]:ring-2 [&_.ProseMirror_[data-mention].ProseMirror-selectednode]:ring-focus-ring",
  /* The caret's cell — **an outline pulled back ONTO the cell's own hairline, not a ring beside it.**
       A `ring` is a `box-shadow`, and a box-shadow can only sit inside or outside the border box: at
       `ring-2 ring-inset` (the first version) the cell wore a 2px brand bar with the table's grey 1px
       line still drawn beside it, which reads as two borders arguing rather than as one cell being
       marked. An `outline` paints ABOVE the border, and a NEGATIVE offset moves it back over the border
       box — so `-outline-offset-1` puts a 1px brand line exactly where the grey one is and covers it.
       One line, the cell's own, in the mark's colour.
  
       `outline-solid` is load-bearing, not noise: Tailwind v4 paints an outline WIDTH through
       `--tw-outline-style`, so a width and an offset with no style resolve against `none` and draw
       nothing at all (the same trap that once left every toolbar button here with no focus ring). */
  "[&_.ProseMirror_table_.jz-rte-cell-active]:outline-1 [&_.ProseMirror_table_.jz-rte-cell-active]:outline-solid [&_.ProseMirror_table_.jz-rte-cell-active]:-outline-offset-1 [&_.ProseMirror_table_.jz-rte-cell-active]:outline-focus-ring",
  /* The selected rectangle, in TWO layers per cell, because the wash and the ring want opposite boxes.
   *
   * **The ring is the caret cell's trick, per side.** That mark works because an `outline` at
   * `-outline-offset-1` lands ON the cell's own hairline and covers it; a perimeter cannot use an
   * outline (there is no per-side outline), so the equivalent is an overlay whose box is EXPANDED by
   * 1px — `-inset-px` — carrying a 1px border only on the sides that are on the range's edge. Same
   * weight, same place, same result: one line, the table's own, in the mark's colour.
   *
   * Two artefacts of the first version are what this fixes, both visible only at zoom: the border sat
   * INSIDE the cell (`inset-0` ＋ `border-2`), so a 2px brand bar ran alongside the grey hairline
   * rather than over it — the same "two borders arguing" the caret ring already learned — and because
   * each cell's overlay stopped 1px short of its neighbour's, the left and right rails were
   * INTERRUPTED by a notch at every row boundary.
   *
   * **The wash stays at `inset-0`, and must not join the ring's layer.** At `-inset-px` two adjacent
   * washes overlap by 1px, and a translucent wash counted twice paints a darker line — which would
   * draw the interior grid of the selection in exactly the colour this design removed. So: `::before`
   * is the wash (no overlap), `::after` is the ring, and that order is also the paint order — the ring
   * is drawn last and is never veiled by the wash of the cell it belongs to. */
  "[&_.ProseMirror_table_.jz-rte-cell-sel]:relative",
  "[&_.ProseMirror_table_.jz-rte-cell-sel]:before:pointer-events-none [&_.ProseMirror_table_.jz-rte-cell-sel]:before:absolute [&_.ProseMirror_table_.jz-rte-cell-sel]:before:inset-0 [&_.ProseMirror_table_.jz-rte-cell-sel]:before:bg-selected [&_.ProseMirror_table_.jz-rte-cell-sel]:before:content-['']",
  "[&_.ProseMirror_table_.jz-rte-cell-sel]:after:pointer-events-none [&_.ProseMirror_table_.jz-rte-cell-sel]:after:absolute [&_.ProseMirror_table_.jz-rte-cell-sel]:after:-inset-px [&_.ProseMirror_table_.jz-rte-cell-sel]:after:border-brand-solid [&_.ProseMirror_table_.jz-rte-cell-sel]:after:content-['']",
  "[&_.ProseMirror_table_.jz-rte-cell-sel-t]:after:border-t",
  "[&_.ProseMirror_table_.jz-rte-cell-sel-r]:after:border-r",
  "[&_.ProseMirror_table_.jz-rte-cell-sel-b]:after:border-b",
  "[&_.ProseMirror_table_.jz-rte-cell-sel-l]:after:border-l"
].join(" ");
var PROSE_NUMBERING = {
  decimal: "jz-prose-decimal",
  outline: "jz-prose-outline"
};
var PROSE_PAD = {
  sm: "px-3 py-3",
  md: "px-3.5 py-3",
  lg: "px-4 py-3"
};
var PROSE_MIN_H = {
  sm: "[&_.ProseMirror]:min-h-20",
  md: "[&_.ProseMirror]:min-h-28",
  lg: "[&_.ProseMirror]:min-h-36"
};
var PROSE = ["jz-prose", SURFACE2, PLACEHOLDER, GAPCURSOR, BLURRED_SELECTION, FIND_MATCH, SELECTED_NODE, "caret-text-primary"].join(" ");

// src/components/rich-text-editor/slash.ts
var SLASH_ITEMS = [
  ...BLOCK_TYPE_ORDER.map((key) => {
    const spec = BLOCK_TYPES[key];
    return { id: key, label: spec.label, icon: spec.icon, keywords: spec.slash.keywords, action: { kind: "command", run: spec.apply } };
  }),
  ...Object.keys(TOOL_REGISTRY).flatMap((id) => {
    const spec = TOOL_REGISTRY[id];
    if (!spec.slash) return [];
    if (!spec.icon) return [];
    const action = spec.kind === "popover" ? { kind: "popover", tool: id } : { kind: "command", run: spec.run };
    return [{ id, label: spec.label, icon: spec.icon, keywords: spec.slash.keywords, action }];
  })
];
function filterSlashItems(query, labels) {
  const needle = query.trim().toLowerCase();
  if (needle.length === 0) return SLASH_ITEMS;
  return SLASH_ITEMS.filter((item) => {
    if (labels[item.label].toLowerCase().includes(needle)) return true;
    return item.keywords.some((keyword) => keyword.includes(needle));
  });
}
var ROW_ICON = "text-fg-quaternary";
function useSlashMenu(options) {
  const { editor, enabled, labels, containerRef, onOpenPopover } = options;
  const query = useTriggerQuery(editor, enabled, "/");
  const queryText = query?.query ?? "";
  const hasQuery = query !== null;
  const items = React23.useMemo(() => hasQuery ? filterSlashItems(queryText, labels) : [], [hasQuery, queryText, labels]);
  const rows = React23.useMemo(
    () => items.map((item) => {
      const Icon = item.icon;
      return { id: item.id, label: labels[item.label], leading: /* @__PURE__ */ jsx(Icon, { "aria-hidden": true, className: ROW_ICON }) };
    }),
    [items, labels]
  );
  const byId = React23.useMemo(() => new Map(items.map((item) => [item.id, item])), [items]);
  const onCommit = React23.useCallback(
    (row, instance) => {
      const item = byId.get(row.id);
      if (!item) return;
      if (item.action.kind === "popover") {
        onOpenPopover(item.action.tool);
        return;
      }
      item.action.run(instance);
    },
    [byId, onOpenPopover]
  );
  return useSuggestionMenu({
    editor,
    enabled,
    trigger: "/",
    query,
    rows,
    containerRef,
    ariaLabel: labels.slashMenu,
    onCommit
  });
}
var GRIP3 = 8;
var GAP = 3;
var GRIP_MIN = 2;
var GRIP_FACE = "absolute z-2 cursor-pointer rounded-xs bg-tertiary transition-colors duration-100 ease-linear hover:bg-brand-primary outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-1";
var GRIP_ON = "bg-brand-solid hover:bg-brand-solid";
function measureGrips(table, shell, columns, rows) {
  if (columns < 1 || rows < 1) return null;
  const tableRect = table.getBoundingClientRect();
  const shellRect = shell.getBoundingClientRect();
  const left = tableRect.left - shellRect.left;
  const top = tableRect.top - shellRect.top;
  const plainRow = [...table.rows].find((row) => row.cells.length === columns && [...row.cells].every((cell) => cell.colSpan === 1));
  const columnBoxes = plainRow ? [...plainRow.cells].map((cell) => {
    const rect = cell.getBoundingClientRect();
    return { offset: rect.left - shellRect.left, length: rect.width };
  }) : Array.from({ length: columns }, (_, index) => ({ offset: left + tableRect.width / columns * index, length: tableRect.width / columns }));
  const rowBoxes = [...table.rows].map((row) => {
    const rect = row.getBoundingClientRect();
    return { offset: rect.top - shellRect.top, length: rect.height };
  });
  return { table: { left, top }, columns: seamed(columnBoxes), rows: seamed(rowBoxes.slice(0, rows)) };
}
function seamed(boxes) {
  return boxes.map((box, index) => index === boxes.length - 1 ? box : { offset: box.offset, length: Math.max(box.length - GAP, GRIP_MIN) });
}
function TableGrips({ editor, containerRef, labels }) {
  const reading = useEditorState({
    editor,
    selector: ({ editor: instance }) => {
      if (!instance) return null;
      const pos2 = selectedTable(instance);
      if (pos2 === null) return null;
      const shape = tableShape(instance);
      if (!shape) return null;
      const bands = selectedBands(instance.state);
      return { pos: pos2, columns: shape.columns, rows: shape.rows, selected: bands };
    },
    equalityFn: (a, b) => a === null || b === null ? a === b : a.pos === b.pos && a.columns === b.columns && a.rows === b.rows && a.selected.whole === b.selected.whole && a.selected.columns.join(",") === b.selected.columns.join(",") && a.selected.rows.join(",") === b.selected.rows.join(",")
  });
  const focused = useEditorFocus(editor);
  const [measured, setMeasured] = React23.useState(null);
  const pos = reading?.pos ?? null;
  const columns = reading?.columns ?? 0;
  const rows = reading?.rows ?? 0;
  React23.useEffect(() => {
    const shell = containerRef.current;
    if (pos === null || !shell || editor.isDestroyed) {
      setMeasured(null);
      return;
    }
    const measure = () => {
      if (editor.isDestroyed) return;
      const dom = editor.view.nodeDOM(pos);
      const element = dom instanceof HTMLTableElement ? dom : dom instanceof HTMLElement ? dom.querySelector("table") : null;
      if (!element || element.getBoundingClientRect().width === 0) {
        setMeasured(null);
        return;
      }
      setMeasured(measureGrips(element, shell, columns, rows));
    };
    measure();
    const frame = requestAnimationFrame(measure);
    const observer = new ResizeObserver(measure);
    observer.observe(shell);
    const scroller = editor.view.dom.parentElement;
    if (scroller) observer.observe(scroller);
    editor.on("transaction", measure);
    scroller?.addEventListener("scroll", measure, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      editor.off("transaction", measure);
      scroller?.removeEventListener("scroll", measure);
    };
  }, [editor, containerRef, pos, columns, rows]);
  if (pos === null || !focused || !measured) return null;
  const selected = reading?.selected ?? { columns: [], rows: [], whole: false };
  return (
    /* One overlay, so the bars share a coordinate space and nothing of theirs can intercept a click
       meant for the document — `pointer-events-none` here, restored per bar. */
    /* @__PURE__ */ jsxs("div", { "aria-hidden": false, className: "pointer-events-none absolute inset-0", children: [
      /* @__PURE__ */ jsx(
        "button",
        {
          type: "button",
          "aria-label": labels.tableSelectAll,
          "aria-pressed": selected.whole,
          className: cn(GRIP_FACE, "pointer-events-auto", selected.whole && GRIP_ON),
          style: { left: measured.table.left - GRIP3 - GAP, top: measured.table.top - GRIP3 - GAP, width: GRIP3, height: GRIP3 },
          onClick: () => selectBand(editor, { kind: "table" }),
          ...preventFocusSteal
        }
      ),
      measured.columns.map((box, index) => /* @__PURE__ */ jsx(
        "button",
        {
          type: "button",
          "aria-label": labels.tableSelectColumn({ index: String(index + 1) }),
          "aria-pressed": selected.columns.includes(index),
          className: cn(GRIP_FACE, "pointer-events-auto", selected.columns.includes(index) && GRIP_ON),
          style: { left: box.offset, top: measured.table.top - GRIP3 - GAP, width: box.length, height: GRIP3 },
          onClick: () => selectBand(editor, { kind: "column", index }),
          ...preventFocusSteal
        },
        `c${index}`
      )),
      measured.rows.map((box, index) => /* @__PURE__ */ jsx(
        "button",
        {
          type: "button",
          "aria-label": labels.tableSelectRow({ index: String(index + 1) }),
          "aria-pressed": selected.rows.includes(index),
          className: cn(GRIP_FACE, "pointer-events-auto", selected.rows.includes(index) && GRIP_ON),
          style: { left: measured.table.left - GRIP3 - GAP, top: box.offset, width: GRIP3, height: box.length },
          onClick: () => selectBand(editor, { kind: "row", index }),
          ...preventFocusSteal
        },
        `r${index}`
      ))
    ] })
  );
}
var MIN_SIZE = 1;
var MAX_SIZE = 10;
var DEFAULT_ROWS = 3;
var DEFAULT_COLUMNS = 3;
function TableInsertPopover({ editor, labels, open, onOpenChange, anchor }) {
  const [rows, setRows] = React23.useState(DEFAULT_ROWS);
  const [columns, setColumns] = React23.useState(DEFAULT_COLUMNS);
  const [withHeaderRow, setWithHeaderRow] = React23.useState(true);
  const refocus = React23.useRef(false);
  React23.useEffect(() => {
    if (open || !refocus.current) return;
    refocus.current = false;
    if (!editor.isDestroyed) editor.commands.focus();
  }, [open, editor]);
  const insert = React23.useCallback(() => {
    refocus.current = true;
    editor.chain().focus().insertTable({ rows, cols: columns, withHeaderRow }).run();
    onOpenChange(false);
  }, [editor, rows, columns, withHeaderRow, onOpenChange]);
  return /* @__PURE__ */ jsx(
    Popover,
    {
      open,
      onOpenChange,
      anchor,
      title: labels.table,
      side: "bottom",
      align: "start",
      size: "md",
      footer: /* @__PURE__ */ jsx(Button, { size: "sm", onClick: insert, children: labels.tableInsert }),
      children: /* @__PURE__ */ jsxs("div", { className: "flex flex-col gap-3", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-start gap-2", children: [
          /* @__PURE__ */ jsx(
            NumberInput,
            {
              label: labels.tableRows,
              value: rows,
              onValueChange: (next) => setRows(next ?? DEFAULT_ROWS),
              min: MIN_SIZE,
              max: MAX_SIZE,
              size: "sm",
              className: "w-28"
            }
          ),
          /* @__PURE__ */ jsx(
            NumberInput,
            {
              label: labels.tableColumns,
              value: columns,
              onValueChange: (next) => setColumns(next ?? DEFAULT_COLUMNS),
              min: MIN_SIZE,
              max: MAX_SIZE,
              size: "sm",
              className: "w-28"
            }
          )
        ] }),
        /* @__PURE__ */ jsx(Checkbox, { label: labels.tableHeaderRow, checked: withHeaderRow, onCheckedChange: (next) => setWithHeaderRow(next) })
      ] })
    }
  );
}
var DESTRUCTIVE = "text-fg-error-secondary hover:text-fg-error-secondary data-[disabled]:hover:text-fg-error-secondary";
var STRIP3 = "flex max-w-full flex-wrap items-center";
var GROUP_TRIGGER = {
  sm: "h-7 gap-px px-1",
  md: "h-8 gap-0.5 px-1.5",
  lg: "h-9 gap-0.5 px-1.5"
};
var GROUP_ICON = { sm: "size-4 [stroke-width:2.25px]", md: "size-5", lg: "size-5" };
function TableToolbar({ editor, size, labels, onOpenPopover }) {
  const reading = useEditorState({
    editor,
    selector: ({ editor: instance }) => instance ? { pos: selectedTable(instance), flags: readTableFlags(instance) } : null,
    equalityFn: (a, b) => a === null || b === null ? a === b : a.pos === b.pos && tableFlagsEqual(a.flags, b.flags)
  });
  const pos = reading ? reading.pos : selectedTable(editor);
  const flags = reading?.flags ?? null;
  const style = useTableStyle(editor);
  const focused = useEditorFocus(editor);
  const posRef = React23.useRef(pos);
  posRef.current = pos;
  const anchor = React23.useMemo(() => createNodeAnchor(editor, () => posRef.current), [editor]);
  const [dismissed, setDismissed] = React23.useState(false);
  React23.useEffect(() => {
    setDismissed(false);
  }, [pos]);
  React23.useEffect(() => {
    if (editor.isDestroyed) return;
    const dom = editor.view.dom;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setDismissed(true);
    };
    dom.addEventListener("keydown", onKeyDown, { capture: true });
    return () => dom.removeEventListener("keydown", onKeyDown, { capture: true });
  }, [editor]);
  const [openGroup, setOpenGroup] = React23.useState(null);
  React23.useEffect(() => {
    setOpenGroup(null);
  }, [pos]);
  const run = React23.useCallback(
    (op) => {
      op.run(editor);
      if (op.closes && !editor.isDestroyed) {
        setOpenGroup(null);
        editor.commands.focus();
      }
    },
    [editor]
  );
  return /* @__PURE__ */ jsx(
    Popover,
    {
      open: pos !== null && (focused || openGroup !== null) && !dismissed,
      onOpenChange: (next) => {
        if (!next) setDismissed(true);
      },
      dismissible: false,
      anchor,
      autoFocus: false,
      side: "bottom",
      align: "start",
      size: "panel",
      padding: "none",
      className: "p-1",
      "aria-label": labels.tableToolbar,
      children: /* @__PURE__ */ jsxs(Toolbar.Root, { "aria-label": labels.tableToolbar, className: cn(STRIP3, BUBBLE_GAP[size]), children: [
        TABLE_MENU_GROUPS.map((spec) => {
          const name = labels[spec.label];
          return /* @__PURE__ */ jsx(
            TableMenu,
            {
              editor,
              labels,
              size,
              items: (flags_, labels_, run_) => tableOpItems(spec.ops, flags_, labels_, run_),
              open: openGroup === spec.group,
              onOpenChange: (next) => setOpenGroup(next ? spec.group : null),
              trigger: /* @__PURE__ */ jsx(TooltipExport, { content: name, children: /* @__PURE__ */ jsxs(
                Toolbar.Button,
                {
                  "aria-label": name,
                  disabled: spec.ops.every((op) => !(flags?.[op.key] ?? true)),
                  className: cn(BUTTON, GROUP_TRIGGER[size], spec.destructive && DESTRUCTIVE),
                  ...preventFocusSteal,
                  children: [
                    /* @__PURE__ */ jsx(spec.icon, { "aria-hidden": true, className: GROUP_ICON[size] }),
                    /* @__PURE__ */ jsx(ChevronDownIcon, { "aria-hidden": true, className: "size-3 shrink-0" })
                  ]
                }
              ) })
            },
            spec.group
          );
        }),
        /* @__PURE__ */ jsx(
          TableMenu,
          {
            editor,
            labels,
            size,
            items: () => tableStyleItems(editor, style, labels, () => onOpenPopover("cellColor")),
            open: openGroup === "style",
            onOpenChange: (next) => setOpenGroup(next ? "style" : null),
            trigger: /* @__PURE__ */ jsx(TooltipExport, { content: labels.tableGroupStyle, children: /* @__PURE__ */ jsxs(Toolbar.Button, { "aria-label": labels.tableGroupStyle, className: cn(BUTTON, GROUP_TRIGGER[size]), ...preventFocusSteal, children: [
              /* @__PURE__ */ jsx(PaintbrushIcon, { "aria-hidden": true, className: GROUP_ICON[size] }),
              /* @__PURE__ */ jsx(ChevronDownIcon, { "aria-hidden": true, className: "size-3 shrink-0" })
            ] }) })
          }
        ),
        TABLE_STANDALONE_OPS.map((op) => {
          const name = labels[op.label];
          return /* @__PURE__ */ jsxs(React23.Fragment, { children: [
            /* @__PURE__ */ jsx(Separator, { orientation: "vertical", length: "full", className: "mx-1 self-stretch" }),
            /* @__PURE__ */ jsx(TooltipExport, { content: name, children: /* @__PURE__ */ jsx(
              Toolbar.Button,
              {
                "aria-label": name,
                disabled: !(flags?.[op.key] ?? true),
                className: cn(BUTTON, BUTTON_SIZE[size], CONTROL_ICON[size], op.destructive === true && DESTRUCTIVE),
                onClick: () => run(op),
                ...preventFocusSteal,
                children: /* @__PURE__ */ jsx(op.icon, { "aria-hidden": true })
              }
            ) })
          ] }, op.key);
        })
      ] })
    }
  );
}

// src/components/rich-text-editor/paste-image.ts
var IMAGE_EXTENSION = /\.(png|jpe?g|gif|webp|avif|svg)$/i;
function classifyPastedUrl(text) {
  const trimmed = text.trim();
  if (trimmed.length === 0 || /\s/.test(trimmed)) return "no";
  let url;
  try {
    url = new URL(trimmed);
  } catch {
    return "no";
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return "no";
  return IMAGE_EXTENSION.test(url.pathname) ? "image" : "probe";
}
function hasBase64Image(text, html) {
  return /^\s*data:image\//i.test(text) || /<img[^>]+src\s*=\s*["']?\s*data:image\//i.test(html);
}
function createImageProbe() {
  const answered = /* @__PURE__ */ new Map();
  const pending = /* @__PURE__ */ new Map();
  const controller = new AbortController();
  function load(url) {
    if (typeof Image === "undefined") return Promise.resolve(false);
    const { signal } = controller;
    return new Promise((resolve) => {
      const probe = new Image();
      probe.addEventListener("load", () => resolve(probe.naturalWidth > 0), { once: true, signal });
      probe.addEventListener("error", () => resolve(false), { once: true, signal });
      signal.addEventListener(
        "abort",
        () => {
          probe.src = "";
          resolve(false);
        },
        { once: true }
      );
      probe.referrerPolicy = "no-referrer";
      probe.decoding = "async";
      probe.src = url;
    });
  }
  return {
    async check(url) {
      if (controller.signal.aborted) return false;
      const known = answered.get(url);
      if (known !== void 0) return known;
      const inFlight = pending.get(url);
      if (inFlight) return inFlight;
      const request = load(url);
      pending.set(url, request);
      try {
        const result = await request;
        if (!controller.signal.aborted) answered.set(url, result);
        return result;
      } finally {
        pending.delete(url);
      }
    },
    dispose() {
      if (!controller.signal.aborted) controller.abort();
      pending.clear();
    }
  };
}

// src/components/rich-text-editor/use-paste-image.ts
function usePasteImage({ editor, mode, onImageInserted, replacedMessage }) {
  const [announcement, setAnnouncement] = React23.useState("");
  const pending = React23.useRef([]);
  const probe = React23.useRef(null);
  const clearTimer = React23.useRef(null);
  if (probe.current === null) probe.current = createImageProbe();
  React23.useEffect(() => {
    const instance = probe.current;
    return () => {
      instance?.dispose();
      probe.current = null;
      if (clearTimer.current) clearTimeout(clearTimer.current);
    };
  }, []);
  React23.useEffect(() => {
    if (!editor) return;
    const onTransaction = (props) => {
      const { transaction } = props;
      if (!transaction.docChanged || pending.current.length === 0) return;
      for (const swap of pending.current) {
        const start = transaction.mapping.mapResult(swap.from, 1);
        const end = transaction.mapping.mapResult(swap.to, -1);
        if (start.deleted || end.deleted) {
          swap.dead = true;
          continue;
        }
        swap.from = start.pos;
        swap.to = end.pos;
      }
    };
    editor.on("transaction", onTransaction);
    return () => {
      editor.off("transaction", onTransaction);
    };
  }, [editor]);
  const announce = React23.useCallback((message) => {
    setAnnouncement(message);
    if (clearTimer.current) clearTimeout(clearTimer.current);
    clearTimer.current = setTimeout(() => setAnnouncement(""), 1e3);
  }, []);
  const insertLink = React23.useCallback((target, at) => {
    return (url) => {
      const content = { type: "text", text: url, marks: [{ type: "link", attrs: { href: url } }] };
      const start = at ?? target.state.selection.from;
      if (at === void 0) target.chain().focus().insertContent(content).run();
      else target.chain().focus().insertContentAt(at, content).run();
      return { from: start, to: start + url.length, url };
    };
  }, []);
  const swapToImage = React23.useCallback((target, range2, url, updateSelection) => {
    const transaction = closeHistory(target.state.tr);
    target.view.dispatch(transaction);
    target.chain().insertContentAt(range2, { type: "image", attrs: { src: url, alt: "" } }, { updateSelection }).run();
  }, []);
  const insertImage = React23.useCallback(
    (target, at, url) => {
      const range2 = insertLink(target, at)(url);
      swapToImage(target, range2, url, true);
      onImageInserted();
    },
    [insertLink, swapToImage, onImageInserted]
  );
  const insertLinkThenProbe = React23.useCallback(
    (target, at, url) => {
      const swap = insertLink(target, at)(url);
      pending.current = [...pending.current, swap];
      void probe.current?.check(url).then((isImage) => {
        pending.current = pending.current.filter((entry) => entry !== swap);
        if (!isImage || swap.dead || target.isDestroyed) return;
        if (swap.from >= swap.to || swap.to > target.state.doc.content.size) return;
        if (target.state.doc.textBetween(swap.from, swap.to) !== url) return;
        swapToImage(target, { from: swap.from, to: swap.to }, url, false);
        announce(replacedMessage);
      });
    },
    [announce, replacedMessage, insertLink, swapToImage]
  );
  const handleUrl = React23.useCallback(
    (target, at, text) => {
      const kind = classifyPastedUrl(text);
      if (kind === "no") return false;
      if (kind === "image") {
        insertImage(target, at, text.trim());
        return true;
      }
      insertLinkThenProbe(target, at, text.trim());
      return true;
    },
    [insertImage, insertLinkThenProbe]
  );
  const handlePaste = React23.useCallback(
    (event) => {
      if (!editor || editor.isDestroyed) return false;
      const data = event.clipboardData;
      if (!data) return false;
      const text = data.getData("text/plain");
      if (hasBase64Image(text, data.getData("text/html"))) {
        devWarn(
          "<RichTextEditor> a pasted image with a `data:` source was discarded \u2014 the schema refuses base64 sources, because one would inline the whole file into `value` and re-emit it on every keystroke. Insert it with the image tool by URL, or host it first."
        );
        return false;
      }
      if (mode === "link") return false;
      if (!editor.state.selection.empty) return false;
      return handleUrl(editor, void 0, text);
    },
    [editor, mode, handleUrl]
  );
  const handleDrop = React23.useCallback(
    (event) => {
      if (!editor || editor.isDestroyed) return false;
      const data = event.dataTransfer;
      if (!data) return false;
      if (data.files.length > 0) {
        if ([...data.files].some((file) => file.type.startsWith("image/"))) {
          devWarn(
            "<RichTextEditor> a dropped image FILE was ignored \u2014 there is no upload path yet, and the schema refuses the base64 source a local file would need. Drop a link to a hosted image, or use the image tool."
          );
        }
        return false;
      }
      if (mode === "link") return false;
      const text = data.getData("text/uri-list") || data.getData("text/plain");
      const at = editor.view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos;
      if (at === void 0) return false;
      if (classifyPastedUrl(text) === "no") return false;
      event.preventDefault();
      return handleUrl(editor, at, text);
    },
    [editor, mode, handleUrl]
  );
  return { handlePaste, handleDrop, announcement };
}
var DEFAULT_CUSTOM_COLOR_MODES = ["solid", "gradient"];
var EMPTY_COLORS = [];
var SESSION_COLOR_LIMIT = 12;
var ENABLED_EXTENSIONS = /* @__PURE__ */ new Set([
  "bold",
  "italic",
  "underline",
  "strike",
  "heading",
  "bulletList",
  "orderedList",
  "listItem",
  "link",
  "undoRedo",
  // in StarterKit already — the phase 3 tools that needed a button, not an extension
  "blockquote",
  "horizontalRule",
  "code",
  "codeBlock",
  // added by `buildExtensions`
  "taskList",
  "taskItem",
  "textAlign",
  "superscript",
  "subscript",
  "image",
  "table",
  // phase 9 — our own marks (`color.ts`), always mounted for the same reason `mention` is
  "textColor",
  "highlight"
]);
var SHELL = "relative isolate flex w-full flex-col overflow-hidden bg-primary shadow-xs";
var SHELL_FULLSCREEN = "fixed inset-0 z-40 rounded-none shadow-none after:hidden";
var MEASURE = "[&_.ProseMirror]:mx-auto [&_.ProseMirror]:max-w-[var(--jz-rte-measure)]";
var SHELL_EDGE = "after:pointer-events-none after:absolute after:inset-0 after:z-4 after:rounded-[inherit] after:ring-1 after:ring-inset after:transition-shadow after:duration-100 after:ease-linear";
function RichTextEditor(props) {
  const {
    value,
    defaultValue,
    onChange,
    placeholder,
    toolbar = "basic",
    bubbleToolbar = "none",
    slashMenu = true,
    markdownInput = true,
    mentions,
    pasteCleanup = true,
    pasteImageUrl = "image",
    dragHandle = false,
    findReplace = false,
    count = "none",
    maxLength,
    colors = DEFAULT_RICH_TEXT_COLORS,
    customColors = DEFAULT_CUSTOM_COLOR_MODES,
    savedColors = EMPTY_COLORS,
    onAddColor,
    fullscreen: fullscreenProp,
    onFullscreenChange,
    maxWidth = null,
    size = "md",
    numbering = "decimal",
    readOnly = false,
    labels,
    label,
    tooltip,
    tooltipDescription,
    hint,
    required = false,
    hideRequiredIndicator = false,
    invalid = false,
    error,
    disabled = false,
    fullWidth = true,
    className,
    "aria-label": ariaLabel,
    "aria-labelledby": ariaLabelledBy
  } = props;
  const t = useLabels("richTextEditor", RICH_TEXT_EDITOR_LABELS, labels);
  const paletteColors = React23.useMemo(() => resolveProseColors(colors, (name) => t[PROSE_COLOR_LABELS[name]]), [colors, t]);
  const hrColorModes = React23.useMemo(() => customColors.filter((mode) => mode !== "gradient"), [customColors]);
  const [sessionColors, setSessionColors] = React23.useState(EMPTY_COLORS);
  const onSaveColor = React23.useCallback(
    (value2) => {
      setSessionColors((list) => [value2, ...list.filter((seen) => !sameProseColor(seen, value2))].slice(0, SESSION_COLOR_LIMIT));
      onAddColor?.(value2);
    },
    [onAddColor]
  );
  const customColorProps = { modes: customColors, savedColors, sessionColors, onSaveColor };
  const { isInvalid, showError } = useFieldValidity(invalid, error);
  const editable = !readOnly && !disabled;
  const groups = React23.useMemo(() => resolveToolbar(toolbar), [toolbar]);
  const bubbleGroups = React23.useMemo(() => resolveToolbar(bubbleToolbar), [bubbleToolbar]);
  const flatTools = React23.useMemo(
    () => [.../* @__PURE__ */ new Set([...groups.flat(), ...bubbleGroups.flat(), ...IMAGE_TOOLBAR_GROUPS.flat()])],
    [groups, bubbleGroups]
  );
  const extensions = useExtensions(placeholder, editable, maxLength);
  warnNeedsName("RichTextEditor", Boolean(label) || Boolean(ariaLabel) || Boolean(ariaLabelledBy), "a `label`, `aria-label`, or `aria-labelledby`");
  warnMissingExtensions(flatTools, ENABLED_EXTENSIONS);
  warnPositiveInt("RichTextEditor", "maxLength", maxLength);
  warnPositiveInt("RichTextEditor", "maxWidth", maxWidth ?? void 0);
  const pasteCleanupRef = React23.useRef(pasteCleanup);
  pasteCleanupRef.current = pasteCleanup;
  const transformPastedHTML = React23.useCallback((html) => pasteCleanupRef.current ? cleanPastedHTML(html) : html, []);
  const pasteImageHandlers = React23.useRef(null);
  const editableRef = React23.useRef(editable);
  editableRef.current = editable;
  const editor = useEditor({
    extensions,
    // First render only. `value ?? defaultValue` rather than the other way round so a controlled
    // editor starts at its controlled value instead of flashing the default and being corrected.
    content: value ?? defaultValue ?? "",
    editable,
    // Invariant 9: StrictMode + SSR safety, and it selects the `Editor | null` overload — which is
    // why every consumer below is null-guarded.
    immediatelyRender: false,
    // The markdown shortcuts, in one line — every rule (`# `, `- `, `**bold**`, ` ``` `) already ships
    // with the extension that owns the node or mark it produces, so this is a switch rather than a
    // feature. It is read when the extension manager builds its plugin list, i.e. HERE and only here;
    // see the effect below for what happens when a caller flips it afterwards.
    enableInputRules: markdownInput,
    editorProps: {
      // Runs BEFORE the schema parses, which is the only place the Google Docs bold wrapper can still
      // be told apart from a real `<b>` — see `paste.ts`.
      transformPastedHTML,
      // A view prop, NOT a plugin, and that is what makes it work: prosemirror-view's `someProp` reads
      // `view._props` before any plugin's, so this is consulted ahead of Link's `linkOnPaste` and can
      // claim a URL before it becomes an anchor. `_view` is unused — everything these need is on the
      // event or reached through the editor instance, which is also why no `@tiptap` type is imported.
      handlePaste: (_view, event) => pasteImageHandlers.current?.handlePaste(event) ?? false,
      handleDrop: (_view, event) => pasteImageHandlers.current?.handleDrop(event) ?? false,
      handleDOMEvents: {
        /**
         * **A linked picture must not navigate while the document is being edited.**
         *
         * Measured, and it is data loss rather than a nuisance: clicking the linked banner in the
         * playground left the page and loaded `example.com`, taking an unsaved document with it. The
         * link MARK is immune because Tiptap's Link takes `openOnClick: !editable` (see
         * `extensions.ts`), but a picture's destination is an ATTRIBUTE and the anchor around it is
         * rendered by the node — so it is a real anchor the editor knows nothing about, and the
         * browser's default action applies.
         *
         * `readOnly` is the opposite case and deliberately falls through: there the document is being
         * consumed, so a linked picture should behave like a link. Same split, same reason, as the
         * mark's own `openOnClick`.
         *
         * Returns `false` either way — this suppresses the NAVIGATION, not ProseMirror's own click
         * handling, so the press still selects the picture and brings up its strip.
         */
        click: (_view, event) => {
          if (!editableRef.current) return false;
          const target = event.target instanceof Element ? event.target : null;
          if (target?.closest("a")?.querySelector("img")) event.preventDefault();
          return false;
        }
      },
      attributes: {
        // **`role="textbox"` is explicit, and it is load-bearing rather than decorative.** A
        // `contenteditable` div carries no IMPLICIT ARIA role, so without this the region is a generic
        // `<div>` — and `aria-required`/`aria-invalid` are *prohibited* on a generic element, which
        // axe reports as `aria-allowed-attr` and assistive tech simply drops. The same trap the
        // library already paid for once with `aria-required` on a `role="button"`
        // (`~/.claude/.../aria-required-is-illegal-on-a-button.md`) — the fix there was to change the
        // announcement; here it is to give the element a role that can legally carry the attribute.
        role: "textbox",
        // A rich text document is multi-line by definition, and a textbox does not say so by default.
        "aria-multiline": "true",
        // The name has to be given explicitly: a contenteditable `<div>` is not labelable by
        // `<label for>`, so FieldFrame's automatic association cannot reach it.
        "aria-label": ariaLabel ?? label ?? t.editor,
        ...ariaLabelledBy && { "aria-labelledby": ariaLabelledBy },
        ...isInvalid && { "aria-invalid": "true" },
        ...required && { "aria-required": "true" }
      }
    }
  });
  React23.useEffect(() => {
    if (editor && !editor.isDestroyed && editor.isEditable !== editable) editor.setEditable(editable, false);
  }, [editor, editable]);
  const { onUpdate, onBlur } = useDocumentSync(editor, value, onChange);
  React23.useEffect(() => {
    if (!editor) return;
    const update = () => onUpdate({ editor });
    editor.on("update", update);
    editor.on("blur", onBlur);
    return () => {
      editor.off("update", update);
      editor.off("blur", onBlur);
    };
  }, [editor, onUpdate, onBlur]);
  const selected = useEditorState({
    editor,
    // `null`, NOT `EMPTY_SNAPSHOT`, when there is no editor yet: the store caches whatever the selector
    // first returned and does not recompute until a TRANSACTION arrives, so an empty snapshot handed
    // over here is not a placeholder — it is a lasting claim that every tool is available, and it
    // survives past the moment the editor exists. Returning null keeps "no state to read" distinct
    // from "read, and everything is available", which is what lets the fallback below fire.
    selector: ({ editor: instance }) => instance ? readSnapshot(instance, flatTools) : null,
    equalityFn: snapshotsEqual
  });
  const snapshot = selected ?? (editor ? readSnapshot(editor, flatTools) : EMPTY_SNAPSHOT);
  const [popover, setPopover] = React23.useState(null);
  const selectionAnchor = React23.useMemo(
    () => editor ? createRangeAnchor(editor, () => {
      const { from, to } = editor.state.selection;
      return { from, to };
    }) : void 0,
    [editor]
  );
  const openPopoverAt = React23.useCallback((tool, anchor) => setPopover({ tool, anchor }), []);
  const openPopoverAtCaret = React23.useCallback(
    (tool) => {
      if (selectionAnchor) setPopover({ tool, anchor: selectionAnchor });
    },
    [selectionAnchor]
  );
  const closePopover = React23.useCallback((next) => {
    if (!next) setPopover((current) => current ? { ...current, tool: null } : null);
  }, []);
  const openImagePopover = React23.useCallback(() => openPopoverAtCaret("image"), [openPopoverAtCaret]);
  const { handlePaste, handleDrop, announcement } = usePasteImage({
    editor,
    mode: pasteImageUrl,
    onImageInserted: openImagePopover,
    replacedMessage: t.imagePasteReplaced
  });
  pasteImageHandlers.current = { handlePaste, handleDrop };
  const [imageMessage, setImageMessage] = React23.useState("");
  const shellRef = React23.useRef(null);
  const slash = useSlashMenu({
    editor,
    enabled: slashMenu && editable,
    labels: t,
    containerRef: shellRef,
    onOpenPopover: openPopoverAtCaret
  });
  const mention = useMentionMenu({ editor, enabled: editable, source: mentions, labels: t, containerRef: shellRef });
  const openMenu = slash.open ? slash : mention.open ? mention : null;
  useActiveDescendant(editor, openMenu?.activeId, openMenu?.listId);
  const find = useFindBar({ editor, enabled: findReplace && !disabled, containerRef: shellRef });
  const [selfFullscreen, setSelfFullscreen] = React23.useState(false);
  const fullscreen = fullscreenProp ?? selfFullscreen;
  const setFullscreen = React23.useCallback(
    (next) => {
      setSelfFullscreen(next);
      onFullscreenChange?.(next);
    },
    [onFullscreenChange]
  );
  const view = React23.useMemo(() => ({ fullscreen }), [fullscreen]);
  const onToggleView = React23.useCallback(() => setFullscreen(!fullscreen), [fullscreen, setFullscreen]);
  React23.useEffect(() => {
    if (!fullscreen || typeof document === "undefined") return;
    const onKeyDown = (event) => {
      if (event.key !== "Escape") return;
      if (find.open || popover !== null || openMenu !== null) return;
      if (shellRef.current?.querySelector('[aria-expanded="true"]')) return;
      event.preventDefault();
      setFullscreen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [fullscreen, find.open, popover, openMenu, setFullscreen]);
  React23.useEffect(() => {
    if (!fullscreen || typeof document === "undefined") return;
    const shell = shellRef.current;
    if (!shell) return;
    const marked = [];
    const markSiblings = (node, parent) => {
      for (const sibling of parent.children) {
        if (sibling === node || sibling.hasAttribute("inert")) continue;
        sibling.setAttribute("inert", "");
        marked.push(sibling);
      }
    };
    for (let node = shell; node?.parentElement && node.parentElement !== document.body; node = node.parentElement) {
      markSiblings(node, node.parentElement);
    }
    return () => {
      for (const element of marked) element.removeAttribute("inert");
    };
  }, [fullscreen]);
  const restoreFocusRef = React23.useRef(null);
  React23.useEffect(() => {
    if (!fullscreen || typeof document === "undefined") return;
    const previous = document.activeElement;
    restoreFocusRef.current = previous instanceof HTMLElement ? previous : null;
    if (!(previous instanceof Node) || !shellRef.current?.contains(previous)) {
      if (editable && editor) editor.commands.focus();
      else shellRef.current?.focus();
    }
    return () => {
      const target = restoreFocusRef.current;
      restoreFocusRef.current = null;
      if (target?.isConnected) target.focus();
    };
  }, [fullscreen, editable, editor]);
  React23.useEffect(() => {
    if (!fullscreen || typeof document === "undefined") return;
    const { body } = document;
    const previous = body.style.overflow;
    body.style.overflow = "hidden";
    return () => {
      body.style.overflow = previous;
    };
  }, [fullscreen]);
  const initialMarkdownInput = React23.useRef(markdownInput);
  React23.useEffect(() => {
    if (initialMarkdownInput.current === markdownInput) return;
    devWarn(
      "<RichTextEditor> `markdownInput` changed after the editor was created, and cannot take effect \u2014 the input rules are compiled into the document's plugin list when it is built. Set it before the editor mounts, or remount it with a new `key`."
    );
  }, [markdownInput]);
  const initialMaxLength = React23.useRef(maxLength);
  React23.useEffect(() => {
    if (initialMaxLength.current === maxLength) return;
    devWarn(
      "<RichTextEditor> `maxLength` changed after the editor was created, and cannot take effect \u2014 the limit is compiled into the document's plugin list when it is built. Set it before the editor mounts, or remount it with a new `key`."
    );
  }, [maxLength]);
  const showToolbar = editable && groups.length > 0;
  const showBubble = editable && bubbleGroups.length > 0;
  return /* @__PURE__ */ jsx(
    FieldFrame,
    {
      label,
      tooltip,
      tooltipDescription,
      required,
      hideRequiredIndicator,
      hint,
      error,
      isInvalid,
      showError,
      size,
      disabled,
      fullWidth,
      className,
      children: /* @__PURE__ */ jsxs(
        "div",
        {
          ref: shellRef,
          className: cn(
            SHELL,
            SHELL_EDGE,
            CONTROL_RADIUS,
            // Ring COLOUR and the disabled fade are independent clauses — composed the way FieldShell
            // does it. As one ternary the disabled branch REPLACES the colour, and `ring-1` is still in
            // the base, so `--tw-ring-color` falls back to `currentcolor`: a disabled field draws its
            // edge in the TEXT colour, near-white in dark. Textarea's own note records that exact bug.
            isInvalid ? "after:ring-error_subtle focus-within:after:ring-focus-ring-error" : "after:ring-primary focus-within:after:ring-focus-ring",
            "focus-within:after:ring-2",
            disabled && "cursor-not-allowed opacity-50",
            // Last, so every geometry class above it is overridden rather than merged against.
            fullscreen && SHELL_FULLSCREEN
          ),
          "data-fullscreen": fullscreen || void 0,
          tabIndex: fullscreen ? -1 : void 0,
          children: [
            findReplace && editor ? /* @__PURE__ */ jsx(FindBar, { editor, state: find, size, labels: t }) : null,
            showToolbar && editor ? /* @__PURE__ */ jsx(
              ToolbarView,
              {
                editor,
                groups,
                size,
                labels: t,
                snapshot,
                disabled,
                ariaLabel: t.toolbar,
                view,
                onToggleView,
                onOpenPopover: openPopoverAt,
                onOpenSurface: openPopoverAtCaret
              }
            ) : null,
            editor ? /* @__PURE__ */ jsxs(Fragment, { children: [
              /* @__PURE__ */ jsx(LinkPopover, { editor, labels: t, open: popover?.tool === "link", onOpenChange: closePopover, anchor: popover?.anchor }),
              /* @__PURE__ */ jsx(ImagePopover, { editor, labels: t, open: popover?.tool === "image", onOpenChange: closePopover, anchor: popover?.anchor }),
              /* @__PURE__ */ jsx(TableInsertPopover, { editor, labels: t, open: popover?.tool === "table", onOpenChange: closePopover, anchor: popover?.anchor }),
              /* @__PURE__ */ jsx(
                ColorPopover,
                {
                  editor,
                  labels: t,
                  target: { kind: "mark", mark: TEXT_COLOR_MARK },
                  colors: paletteColors,
                  ...customColorProps,
                  open: popover?.tool === "textColor",
                  onOpenChange: closePopover,
                  anchor: popover?.anchor
                }
              ),
              /* @__PURE__ */ jsx(
                ColorPopover,
                {
                  editor,
                  labels: t,
                  target: { kind: "mark", mark: HIGHLIGHT_MARK },
                  colors: paletteColors,
                  ...customColorProps,
                  open: popover?.tool === "highlight",
                  onOpenChange: closePopover,
                  anchor: popover?.anchor
                }
              ),
              /* @__PURE__ */ jsx(
                ColorPopover,
                {
                  editor,
                  labels: t,
                  target: { kind: "hr" },
                  colors: paletteColors,
                  ...customColorProps,
                  modes: hrColorModes,
                  open: popover?.tool === "hrColor",
                  onOpenChange: closePopover,
                  anchor: popover?.anchor
                }
              ),
              /* @__PURE__ */ jsx(
                ColorPopover,
                {
                  editor,
                  labels: t,
                  target: { kind: "cell" },
                  colors: paletteColors,
                  ...customColorProps,
                  open: popover?.tool === "cellColor",
                  onOpenChange: closePopover,
                  anchor: popover?.anchor
                }
              ),
              /* @__PURE__ */ jsx(SuggestionMenu, { state: slash }),
              /* @__PURE__ */ jsx(SuggestionMenu, { state: mention }),
              dragHandle && editable ? /* @__PURE__ */ jsx(DragHandle, { editor, containerRef: shellRef, labels: t }) : null,
              editable ? /* @__PURE__ */ jsx(TableGrips, { editor, containerRef: shellRef, labels: t }) : null,
              editable ? /* @__PURE__ */ jsxs(Fragment, { children: [
                /* @__PURE__ */ jsx(ImageResizer, { editor, containerRef: shellRef, labels: t, onAnnounce: setImageMessage }),
                /* @__PURE__ */ jsx(ImageToolbar, { editor, size, labels: t, snapshot, onOpenPopover: openPopoverAtCaret }),
                /* @__PURE__ */ jsx(LinkToolbar, { editor, size, labels: t, onOpenPopover: openPopoverAtCaret }),
                /* @__PURE__ */ jsx(TableToolbar, { editor, size, labels: t, onOpenPopover: openPopoverAtCaret }),
                /* @__PURE__ */ jsx(HrToolbar, { editor, size, labels: t, onOpenPopover: openPopoverAtCaret })
              ] }) : null,
              /* @__PURE__ */ jsx("div", { "aria-live": "polite", "aria-atomic": "true", className: "sr-only", children: imageMessage || announcement })
            ] }) : null,
            showBubble && editor ? /* @__PURE__ */ jsx(
              BubbleToolbar,
              {
                editor,
                groups: bubbleGroups,
                size,
                labels: t,
                snapshot,
                anchor: selectionAnchor,
                view,
                onToggleView,
                onOpenPopover: openPopoverAtCaret
              }
            ) : null,
            /* @__PURE__ */ jsx(Field.Control, { render: /* @__PURE__ */ jsx("input", { type: "hidden", value: value ?? "", readOnly: true }) }),
            /* @__PURE__ */ jsx(
              EditorContent,
              {
                editor,
                className: cn(
                  "relative min-w-0 flex-1 overflow-y-auto",
                  PROSE,
                  PROSE_NUMBERING[numbering],
                  PROSE_PAD[size],
                  // After `PROSE_PAD`, so tailwind-merge lets the gutter win over that step's `px-*`.
                  dragHandle && editable && DRAG_GUTTER,
                  PROSE_MIN_H[size],
                  CONTROL_TEXT[size],
                  // The measure caps `.ProseMirror` and not this scroller: the padding, the drag gutter and
                  // the scrollbar belong to the BOX, so capping the box would centre the gutter with the
                  // text and leave the scrollbar floating in the middle of the page. `max-w-*` is read from
                  // a custom property because Tailwind scans source TEXT — an interpolated `max-w-[720px]`
                  // compiles to nothing at all, silently (the trap `prose.ts` opens with).
                  maxWidth !== null && MEASURE
                ),
                style: maxWidth !== null ? { "--jz-rte-measure": `${maxWidth}px` } : void 0
              }
            ),
            count !== "none" && editor ? /* @__PURE__ */ jsx(CountBar, { editor, count, maxLength, size, labels: t }) : null
          ]
        }
      )
    }
  );
}
function RichTextContent({ value, size = "md", numbering = "decimal", className }) {
  return /* @__PURE__ */ jsx("div", { className: cn("jz-prose", PROSE_NUMBERING[numbering], CONTROL_TEXT[size], className), dangerouslySetInnerHTML: { __html: value } });
}
RichTextContent.displayName = "RichTextContent";

export { RichTextContent, RichTextEditor };
//# sourceMappingURL=chunk-XPY3XT7L.js.map
//# sourceMappingURL=chunk-XPY3XT7L.js.map