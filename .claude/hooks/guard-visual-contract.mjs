#!/usr/bin/env node
// jenosize-ui — PreToolUse guardrail for the visual contract.
//
// Edit-time companion to the eslint rule in eslint.config.mjs (same vocabulary).
// Scoped to src/components/**.{ts,tsx}. Two checks on the PROPOSED new content:
//   1. raw Tailwind ramp stop  -> ADVISORY warning (eslint/CI is the hard gate)
//   2. an `as=` / `as?:` prop   -> HARD DENY (no legitimate use; we use `render`)
// A line annotated `raw-ramp-ok` is exempt from check #1.
//
// Hooks only see Claude's own Edit/MultiEdit/Write calls — they are a fast nudge,
// not the enforcement boundary. The eslint gate in CI is.

import process from "node:process";

const RAMP =
  "(?:gray|brand|success|warning|error|slate|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)";
const PROP = "(?:bg|text|border|ring|from|via|to|fill|stroke|outline|divide|accent|caret|decoration|placeholder)";
const STOP = "(?:25|50|100|200|300|400|500|600|700|800|900|950)";
const RAMP_RE = new RegExp(`${PROP}-${RAMP}-${STOP}`);
// `as=` as a JSX attribute or `as?:`/`as:` property signature. A TS cast (`x as T`)
// has no `=`/`:` immediately after `as` + identifier, so it is not matched.
const AS_RE = /(?<![\w-])as\s*[=:?]/;

function readStdin() {
  return new Promise((resolve) => {
    let data = "";
    process.stdin.setEncoding("utf8");
    process.stdin.on("data", (chunk) => (data += chunk));
    process.stdin.on("end", () => resolve(data));
    // If nothing is piped, don't hang.
    setTimeout(() => resolve(data), 1000);
  });
}

/** Collect the proposed new text across Edit / MultiEdit / Write shapes. */
function proposedText(toolName, input) {
  if (!input) return "";
  if (toolName === "Write") return input.content ?? "";
  if (toolName === "Edit") return input.new_string ?? "";
  if (toolName === "MultiEdit") return (input.edits ?? []).map((e) => e?.new_string ?? "").join("\n");
  return "";
}

function emit(obj) {
  process.stdout.write(JSON.stringify(obj));
}

const raw = await readStdin();
let payload;
try {
  payload = JSON.parse(raw);
} catch {
  process.exit(0); // not our concern if we can't parse
}

const toolName = payload.tool_name ?? "";
const input = payload.tool_input ?? {};
const filePath = input.file_path ?? "";

// Only govern component source.
const inScope = /\/src\/components\/.+\.(?:ts|tsx)$/.test(filePath) && !/\.test\.(?:ts|tsx)$/.test(filePath);
if (!inScope) process.exit(0);

const text = proposedText(toolName, input);
const lines = text.split("\n");

// --- check #2 (hard): an `as` prop -----------------------------------------
const asLine = lines.findIndex((l) => AS_RE.test(l));
if (asLine !== -1) {
  emit({
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: "deny",
      permissionDecisionReason: `jenosize-ui: an \`as\` prop is not allowed in components (${filePath}:${asLine + 1}). Use Base UI's polymorphic \`render\` prop via useRender — see src/components/button/Button.tsx.`,
    },
  });
  process.exit(0);
}

// --- check #1 (advisory): raw ramp stop -------------------------------------
const rampLine = lines.findIndex((l) => RAMP_RE.test(l) && !l.includes("raw-ramp-ok"));
if (rampLine !== -1) {
  emit({
    systemMessage: `⚠️ jenosize-ui: raw Tailwind ramp stop in ${filePath}:${rampLine + 1} ("${lines[rampLine].trim().slice(0, 80)}"). Use a semantic @theme role (bg-primary, text-secondary, border-secondary, bg-utility-<hue>-<stop>, …) or add one to src/styles/theme.css. eslint will block this in CI. Deliberate exception: annotate the line /* raw-ramp-ok: reason */.`,
  });
  process.exit(0);
}

process.exit(0);
