import * as React from "react";

import { Button, Textarea, type TextareaResize, type TextareaSize } from "../../src";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlSelect } from "../ui/controls/ControlSelect";
import { ControlTextInput } from "../ui/controls/ControlTextInput";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";

/* ================================================================= shared data */

const SIZE_OPTIONS = [
  { value: "sm", label: "sm" },
  { value: "md", label: "md" },
  { value: "lg", label: "lg" },
] as const;

const RESIZE_OPTIONS = [
  { value: "vertical", label: "vertical" },
  { value: "none", label: "none" },
] as const;

const ERROR_MESSAGE = "Bio must be at least 20 characters.";
const TOOLTIP_TITLE = "Shown on your public profile";
const TOOLTIP_DESCRIPTION = "Markdown is rendered on your profile page.";

/** A multi-line seed value so the auto-resize growth (and overflow scroll) is visible. */
const MULTILINE = ["Line one — type more and the box grows to fit.", "Line two keeps the field tall.", "Line three.", "Line four.", "Line five."].join("\n");

const LONG_TEXT =
  "Untitled UI is a design system and component library. This pre-filled value deliberately runs well past the visible height of the control so the textarea overflows and a vertical scrollbar appears. " +
  "Keep typing and the box does not grow (auto-resize is off here); instead the content scrolls inside the fixed row count. " +
  "We repeat to be sure it overflows: lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.";

const LONG_WORD = "Supercalifragilisticexpialidocious-pneumonoultramicroscopicsilicovolcanoconiosis-antidisestablishmentarianism";

/* ================================================================= page scaffolds */

/** Section heading that opens each locked section (Stories · behavioral · reference). */
function Category({ title, description }: { title: string; description?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 border-t border-border pt-10">
      <h2 className="text-xl font-semibold text-fg">{title}</h2>
      {description ? <p className="text-sm text-fg-muted">{description}</p> : null}
    </div>
  );
}

/** Shared shell so every behavioral/story playground reads as ONE thing: a live preview + the
 *  controls that drive it (+ an optional note/code footer). Takes `controls` as a prop, so
 *  `pnpm play:check` treats it as a scaffold (the concrete playground that USES it supplies its
 *  own code footer). Copied verbatim from `InputPage` — the Field-family pattern-setter. */
function StoryPlayground({
  title,
  description,
  preview,
  controls,
  footer,
}: {
  title: string;
  description: React.ReactNode;
  preview: React.ReactNode;
  controls: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">{title}</h3>
        <p className="text-sm text-fg-muted">{description}</p>
      </div>
      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[220px] items-center justify-center rounded-lg border border-border bg-bg p-6">{preview}</div>
        <ControlPanel>{controls}</ControlPanel>
      </div>
      {footer}
    </section>
  );
}

/* ============================================================ 1 · KITCHEN-SINK */

type Cfg = {
  size: TextareaSize;
  label: string;
  tooltip: string;
  tooltipDescription: boolean;
  hint: string;
  placeholder: string;
  rows: string;
  invalid: boolean;
  error: boolean;
  resize: TextareaResize;
  autoResize: boolean;
  scrollFade: boolean;
  fullWidth: boolean;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
};

function parseRows(raw: string): number | undefined {
  const n = Math.trunc(Number(raw));
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

function buildTextareaCode(c: Cfg): string {
  const p: string[] = [];
  const rows = parseRows(c.rows);
  if (c.label) p.push(`label="${c.label}"`);
  // A label-less field still needs an accessible name — mirror the live preview's fallback.
  else p.push(`aria-label="Description"`);
  if (c.size !== "md") p.push(`size="${c.size}"`);
  if (c.tooltip) p.push(`tooltip="${c.tooltip}"`);
  if (c.tooltip && c.tooltipDescription) p.push(`tooltipDescription="${TOOLTIP_DESCRIPTION}"`);
  if (c.placeholder) p.push(`placeholder="${c.placeholder}"`);
  // Hint is hidden while an error is shown, so only emit it when there is no error.
  if (c.hint && !c.error) p.push(`hint="${c.hint}"`);
  if (rows !== undefined) p.push(`rows={${rows}}`);
  if (c.error) p.push(`error="${ERROR_MESSAGE}"`);
  else if (c.invalid) p.push("invalid");
  if (c.autoResize) p.push("autoResize");
  else if (c.resize !== "vertical") p.push(`resize="${c.resize}"`);
  if (c.scrollFade) p.push("scrollFade");
  if (c.fullWidth) p.push("fullWidth");
  if (c.required) p.push("required");
  if (c.disabled) p.push("disabled");
  if (c.readOnly) p.push("readOnly");
  if (p.length === 0) return "<Textarea />";
  return `<Textarea\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function TextareaPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    size: "md",
    label: "Description",
    tooltip: "",
    tooltipDescription: false,
    hint: "Markdown is supported.",
    placeholder: "Tell us what happened…",
    rows: "",
    invalid: false,
    error: false,
    resize: "vertical",
    autoResize: false,
    scrollFade: false,
    fullWidth: true,
    disabled: false,
    readOnly: false,
    required: false,
  });

  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">Textarea playground</h3>
        <p className="text-sm text-fg-muted">Configure one textarea and copy the code — every prop is a control.</p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[220px] items-center justify-center rounded-lg border border-border bg-bg p-6">
          <div className="w-full max-w-md">
            <Textarea
              size={cfg.size}
              label={cfg.label || undefined}
              aria-label={cfg.label ? undefined : "Description"}
              tooltip={cfg.tooltip || undefined}
              tooltipDescription={cfg.tooltip && cfg.tooltipDescription ? TOOLTIP_DESCRIPTION : undefined}
              hint={cfg.hint || undefined}
              placeholder={cfg.placeholder || undefined}
              rows={parseRows(cfg.rows)}
              invalid={cfg.invalid}
              error={cfg.error ? ERROR_MESSAGE : undefined}
              resize={cfg.resize}
              autoResize={cfg.autoResize}
              scrollFade={cfg.scrollFade}
              fullWidth={cfg.fullWidth}
              disabled={cfg.disabled}
              readOnly={cfg.readOnly}
              required={cfg.required}
            />
          </div>
        </div>

        <ControlPanel>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <ControlTextInput label="Label" value={cfg.label} onChange={(v) => set("label", v)} />
          <ControlTextInput label="Tooltip" value={cfg.tooltip} onChange={(v) => set("tooltip", v)} placeholder="Help-circle after the label" />
          {cfg.tooltip ? <ControlToggle label="Tooltip description" checked={cfg.tooltipDescription} onChange={(v) => set("tooltipDescription", v)} /> : null}
          <ControlTextInput label="Hint" value={cfg.hint} onChange={(v) => set("hint", v)} />
          <ControlTextInput label="Placeholder" value={cfg.placeholder} onChange={(v) => set("placeholder", v)} />
          <ControlTextInput
            label="Rows"
            value={cfg.rows}
            onChange={(v) => set("rows", v)}
            placeholder={`size default (${{ sm: 3, md: 4, lg: 5 }[cfg.size]})`}
          />
          <Field label="Resize" hint={cfg.autoResize ? "Ignored while autoResize is on." : undefined}>
            <SegmentedControl aria-label="Resize" value={cfg.resize} options={RESIZE_OPTIONS} onChange={(v) => set("resize", v)} />
          </Field>
          <ControlToggle label="Auto-resize" checked={cfg.autoResize} onChange={(v) => set("autoResize", v)} />
          <ControlToggle label="Scroll fade" checked={cfg.scrollFade} onChange={(v) => set("scrollFade", v)} />
          <ControlToggle label="Invalid" checked={cfg.invalid} onChange={(v) => set("invalid", v)} />
          <ControlToggle label="Error" checked={cfg.error} onChange={(v) => set("error", v)} />
          <ControlToggle label="Required" checked={cfg.required} onChange={(v) => set("required", v)} />
          <ControlToggle label="Full width" checked={cfg.fullWidth} onChange={(v) => set("fullWidth", v)} />
          <ControlToggle label="Disabled" checked={cfg.disabled} onChange={(v) => set("disabled", v)} />
          <ControlToggle label="Read-only" checked={cfg.readOnly} onChange={(v) => set("readOnly", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildTextareaCode(cfg)} />
    </section>
  );
}

/* ============================================================ 2 · STORIES — real context */

/* ---- Support reply composer (the hero) — the clearest "what a Textarea is for" ---- */

const COMPOSER_CODE =
  String.raw`function ReplyComposer() {
  const [reply, setReply] = React.useState(
    "Hi Olivia — thanks for flagging this.\nWe reproduced the broken CSV export on our side and a fix is rolling out tonight.\nI'll follow up here the moment it lands."
  );
  const over = reply.length > 500;

  return (
    <form className="…card…" onSubmit={(e) => e.preventDefault()}>
      <div>
        <span>Ticket #4821 — CSV export fails</span>
        <span>Olivia Rhye · olivia@acme.com</span>
      </div>

      {/* controlled + autoResize — the box grows with the draft; a live budget in the
          hint flips to error past 500 characters, which also disables Send */}
      <Textarea
        label="Reply"
        tooltip="Visible to the customer"
        tooltipDescription="Replies are sent by email immediately."
        required
        autoResize
        fullWidth
        value={reply}
        onChange={(e) => setReply(e.target.value)}
        hint={` +
  "`${reply.length} / 500 characters`" +
  `}
        error={over ? "Reply is over the 500-character limit." : undefined}
      />

      <div className="flex justify-end gap-3">
        <Button variant="secondary">Save draft</Button>
        <Button type="submit" disabled={over}>Send reply</Button>
      </div>
    </form>
  );
}`;

function SupportReplyComposer() {
  const LIMIT = 500;
  const [reply, setReply] = React.useState(
    [
      "Hi Olivia — thanks for flagging this.",
      "We reproduced the broken CSV export on our side and a fix is rolling out tonight.",
      "I'll follow up here the moment it lands.",
    ].join("\n")
  );
  const [sent, setSent] = React.useState(false);
  const over = reply.length > LIMIT;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setSent(true);
      }}
      className="flex w-full max-w-md flex-col gap-4 rounded-xl border border-border bg-bg p-5 shadow-xs"
    >
      <div className="flex flex-col gap-0.5">
        <span className="text-sm font-semibold text-fg">Ticket #4821 — CSV export fails</span>
        <span className="text-xs text-fg-muted">Olivia Rhye · olivia@acme.com</span>
      </div>
      <Textarea
        label="Reply"
        tooltip="Visible to the customer"
        tooltipDescription="Replies are sent by email immediately."
        required
        autoResize
        fullWidth
        value={reply}
        onChange={(e) => {
          setReply(e.target.value);
          setSent(false);
        }}
        hint={`${reply.length} / ${LIMIT} characters`}
        error={over ? `Reply is over the ${LIMIT}-character limit.` : undefined}
      />
      <div className="flex justify-end gap-3">
        <Button variant="secondary">Save draft</Button>
        <Button type="submit" disabled={over}>
          Send reply
        </Button>
      </div>
      {sent ? <p className="text-right text-sm text-fg-success">Reply sent to olivia@acme.com.</p> : null}
    </form>
  );
}

/* ---- Comment composer (mini-playground) — auto-grow in a thread ---- */

type CommentCfg = { size: TextareaSize; autoResize: boolean; rows: string };

// `"default"` is the "no rows prop" sentinel — `parseRows` rejects it, so the preview and the
// code-gen both fall back to the size's built-in row count.
const COMMENT_ROWS_OPTIONS = [
  { value: "default", label: "size default" },
  { value: "1", label: "1 (single line)" },
  { value: "2", label: "2" },
  { value: "6", label: "6" },
] as const;

function buildCommentCode(c: CommentCfg, draft: string): string {
  const p = ['aria-label="Add a comment"', 'placeholder="Write a comment…"'];
  if (c.size !== "md") p.push(`size="${c.size}"`);
  const rows = parseRows(c.rows);
  if (rows !== undefined) p.push(`rows={${rows}}`);
  if (c.autoResize) p.push("autoResize");
  p.push("value={draft}", "onChange={(e) => setDraft(e.target.value)}", "fullWidth");
  return `const [draft, setDraft] = React.useState(${JSON.stringify(draft)});

{/* the composer box — ${c.autoResize ? "grows with the draft" : "a fixed-height box; longer drafts scroll"} */}
<Textarea
${p.map((s) => `  ${s}`).join("\n")}
/>

{/* the action row — Post stays disabled until there is something to post */}
<div className="flex items-center justify-between gap-3">
  <span className="text-xs text-fg-muted">Markdown supported</span>
  <Button size="sm" disabled={!draft.trim()}>Post comment</Button>
</div>`;
}

function CommentComposerPlayground() {
  const [cfg, setCfg] = React.useState<CommentCfg>({ size: "md", autoResize: true, rows: "1" });
  const [draft, setDraft] = React.useState("Looks great — one nit: the hero headline wraps awkwardly at 1280px.");

  return (
    <StoryPlayground
      title="Comment composer"
      description="The other half of what a textarea does: a chat-style box that starts small and grows with the draft. Type into it — with auto-grow on, rows sets the FLOOR (start at one line) and the box expands to fit; turn auto-grow off and rows becomes a hard height that longer drafts scroll inside."
      preview={
        <div className="flex w-full max-w-md flex-col gap-4 rounded-xl border border-border bg-bg p-5 shadow-xs">
          <div className="flex flex-col gap-1">
            <span className="text-sm font-semibold text-fg">Design review — Homepage hero</span>
            <span className="text-xs text-fg-muted">3 comments</span>
          </div>
          <div className="flex flex-col gap-1 rounded-lg bg-bg-subtle p-3">
            <span className="text-xs font-semibold text-fg">Phoenix Baker</span>
            <span className="text-sm text-fg-muted">Pushed the new spacing scale — take another look when you get a minute.</span>
          </div>
          <Textarea
            aria-label="Add a comment"
            size={cfg.size}
            rows={parseRows(cfg.rows)}
            autoResize={cfg.autoResize}
            placeholder="Write a comment…"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            fullWidth
          />
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-fg-muted">Markdown supported</span>
            <Button size="sm" disabled={!draft.trim()}>
              Post comment
            </Button>
          </div>
        </div>
      }
      controls={
        <>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => setCfg((c) => ({ ...c, size: v }))} />
          </Field>
          <ControlToggle label="Auto-grow" checked={cfg.autoResize} onChange={(v) => setCfg((c) => ({ ...c, autoResize: v }))} />
          <ControlSelect label="Rows" value={cfg.rows} options={COMMENT_ROWS_OPTIONS} onChange={(v) => setCfg((c) => ({ ...c, rows: v }))} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {cfg.autoResize
              ? "Auto-grow is on: the box is exactly as tall as the draft — one line when empty, taller as you type. It never scrolls."
              : "Auto-grow is off: the box keeps its fixed height and a longer draft scrolls inside it."}
          </p>
          <CodeBlock code={buildCommentCode(cfg, draft)} />
        </div>
      }
    />
  );
}

/* ---- Profile settings — a controlled bio with a character budget ---- */

const BIO_CODE =
  `const [bio, setBio] = React.useState(
  "Design systems engineer. I turn ambiguous product ideas into accessible, token-driven component libraries — and I write about the process."
);
const [headline, setHeadline] = React.useState("Native maxLength stops the keyboard at the cap.");

{/* soft budget — a live counter in the hint; past 200 chars the error takes over
    (the hint hides) and the field turns red, but typing is never blocked */}
<Textarea
  label="Bio"
  required
  tooltip="Shown on your public profile"
  tooltipDescription="Markdown is rendered on your profile page."
  value={bio}
  onChange={(e) => setBio(e.target.value)}
  hint={` +
  "`${bio.length} / 200 characters`" +
  `}
  error={bio.length > 200 ? "Bio is over the 200-character limit." : undefined}
  fullWidth
/>

{/* hard cap — the native maxLength passes straight through, so typing stops at 80 */}
<Textarea
  label="Headline"
  rows={2}
  maxLength={80}
  value={headline}
  onChange={(e) => setHeadline(e.target.value)}
  hint={` +
  "`${headline.length} / 80 characters — typing stops at the cap`" +
  `}
  fullWidth
/>`;

function ProfileBioSettings() {
  const SOFT_LIMIT = 200;
  const HARD_LIMIT = 80;
  const [bio, setBio] = React.useState(
    "Design systems engineer. I turn ambiguous product ideas into accessible, token-driven component libraries — and I write about the process."
  );
  const [headline, setHeadline] = React.useState("Native maxLength stops the keyboard at the cap.");
  const over = bio.length > SOFT_LIMIT;

  return (
    <div className="flex w-full max-w-md flex-col gap-5 rounded-xl border border-border bg-bg p-6 shadow-xs">
      <h4 className="text-md font-semibold text-fg">Public profile</h4>
      <Textarea
        label="Bio"
        required
        tooltip={TOOLTIP_TITLE}
        tooltipDescription={TOOLTIP_DESCRIPTION}
        value={bio}
        onChange={(e) => setBio(e.target.value)}
        hint={`${bio.length} / ${SOFT_LIMIT} characters`}
        error={over ? `Bio is over the ${SOFT_LIMIT}-character limit.` : undefined}
        fullWidth
      />
      <Textarea
        label="Headline"
        rows={2}
        maxLength={HARD_LIMIT}
        value={headline}
        onChange={(e) => setHeadline(e.target.value)}
        hint={`${headline.length} / ${HARD_LIMIT} characters — typing stops at the cap`}
        fullWidth
      />
    </div>
  );
}

/* ============================================================ 3 · BEHAVIORAL (the rubric) */

/* ---- Overflow — grow to fit, or cap and scroll ---- */

type GrowthMode = "fixed" | "auto";
type ContentPreset = "short" | "paragraph" | "lines" | "word";

const GROWTH_OPTIONS = [
  { value: "fixed", label: "Fixed rows" },
  { value: "auto", label: "Auto-grow" },
] as const;

const CONTENT_OPTIONS = [
  { value: "short", label: "Short (fits)" },
  { value: "paragraph", label: "Long paragraph" },
  { value: "lines", label: "Many hard line breaks" },
  { value: "word", label: "One unbroken word" },
] as const;

const ROWS_OPTIONS = [
  { value: "2", label: "2" },
  { value: "4", label: "4 (md default)" },
  { value: "8", label: "8" },
] as const;

const CONTENT_TEXT: Record<ContentPreset, string> = {
  short: "Shipped the new spacing scale.",
  paragraph: LONG_TEXT,
  lines: MULTILINE,
  word: LONG_WORD,
};

function growthNote(mode: GrowthMode, content: ContentPreset, rows: number, scrollFade: boolean): string {
  if (mode === "auto") {
    return (
      `Auto-grow: the box is re-measured on every keystroke and set to its content height, so it never scrolls — rows={${rows}} only sets the MINIMUM height. ` +
      (scrollFade ? "Scroll fade has nothing to fade here (an auto-grown box has no overflow)." : "")
    );
  }
  if (content === "short") return `Fixed height: rows={${rows}} pins the box, and this value fits inside it — nothing to scroll yet.`;
  if (content === "word")
    return `Fixed height: a single unbroken word wraps inside the box instead of scrolling sideways — the control never widens past its container.`;
  return (
    `Fixed height: the value is taller than rows={${rows}}, so the box caps there and the overflow scrolls vertically (the caret follows it). ` +
    (scrollFade
      ? "Scroll fade softens the clipped top/bottom edge into a gradient that follows the scroll position — bottom-only at the top, both edges mid-scroll."
      : "Turn on scroll fade to soften the hard clip at the edge.")
  );
}

function buildGrowthCode(mode: GrowthMode, content: ContentPreset, rows: number, scrollFade: boolean): string {
  const p = ['label="Release notes"', "value={text}", "onChange={(e) => setText(e.target.value)}", `rows={${rows}}`];
  if (mode === "auto") p.push("autoResize");
  if (scrollFade) p.push("scrollFade");
  p.push("fullWidth");
  return `const [text, setText] = React.useState(${JSON.stringify(CONTENT_TEXT[content])});

<Textarea
${p.map((s) => `  ${s}`).join("\n")}
/>`;
}

function GrowthPlayground() {
  const [mode, setMode] = React.useState<GrowthMode>("fixed");
  const [content, setContent] = React.useState<ContentPreset>("paragraph");
  const [rowsRaw, setRowsRaw] = React.useState("4");
  const [scrollFade, setScrollFade] = React.useState(false);
  const [text, setText] = React.useState(CONTENT_TEXT.paragraph);
  const rows = parseRows(rowsRaw) ?? 4;

  return (
    <StoryPlayground
      title="Overflow — grow to fit, or cap and scroll"
      description="A textarea has exactly two answers to “more text than fits”. Without autoResize the box is pinned at rows and the overflow scrolls inside it (scrollFade turns the hard clip into a gradient hint); with autoResize the box grows instead and never scrolls. Swap the content and watch which one you get."
      preview={
        <div className="w-full max-w-md">
          <Textarea
            label="Release notes"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={rows}
            autoResize={mode === "auto"}
            scrollFade={scrollFade}
            fullWidth
          />
        </div>
      }
      controls={
        <>
          <Field label="Growth">
            <SegmentedControl aria-label="Growth" value={mode} options={GROWTH_OPTIONS} onChange={(v) => setMode(v)} />
          </Field>
          <ControlSelect
            label="Content"
            value={content}
            options={CONTENT_OPTIONS}
            onChange={(v) => {
              setContent(v);
              setText(CONTENT_TEXT[v]);
            }}
          />
          <ControlSelect label="Rows" value={rowsRaw} options={ROWS_OPTIONS} onChange={(v) => setRowsRaw(v)} />
          <ControlToggle label="Scroll fade" checked={scrollFade} onChange={setScrollFade} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">{growthNote(mode, content, rows, scrollFade)}</p>
          <CodeBlock code={buildGrowthCode(mode, content, rows, scrollFade)} />
        </div>
      }
    />
  );
}

/* ---- Error / invalid in a real form — the Field validity contract ---- */

const MIN_REASON = 20;
const REASON_ERROR = "Tell us a little more — at least 20 characters.";

function buildReasonCode(hasError: boolean, required: boolean, showHint: boolean): string {
  const p = ['label="Why are you leaving?"'];
  if (required) p.push("required");
  p.push('placeholder="The more detail, the better…"', "value={reason}", "onChange={(e) => setReason(e.target.value)}");
  if (showHint) p.push('hint="This goes straight to the product team."');
  if (hasError) p.push(`error="${REASON_ERROR}"  // truthy ⇒ invalid; the hint is hidden`);
  p.push("fullWidth");
  return `<Textarea\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function ValidationPlayground() {
  const [reason, setReason] = React.useState("Too pricey");
  const [submitted, setSubmitted] = React.useState(true);
  const [required, setRequired] = React.useState(true);
  const [showHint, setShowHint] = React.useState(true);

  const tooShort = reason.trim().length < MIN_REASON;
  const error = submitted && tooShort ? REASON_ERROR : undefined;

  return (
    <StoryPlayground
      title="Validation & the Field contract"
      description="The rule the whole Field family shares, in a live form: a non-empty error implies invalid (red ring + aria-invalid + a red required asterisk) and replaces the hint while it shows. Keep typing past 20 characters and submit to watch the contract release."
      preview={
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            setSubmitted(true);
          }}
          className="flex w-full max-w-md flex-col gap-4"
        >
          <Textarea
            label="Why are you leaving?"
            required={required}
            placeholder="The more detail, the better…"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            hint={showHint ? "This goes straight to the product team." : undefined}
            error={error}
            fullWidth
          />
          <Button type="submit" fullWidth>
            Cancel my subscription
          </Button>
        </form>
      }
      controls={
        <>
          <ControlToggle label="Required (show *)" checked={required} onChange={setRequired} />
          <ControlToggle label="Hint" checked={showHint} onChange={setShowHint} />
          <button
            type="button"
            onClick={() => {
              setReason("Too pricey");
              setSubmitted(true);
            }}
            className="rounded-lg border border-border bg-bg px-3 py-2 text-sm font-semibold text-fg-secondary transition-colors hover:bg-bg-muted"
          >
            Reset to invalid
          </button>
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">
            {error
              ? "error is non-empty → the field is invalid (red ring + red *), and the message takes the hint's place under the box."
              : "Long enough → no error, so the hint returns and the ring/asterisk go back to their resting colour."}
          </p>
          <CodeBlock code={buildReasonCode(Boolean(error), required, showHint)} />
        </div>
      }
    />
  );
}

/* ---- Disabled / read-only ---- */

type FieldState = "default" | "disabled" | "readonly";

const STATE_OPTIONS = [
  { value: "default", label: "Default" },
  { value: "disabled", label: "Disabled" },
  { value: "readonly", label: "Read-only" },
] as const;

const STATE_NOTE: Record<FieldState, string> = {
  default: "Editable and submittable — the resting state. The resize grip is live.",
  disabled:
    "The whole control fades (opacity-50, not-allowed cursor) — the resize grip fades WITH it rather than disappearing — it is unfocusable, and its value is NOT submitted with the form.",
  readonly:
    "Stays full-contrast and its text is selectable/copyable, and it is still focusable and resizable — you just can't edit it. Unlike disabled, its value IS submitted.",
};

const RELEASE_NOTE_VALUE = "Fixed the CSV export for workspaces with more than 10,000 rows.\nAdded a Danish locale.";

function buildStateCode(state: FieldState, hasValue: boolean): string {
  const p = ['label="Release notes"'];
  if (hasValue) p.push(`defaultValue={${JSON.stringify(RELEASE_NOTE_VALUE)}}`);
  else p.push('placeholder="What changed in this release?"');
  if (state === "disabled") p.push("disabled");
  else if (state === "readonly") p.push("readOnly");
  p.push("fullWidth");
  return `<Textarea\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function StatePlayground() {
  const [state, setState] = React.useState<FieldState>("disabled");
  const [hasValue, setHasValue] = React.useState(true);

  return (
    <StoryPlayground
      title="Disabled & read-only"
      description="Two ways to lock a textarea, with different intent — and a different fate for the resize grip. Toggle a value to see how each renders full vs. empty."
      preview={
        <div className="w-full max-w-md" key={`${state}-${String(hasValue)}`}>
          <Textarea
            label="Release notes"
            defaultValue={hasValue ? RELEASE_NOTE_VALUE : undefined}
            placeholder={hasValue ? undefined : "What changed in this release?"}
            disabled={state === "disabled"}
            readOnly={state === "readonly"}
            fullWidth
          />
        </div>
      }
      controls={
        <>
          <ControlSelect label="State" value={state} options={STATE_OPTIONS} onChange={(v) => setState(v)} />
          <ControlToggle label="Has value" checked={hasValue} onChange={setHasValue} />
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">{STATE_NOTE[state]}</p>
          <CodeBlock code={buildStateCode(state, hasValue)} />
        </div>
      }
    />
  );
}

/* ---- The resize handle ---- */

const RESIZE_NOTE: Record<TextareaResize | "auto", string> = {
  vertical:
    'resize="vertical" (default): a drag grip sits in the bottom-right corner — our own SVG glyph painted into the native ::-webkit-resizer box, so it matches the design system instead of the OS handle. Drag it to grow or shrink the box; horizontal resizing is never offered (it would break the field\'s width contract).',
  none: 'resize="none": no grip is drawn and the height is whatever rows says (the size default, or the rows override) — a genuinely locked box. Nothing else is needed: rows and resize are independent, so rows={8} with resize="none" is a fixed eight-row field, and a draft taller than that scrolls inside instead of growing. Use it when the surrounding layout can\'t absorb a taller box.',
  auto: "autoResize wins over resize: the component manages the height itself, so it forces resize-none and the grip disappears — a box that re-measures on every keystroke can't also be dragged.",
};

// `"default"` is the "no rows prop" sentinel — the size's own row count governs. Spelled out
// rather than reusing the flat ROWS_OPTIONS above, whose "4 (md default)" label would lie here:
// this playground also drives `size`, so the default count moves with it.
const RESIZE_ROWS_OPTIONS = [
  { value: "default", label: "size default" },
  { value: "2", label: "2" },
  { value: "8", label: "8" },
] as const;

function buildResizeCode(resize: TextareaResize, autoResize: boolean, size: TextareaSize, rows: number | undefined): string {
  const p = ['aria-label="Release notes"'];
  if (size !== "md") p.push(`size="${size}"`);
  p.push('defaultValue="Drag the grip in the bottom-right corner to grow or shrink this box."');
  if (rows !== undefined) p.push(`rows={${rows}}`);
  if (autoResize) p.push("autoResize");
  else if (resize !== "vertical") p.push(`resize="${resize}"`);
  p.push("fullWidth");
  return `<Textarea\n${p.map((s) => `  ${s}`).join("\n")}\n/>`;
}

function ResizePlayground() {
  const [resize, setResize] = React.useState<TextareaResize>("vertical");
  const [autoResize, setAutoResize] = React.useState(false);
  const [size, setSize] = React.useState<TextareaSize>("md");
  const [rowsRaw, setRowsRaw] = React.useState("default");
  const rows = parseRows(rowsRaw);
  const key = `${resize}-${String(autoResize)}-${size}-${rowsRaw}`;

  return (
    <StoryPlayground
      title="The resize handle"
      description="Manual resizing is an affordance, not a given. Drag the grip in the live preview (WebKit browsers paint our custom glyph; others fall back to the native handle), then switch it off — or hand the height to autoResize and watch the grip go away. Rows and resize are independent knobs: set Rows to 8 and Resize to none for a fixed-height box with no grip at all."
      preview={
        <div className="w-full max-w-md" key={key}>
          <Textarea
            aria-label="Release notes"
            size={size}
            rows={rows}
            resize={resize}
            autoResize={autoResize}
            defaultValue="Drag the grip in the bottom-right corner to grow or shrink this box."
            fullWidth
          />
        </div>
      }
      controls={
        <>
          <Field label="Resize" hint={autoResize ? "Ignored while auto-grow is on." : undefined}>
            <SegmentedControl aria-label="Resize" value={resize} options={RESIZE_OPTIONS} onChange={(v) => setResize(v)} />
          </Field>
          <ControlToggle label="Auto-grow" checked={autoResize} onChange={setAutoResize} />
          <ControlSelect label="Rows" value={rowsRaw} options={RESIZE_ROWS_OPTIONS} onChange={(v) => setRowsRaw(v)} />
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={size} options={SIZE_OPTIONS} onChange={(v) => setSize(v)} />
          </Field>
        </>
      }
      footer={
        <div className="flex flex-col gap-3">
          <p className="text-sm text-fg-muted">{RESIZE_NOTE[autoResize ? "auto" : resize]}</p>
          <CodeBlock code={buildResizeCode(resize, autoResize, size, rows)} />
        </div>
      }
    />
  );
}

/* ============================================================ 4 · REFERENCE (appendix) */

/* Hand-authored source for the Reference blocks. Each block wraps its examples in ONE layout
 * `<div>`, and the fallback serializer only blank-line-separates TOP-LEVEL siblings — so an
 * auto-serialized Code tab would be a single wall that also leaks the page's own wrapper
 * (AGENTS §9). These strings show the examples themselves, blank-line separated, each named by
 * a short JSX comment (a uniform one-prop grid gets the blank line only, no per-item comment). */

const REF_SIZES_CODE = `{/* sm · md (default) · lg — the fixed visible row count steps 3 · 4 · 5 */}
<Textarea size="sm" label="Small (3 rows)" placeholder="Placeholder" fullWidth />
<Textarea size="md" label="Medium (4 rows)" placeholder="Placeholder" fullWidth />
<Textarea size="lg" label="Large (5 rows)" placeholder="Placeholder" fullWidth />

{/* rows overrides the fixed count — a taller/shorter box at the same density */}
<Textarea size="md" rows={2} label="rows={2} (compact md)" placeholder="Two visible rows" fullWidth />
<Textarea size="md" rows={8} label="rows={8} (tall md)" placeholder="Eight visible rows" fullWidth />`;

const REF_LABEL_CODE = `{/* label + hint — auto-associated with the control */}
<Textarea label="Description" hint="Markdown is supported." placeholder="Tell us what happened…" fullWidth />

{/* required (brand asterisk) + tooltip help-circle with a secondary line */}
<Textarea
  label="Bio"
  required
  tooltip="Shown on your public profile"
  tooltipDescription="Markdown is rendered on your profile page."
  placeholder="A short introduction"
  fullWidth
/>

{/* no label — name the field with aria-label instead */}
<Textarea aria-label="Notes" placeholder="Label-less field (aria-label)" fullWidth />`;

const REF_STATES_CODE = `{/* default — click to focus and see the 2px brand ring. focus is a live
    interaction, so it is not a prop; the preview above pins the focus /
    focus-error rows for the visual harness. */}
<Textarea label="Default" placeholder="Click to focus" fullWidth />

{/* invalid — 2px error ring, no message */}
<Textarea label="Invalid (no message)" defaultValue="short" invalid fullWidth />

{/* error — a non-empty string drives both the message and the error styling
    (the hint is hidden while an error shows) */}
<Textarea
  label="Error (with message)"
  error="Bio must be at least 20 characters."
  hint="This hint is hidden while the error shows."
  defaultValue="short"
  fullWidth
/>

{/* disabled — the whole control fades, resize grip included */}
<Textarea label="Disabled" defaultValue="This control is locked and faded — the grip fades with it." disabled fullWidth />

{/* read-only — selectable and readable, but locked */}
<Textarea label="Read-only" defaultValue="You can select and copy this text, but not edit it." readOnly fullWidth />`;

const REF_RESIZE_CODE = String.raw`const long =
  "Untitled UI is a design system and component library. This pre-filled value deliberately runs well past the visible height of the control so the textarea overflows and a vertical scrollbar appears. " +
  "Keep typing and the box does not grow (auto-resize is off here); instead the content scrolls inside the fixed row count. " +
  "We repeat to be sure it overflows: lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.";

{/* vertical (default) — custom drag grip in the bottom-right corner */}
<Textarea
  aria-label="Vertical resize"
  resize="vertical"
  defaultValue="Drag the handle in the bottom-right corner to grow or shrink me."
  fullWidth
/>

{/* none — height locked, no grip */}
<Textarea aria-label="No resize" resize="none" defaultValue="My height is locked — no drag handle is shown." fullWidth />

{/* none + rows — locked at a custom height; a longer value scrolls inside instead of growing */}
<Textarea aria-label="Locked at eight rows" resize="none" rows={8} defaultValue={long} fullWidth />

{/* autoResize (seeded) — grows to fit content, grip removed */}
<Textarea
  aria-label="Auto resize"
  autoResize
  defaultValue={"Line one — type more and the box grows to fit.\nLine two keeps the field tall.\nLine three.\nLine four.\nLine five."}
  fullWidth
/>

{/* autoResize (empty) — starts one row tall, grows as you type */}
<Textarea aria-label="Auto resize from empty" autoResize placeholder="Starts one row tall — type to grow" fullWidth />`;

const REF_SCROLL_CODE = `const long =
  "Untitled UI is a design system and component library. This pre-filled value deliberately runs well past the visible height of the control so the textarea overflows and a vertical scrollbar appears. " +
  "Keep typing and the box does not grow (auto-resize is off here); instead the content scrolls inside the fixed row count. " +
  "We repeat to be sure it overflows: lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.";

{/* default — a value past the fixed row count hard-clips and scrolls (the box never grows) */}
<Textarea aria-label="Without scroll fade" defaultValue={long} fullWidth />

{/* scrollFade — the top/bottom edge of overflowing text fades as a scroll hint,
    following the scroll position (the border moves to a wrapper so it stays crisp) */}
<Textarea aria-label="With scroll fade" defaultValue={long} scrollFade fullWidth />`;

const REF_WIDTH_CODE = `{/* default — hugs its container (native textarea sizing) */}
<Textarea label="Default width (hugs content)" placeholder="Native textarea sizing" />

{/* fullWidth — stretches to fill the available width */}
<Textarea label="fullWidth (fills the container)" placeholder="Stretches edge to edge" fullWidth />`;

const REF_EDGE_CODE = `{/* empty placeholder */}
<Textarea label="Empty with placeholder" placeholder="Start typing…" fullWidth />

{/* long unbroken word — wraps inside the box instead of overflowing horizontally */}
<Textarea
  label="Long single word (wraps)"
  defaultValue="Supercalifragilisticexpialidocious-pneumonoultramicroscopicsilicovolcanoconiosis-antidisestablishmentarianism"
  fullWidth
/>`;

/* ---------------------------------------------------------------- page */

export function TextareaPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Textarea"
        description="A Field-based multi-line text input: three sizes with fixed row counts (plus a rows override), label + tooltip + hint + error wiring, a required indicator, vertical / locked / auto-grow resize, and disabled/read-only states."
        importLine={'import { Textarea } from "jenosizeui"'}
      />

      {/* ============================ KITCHEN-SINK PLAYGROUND ============================ */}
      <TextareaPlayground />

      {/* ================================= STORIES ====================================== */}
      <Category
        title="Stories"
        description="Textarea doing real work — the composers and forms it actually ships in, and how it behaves when the draft outgrows the box."
      />

      <ExampleBlock
        hero
        title="Support reply composer"
        description="The clearest picture of what a Textarea is for: a real reply form. The box auto-grows with the draft, a live budget sits in the hint, and passing 500 characters flips the Field contract on and disables Send."
        code={COMPOSER_CODE}
        align="center"
      >
        <SupportReplyComposer />
      </ExampleBlock>

      <CommentComposerPlayground />

      <ExampleBlock
        title="Profile settings — a character budget"
        description="Two ways to bound the length, side by side in one settings card: a SOFT budget (a counter in the hint that flips to an error past the limit — you can still type and fix it) and a HARD cap (the native maxLength, which simply stops the keyboard)."
        code={BIO_CODE}
        align="center"
      >
        <ProfileBioSettings />
      </ExampleBlock>

      {/* ============================ BEHAVIORAL (the rubric) =========================== */}
      <Category
        title="Under real-world conditions"
        description="The behaviours a variant grid never shows: content outgrowing the box, the validity contract in a live form, locked fields, and the drag affordance — each its own playground."
      />

      <GrowthPlayground />
      <ValidationPlayground />
      <StatePlayground />
      <ResizePlayground />

      {/* =============================== REFERENCE ====================================== */}
      <Category
        title="Reference"
        description="The exhaustive matrix — every size, row count, resize mode, and state, in light AND dark. Coverage lives here so the stories above can stay focused."
      />

      <ExampleBlock
        title="Sizes & rows"
        description="sm · md (default) · lg. Padding, text scale, and the fixed visible row count step together — sm=3 rows, md=4 rows, lg=5 rows. rows overrides the fixed count for a taller/shorter box at the same density."
        code={REF_SIZES_CODE}
      >
        <div className="flex w-full flex-col gap-4">
          <div className="grid w-full gap-4 sm:grid-cols-3">
            <Textarea size="sm" label="Small (3 rows)" placeholder="Placeholder" fullWidth />
            <div>
              <Textarea size="md" label="Medium (4 rows)" placeholder="Placeholder" fullWidth />
            </div>
            <Textarea size="lg" label="Large (5 rows)" placeholder="Placeholder" fullWidth />
          </div>
          <div className="grid w-full gap-4 sm:grid-cols-2">
            <Textarea size="md" rows={2} label="rows={2} (compact md)" placeholder="Two visible rows" fullWidth />
            <Textarea size="md" rows={8} label="rows={8} (tall md)" placeholder="Eight visible rows" fullWidth />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Label, hint, tooltip & required"
        description="Field.Label + Field.Description, auto-associated with the control. required adds a brand asterisk; tooltip renders a help-circle after the label (tooltipDescription adds a secondary line); omit the label only with an aria-label."
        code={REF_LABEL_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <Textarea label="Description" hint="Markdown is supported." placeholder="Tell us what happened…" fullWidth />
          <Textarea label="Bio" required tooltip={TOOLTIP_TITLE} tooltipDescription={TOOLTIP_DESCRIPTION} placeholder="A short introduction" fullWidth />
          <Textarea aria-label="Notes" placeholder="Label-less field (aria-label)" fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="States"
        description="Click any live field to see the 2px brand focus ring (red in the error state) — the two captured rows below pin focus for the visual harness. Disabled fades the whole control, resize grip included; read-only stays readable but locked; a string error drives both the message and the error styling."
        code={REF_STATES_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <Textarea label="Default" placeholder="Click to focus" fullWidth />
          <div>
            <Textarea label="Focus (2px brand ring)" placeholder="Tell us what happened…" fullWidth />
          </div>
          <div>
            <Textarea label="Focus + invalid (2px error ring)" invalid defaultValue="short" fullWidth />
          </div>
          <div>
            <Textarea label="Disabled" defaultValue="This control is locked and faded — the grip fades with it." disabled fullWidth />
          </div>
          <div>
            <Textarea label="Read-only" defaultValue="You can select and copy this text, but not edit it." readOnly fullWidth />
          </div>
          <div>
            <Textarea label="Invalid (no message)" defaultValue="short" invalid fullWidth />
          </div>
          <div>
            <Textarea label="Error (with message)" error={ERROR_MESSAGE} hint="This hint is hidden while the error shows." defaultValue="short" fullWidth />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Resize"
        description="vertical (default) shows a custom drag grip in the bottom-right corner — an SVG glyph drawn into the ::-webkit-resizer that replaces the native OS handle (webkit browsers); none locks the height; autoResize grows to fit content and removes the grip. rows pairs with none for a box locked at a custom height — the third field is a fixed eight rows whose overflowing value scrolls inside instead of growing. The empty auto-resize field starts one row tall and grows from scratch as you type."
        code={REF_RESIZE_CODE}
      >
        <div className="grid w-full gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-fg-muted">resize=&quot;vertical&quot;</span>
            <Textarea
              aria-label="Vertical resize"
              resize="vertical"
              defaultValue="Drag the handle in the bottom-right corner to grow or shrink me."
              fullWidth
            />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-fg-muted">resize=&quot;none&quot;</span>
            <Textarea aria-label="No resize" resize="none" defaultValue="My height is locked — no drag handle is shown." fullWidth />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-fg-muted">{'resize="none" + rows={8}'}</span>
            <Textarea aria-label="Locked at eight rows" resize="none" rows={8} defaultValue={LONG_TEXT} fullWidth />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-fg-muted">autoResize (seeded)</span>
            <Textarea aria-label="Auto resize" autoResize defaultValue={MULTILINE} fullWidth />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-fg-muted">autoResize (empty)</span>
            <Textarea aria-label="Auto resize from empty" autoResize placeholder="Starts one row tall — type to grow" fullWidth />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Scroll fade & overflow"
        description="A value longer than the fixed row count overflows into a vertical scroll (the box never grows without autoResize) — left is the default hard clip. scrollFade fades the top/bottom edge of overflowing text as a scroll hint (the border moves to a wrapper so it stays crisp); scroll it and the fade follows the position — bottom-only at the top, both edges in the middle, top-only at the end."
        code={REF_SCROLL_CODE}
      >
        <div className="grid w-full gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-fg-muted">default (hard clip)</span>
            <Textarea aria-label="Without scroll fade" defaultValue={LONG_TEXT} fullWidth />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-fg-muted">scrollFade</span>
            <Textarea aria-label="With scroll fade" defaultValue={LONG_TEXT} scrollFade fullWidth />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Width"
        description="By default the textarea hugs its container; fullWidth stretches it to fill the available width (here a constrained card)."
        code={REF_WIDTH_CODE}
      >
        <div className="flex w-full max-w-xl flex-col gap-4 rounded-lg border border-border bg-bg-subtle p-4">
          <Textarea label="Default width (hugs content)" placeholder="Native textarea sizing" />
          <Textarea label="fullWidth (fills the container)" placeholder="Stretches edge to edge" fullWidth />
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Edge cases"
        description="An empty placeholder and a single unbroken word that wraps inside the box instead of overflowing horizontally. (Overflowing long values live in the Scroll fade & overflow block above.)"
        code={REF_EDGE_CODE}
      >
        <div className="flex w-full max-w-md flex-col gap-4">
          <Textarea label="Empty with placeholder" placeholder="Start typing…" fullWidth />
          <Textarea label="Long single word (wraps)" defaultValue={LONG_WORD} fullWidth />
        </div>
      </ExampleBlock>
    </div>
  );
}
