// Shared reader for the committed `api-snapshot.md`.
//
// Two gates parse that file — `props:check` (open scalar props) and `state:check` (one state owner)
// — and they must agree on what a "member" is. It lives here rather than being copied so a fix to
// the splitter cannot land in one gate and miss the other; the splitter has already been wrong once
// in a way that silently truncated 51 of 110 interfaces while still printing ✓.
//
// The snapshot is the right substrate for both: it lists every public export's members with their
// DECLARED types and is kept fresh by `api:check`, so a gate sees exactly the public surface — no
// false positives from internal style maps a source regex would report as props.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const SNAPSHOT = join(dirname(fileURLToPath(import.meta.url)), "..", "api-snapshot.md");

/** One `- \`interface\` **Name** — { a?: string; … }` line from the snapshot. */
const DECL = /^- `(interface|type)` \*\*(\w+)\*\* — (.*)$/;

/**
 * `name: Type`, with the two decorations a real member is allowed to carry.
 *
 * **`readonly`** — a read-only prop is still a prop, and `SidebarState` is three of them. Without this
 * the whole interface read as unparseable, which the callers correctly refuse to pass on: an unread
 * member is an unchecked prop.
 *
 * **A quoted name may hold anything but a quote.** `[\w-]+` could not read
 * `"~jenosize.sidebarState"` — a brand key, where the `~` and the `.` are the point. The unquoted branch
 * stays narrow, because an unquoted member genuinely cannot contain either.
 */
const MEMBER = /^(?:readonly\s+)?(?:"([^"]+)"|([\w-]+))(\?)?:\s*(.+)$/;

/**
 * Members that legitimately are not `name: Type` — an index signature, a call/construct signature.
 * Anything ELSE the regex cannot read is a parse failure, not a member to skip.
 */
const NOT_A_PROP = /^(\[|\(|new\s|readonly\s*\[)/;

/**
 * Split an interface body's top-level members on `;`, ignoring nested braces/brackets/parens.
 *
 * `<` / `>` are deliberately NOT counted. They used to be, and the `>` in an arrow type
 * (`onChange: (v: string) => void`) has no matching `<` — so the first arrow-typed member drove
 * `depth` to 0 and every later `;` stopped splitting. That silently truncated 51 of 110 interfaces
 * (`TableProps` was read as 2 of its 32 props) while the gate still printed `✓`. Generics are safe
 * to ignore because a type argument list never contains a top-level `;` — nested object types
 * inside one are still bounded by `{ … }`.
 *
 * Throws on an unbalanced body: a parse a gate cannot complete must fail loudly, never pass quietly.
 */
export function members(body) {
  const out = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (c === "{" || c === "[" || c === "(") depth++;
    else if (c === "}" || c === "]" || c === ")") depth--;
    else if (c === ";" && depth === 1) {
      out.push(body.slice(start, i));
      start = i + 1;
    }
  }
  if (depth !== 0) throw new Error(`unbalanced interface body (depth ${depth}): ${body.slice(0, 120)}…`);
  return out.map((m) => m.trim()).filter(Boolean);
}

/**
 * Every exported `interface` in the snapshot, as `Name → { props: [{name, optional, type}], raw }`.
 *
 * Also returns `unreadable` — members the member regex could not parse. A caller MUST fail on a
 * non-empty list: a gate that cannot read its input must not report success on a partial read.
 */
export function parseSnapshotInterfaces(src = readFileSync(SNAPSHOT, "utf8")) {
  const interfaces = new Map();
  const unreadable = [];

  for (const line of src.split("\n")) {
    const m = line.match(DECL);
    if (!m || m[1] !== "interface") continue;
    const [, , name, rhs] = m;
    if (interfaces.has(name)) continue; // the same export appears under several subpaths
    const brace = rhs.indexOf("{");
    if (brace === -1) continue;
    const props = [];
    for (const member of members(rhs.slice(brace))) {
      const text = member
        .replace(/^\{\s*/, "")
        .replace(/\}\s*$/, "")
        .trim();
      if (!text) continue;
      const pm = text.match(MEMBER);
      if (!pm) {
        if (!NOT_A_PROP.test(text)) unreadable.push({ iface: name, text });
        continue;
      }
      props.push({ name: pm[1] ?? pm[2], optional: pm[3] === "?", type: pm[4].trim() });
    }
    interfaces.set(name, { props, raw: rhs });
  }

  return { interfaces, unreadable };
}
