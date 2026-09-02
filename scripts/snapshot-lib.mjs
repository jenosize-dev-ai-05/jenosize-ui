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
 * A METHOD member — `queryAt(point: {…}): readonly RenderedFeature[]`, optionally generic.
 *
 * It is a member, so it must not land in `unreadable` (a gate that cannot read its input fails, and
 * `MapHandle`'s five methods took `state:check` down that way the moment the map entered the public
 * surface). It is not a VALUE prop either, so callers get it flagged `method: true` and skip it
 * rather than silently treating the parameter list as a type. Kept separate from `NOT_A_PROP`
 * deliberately: that set is "not a member at all", and swallowing methods into it would hide a
 * genuinely malformed line.
 */
const METHOD = /^(?:readonly\s+)?(?:"([^"]+)"|([\w-]+))(\?)?\s*(?:<[^(]*>)?\((.*)$/;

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

  /* The TAIL — a final member with no trailing `;`.
   *
   * An interface body in the snapshot always ends `…; }`, so the loop above captured everything and
   * this looked unnecessary for years. A `type` alias's object arm does not: `{ readonly kind: "tiles";
   * readonly tiles: …; readonly maxzoom?: number }` ends without one, so the LAST member of every arm
   * was silently dropped — `maxzoom` from the tiles arm, `url` and `glyphs` from the tilejson arm.
   * Which is a second, quieter half of the same blind spot: even once the parser started reading type
   * aliases, it read all but the last field of each.
   *
   * Guarded on `:` so an interface's closing `}` is not mistaken for a member. */
  const tail = body
    .slice(start)
    .replace(/\}\s*$/, "")
    .trim();
  if (tail.includes(":")) out.push(tail);

  return out.map((m) => m.trim()).filter(Boolean);
}

/**
 * Every exported `interface` in the snapshot, as `Name → { props: [{name, optional, type, method}], raw }`.
 *
 * `method: true` marks a METHOD member (`fitBounds(move: FitBoundsMove): void`) — a member, but not a
 * value a caller passes, so the prop-shaped rules skip it while the parse stays complete.
 *
 * Also returns `unreadable` — members the member regex could not parse. A caller MUST fail on a
 * non-empty list: a gate that cannot read its input must not report success on a partial read.
 */
/**
 * Every top-level `{ … }` block in a type alias's right-hand side.
 *
 * A union of object literals is the shape this exists for — `MapTileSource` is three arms and each
 * carries props a caller passes. Nested braces belong to the block that opened, so depth tracking is
 * what separates the arms from a nested option object.
 */
function objectBlocks(rhs) {
  const out = [];
  let depth = 0;
  let start = -1;
  for (let i = 0; i < rhs.length; i++) {
    const c = rhs[i];
    if (c === "{") {
      if (depth === 0) start = i;
      depth++;
    } else if (c === "}") {
      depth--;
      if (depth === 0 && start !== -1) {
        out.push(rhs.slice(start, i + 1));
        start = -1;
      }
    }
  }
  return out;
}

export function parseSnapshotInterfaces(src = readFileSync(SNAPSHOT, "utf8")) {
  const interfaces = new Map();
  const unreadable = [];

  for (const line of src.split("\n")) {
    const m = line.match(DECL);
    if (!m) continue;
    const [, kind, name, rhs] = m;
    if (interfaces.has(name)) continue; // the same export appears under several subpaths
    const brace = rhs.indexOf("{");
    if (brace === -1) continue;

    /* ── `type` aliases count, and excluding them was a real hole ──────────────────────────────────
     *
     * `DECL` has always matched both, and this loop then dropped every `type`. So a public shape
     * declared as an alias was invisible to `props:check`, and the map declared several: every arm of
     * `MapTileSource` (`glyphs`, `url`, `tiles`, `minzoom`/`maxzoom`), `MapFallback` (`image`, `alt`),
     * `MapScale` (`edges`, `center`, `rate.per`). Those are open `string`s and `number`s on the public
     * surface with no recorded reason, and the gate printed a tick because it never saw them.
     *
     * A union of object literals is read as the UNION of its arms' members: `MapTileSource` has three
     * arms and all three carry real props a caller passes. That is why the scan below walks every
     * `{ … }` block rather than only the first. An alias with no braces at all (`type X = "a" | "b"`)
     * has no members and falls out above. */
    const blocks = kind === "interface" ? [rhs.slice(brace)] : objectBlocks(rhs);
    const props = [];
    for (const member of blocks.flatMap((block) => members(block))) {
      const text = member
        .replace(/^\{\s*/, "")
        .replace(/\}\s*$/, "")
        .trim();
      if (!text) continue;
      const pm = text.match(MEMBER);
      if (!pm) {
        // A method reads as `name(…)`, which `MEMBER` cannot match — check it BEFORE declaring the
        // line unreadable, and record it as a member so nothing downstream reads a partial view.
        const mm = text.match(METHOD);
        if (mm) {
          props.push({ name: mm[1] ?? mm[2], optional: mm[3] === "?", type: text, method: true });
          continue;
        }
        if (!NOT_A_PROP.test(text)) unreadable.push({ iface: name, text });
        continue;
      }
      props.push({ name: pm[1] ?? pm[2], optional: pm[3] === "?", type: pm[4].trim(), method: false });
    }
    /* The `extends` clause, captured so a reader can FOLLOW it. Snapshot bodies print only an
     * interface's OWN members, so `interface A extends B { x }` yields `[x]` and every inherited
     * member is invisible. That is how `state:check` came to compare one prop name out of eight:
     * `UseMapViewOptions extends UseMapViewBaseOptions` declares only `layers`, so the other seven
     * options — `camera`, `selection`, `time` and the four callbacks — were never in the comparison,
     * and a `<DataMap time>` prop shadowing `useMapView({ time })` sailed through the rule written to
     * catch exactly that. */
    const ext = rhs.slice(0, brace).match(/\bextends\s+([^{]+)/);
    const parents = ext
      ? (ext[1] ?? "")
          .split(",")
          // A generic argument may itself contain a comma; take the head, which is the name.
          .map((one) => one.trim().replace(/<.*$/, ""))
          .filter(Boolean)
      : [];
    interfaces.set(name, { props, raw: rhs, parents });
  }

  /* Resolve inheritance AFTER the whole file is read, because a parent can be declared later — and
   * iteratively, because a chain can be more than one deep. A missing parent is left alone rather
   * than treated as empty: an interface extending something non-public is a real case, and silently
   * reading it as "no inherited members" is the failure mode this whole block exists to remove. */
  const flatten = (name, seen = new Set()) => {
    const own = interfaces.get(name);
    if (!own || seen.has(name)) return [];
    seen.add(name);
    const inherited = own.parents.flatMap((parent) => flatten(parent, seen));
    // Own members WIN a name collision — that is what redeclaring a member in a subinterface means.
    const ownNames = new Set(own.props.map((prop) => prop.name));
    return [...inherited.filter((prop) => !ownNames.has(prop.name)), ...own.props];
  };
  for (const [name, entry] of interfaces) entry.allProps = flatten(name);

  return { interfaces, unreadable };
}
