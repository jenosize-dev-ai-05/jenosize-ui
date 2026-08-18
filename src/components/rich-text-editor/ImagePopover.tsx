/**
 * The image tool's surface — URL + alt text.
 *
 * **No upload path this phase, deliberately.** The library already owns an upload layer
 * (`useUploads` / `<Dropzone>`) and two facts learned there make it a phase of its own rather than a
 * field in this popover: progress is CLIENT-side, so 100% is not acceptance, and a progress listener
 * forces a CORS preflight. A URL field is the honest half that can ship without pretending to the
 * other. When the upload path lands it becomes a second way INTO the same `setImage` call below.
 *
 * The focus choreography is `LinkPopover`'s, for the same three reasons written out there — the range
 * is saved on open, the blurred selection stays painted by the `Selection` extension, and focus is
 * claimed back in an effect after the surface has actually closed.
 *
 * Internal — `RichTextEditor` is Tier A and ships no public parts.
 */
import * as React from "react";

import { Button } from "../button/Button";
import { Input } from "../input/Input";
import { Popover } from "../popover/Popover";

import { IMAGE_NODE, selectedImage } from "./image";
import { restoreRange, saveRange, type SavedRange } from "./range";
import { safeHref } from "./url";

import type { Editor } from "./engine";
import type { RICH_TEXT_EDITOR_LABELS } from "./labels";
import type { LabelReader } from "../../lib/labels";
import type { PopoverAnchor } from "../popover/Popover";

type Labels = LabelReader<typeof RICH_TEXT_EDITOR_LABELS>;

export interface ImagePopoverProps {
  editor: Editor;
  labels: Labels;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The toolbar's image button. It cannot be a `<Popover trigger>` — the button lives inside the
   *  memoised strip while the state lives here — and a surface with neither trigger nor anchor paints
   *  at `opacity: 0`. */
  anchor: PopoverAnchor | undefined;
}

/** The attributes of the image under the selection, or `undefined` when there is none. `getAttributes`
 *  returns `{}` for an absent node, which is why this checks the property rather than the object. */
function currentImage(editor: Editor): { src: string; alt: string; href: string } | undefined {
  const attrs = editor.getAttributes("image");
  const src = attrs.src as unknown;
  if (typeof src !== "string" || src.length === 0) return undefined;
  const alt = attrs.alt as unknown;
  const href = attrs.href as unknown;
  return { src, alt: typeof alt === "string" ? alt : "", href: typeof href === "string" ? href : "" };
}

export function ImagePopover({ editor, labels, open, onOpenChange, anchor }: ImagePopoverProps) {
  const [src, setSrc] = React.useState("");
  const [alt, setAlt] = React.useState("");
  /** Where the picture goes when clicked, or "" for none. A picture cannot carry the link MARK — a
   *  block node has no inline content for one to live on — so this is an ATTRIBUTE on the node and the
   *  anchor is rendered by the schema. See `extensions.ts`. */
  const [href, setHref] = React.useState("");
  const range = React.useRef<SavedRange | null>(null);
  const existing = open ? currentImage(editor) : undefined;

  /**
   * The position of the picture being EDITED, or `null` when this is an insert.
   *
   * Held separately from `range` because the two answer different questions and only this one can
   * distinguish "update the node that is selected" from "put a new node here" — which is the whole of
   * the bug below. It is `saveRange`'s `from` by construction (a `NodeSelection`'s `from` IS the
   * node's position), but reading it through `selectedImage` states the condition instead of relying
   * on that coincidence.
   */
  const editedPos = React.useRef<number | null>(null);

  // Snapshot the range as the surface opens and prefill from the node already selected. Keyed on
  // `open` alone: re-reading while it is open would clobber what the user is typing.
  React.useEffect(() => {
    if (!open) return;
    range.current = saveRange(editor);
    editedPos.current = selectedImage(editor)?.pos ?? null;
    const image = currentImage(editor);
    setSrc(image?.src ?? "");
    setAlt(image?.alt ?? "");
    setHref(image?.href ?? "");
  }, [open, editor]);

  // See `LinkPopover.refocus` — the command chains run BEFORE the close, and closing moves focus, so
  // the caret has to be claimed back in a passive effect. A flag rather than "always on close",
  // because Esc and an outside press must not yank focus away from wherever the user put it.
  const refocus = React.useRef(false);

  React.useEffect(() => {
    if (open || !refocus.current) return;
    refocus.current = false;
    if (!editor.isDestroyed) editor.commands.focus();
  }, [open, editor]);

  const close = React.useCallback(() => {
    refocus.current = true;
    onOpenChange(false);
  }, [onOpenChange]);

  /**
   * Put the picture back to being a link to its own URL.
   *
   * **The discoverable half of a reversal that already exists.** Pasting an image URL undoes in two
   * stages — ⌘Z once gives the link back, ⌘Z twice removes it — but a shortcut is only an answer for
   * someone who knows it is there, and it stops being reachable at all once the user has typed
   * something else (the undo stack has moved on). This button is reachable for as long as the picture
   * is, which is what makes it the answer for the three cases a paste cannot get right on its own: a
   * link that was wanted as a link, a `.png` that was never an image, and a probe that guessed wrong.
   *
   * The URL comes from the FIELD rather than the node, so correcting it and converting in one go does
   * what it looks like it does.
   */
  const toLink = React.useCallback(() => {
    const url = src.trim();
    if (url.length === 0) return;
    const saved = range.current;
    if (saved) restoreRange(editor, saved);
    // The saved range IS the node selection, so inserting over it replaces the picture — the same
    // shape `LinkPopover` uses for an empty selection, and the same one `use-paste-image` inserts.
    editor
      .chain()
      .focus()
      .insertContent({ type: "text", text: url, marks: [{ type: "link", attrs: { href: url } }] })
      .run();
    close();
  }, [editor, src, close]);

  const apply = React.useCallback(() => {
    const url = src.trim();
    if (url.length === 0) return;
    const saved = range.current;
    // `alt` is passed even when empty, and that is the correct HTML: `alt=""` marks an image as
    // decorative, which is a claim, while a MISSING alt is an unanswered question that assistive tech
    // fills in by reading the file name out loud.
    //
    // `href` is the opposite: an empty field means "not a link", which is stored as ABSENCE — the same
    // resting-state rule the layout attributes follow. `safeHref` is what turns a typed `example.com`
    // into a URL and REFUSES a `javascript:` one; refusing resolves to `null`, i.e. the picture is
    // inserted without a link rather than the insert failing.
    const attrs = { src: url, alt, href: safeHref(href) };

    /**
     * **Editing UPDATES the node; only a new picture is inserted.**
     *
     * `setImage` is `insertContent` underneath, i.e. a whole new node — so running it over a selected
     * picture REPLACED it, and every attribute this popover does not carry went with it. Measured:
     * `data-width="50" data-align="center"` survived until the moment someone corrected the alt text,
     * then vanished. That is the likeliest path there is (resize the picture, then fix its
     * description), and nothing reported it.
     *
     * `setNodeSelection` first, rather than `restoreRange`: the saved range is restored as a TEXT
     * selection, and `updateAttributes` needs the node itself to be selected. The position is the
     * saved `from` — for a `NodeSelection` that IS the node's position.
     */
    if (editedPos.current !== null) {
      editor.chain().focus().setNodeSelection(editedPos.current).updateAttributes(IMAGE_NODE, attrs).run();
    } else {
      if (saved) restoreRange(editor, saved);
      editor
        .chain()
        .focus()
        .setImage(attrs as Parameters<typeof editor.commands.setImage>[0])
        .run();
    }
    close();
  }, [editor, src, alt, href, close]);

  const remove = React.useCallback(() => {
    const saved = range.current;
    if (saved) restoreRange(editor, saved);
    editor.chain().focus().deleteSelection().run();
    close();
  }, [editor, close]);

  return (
    <Popover
      open={open}
      onOpenChange={onOpenChange}
      anchor={anchor}
      title={existing ? labels.editImage : labels.image}
      side="bottom"
      align="start"
      size="sm"
      footer={
        // `flex-wrap` because this row carries three controls at the `sm` size once a picture is
        // selected, and a footer that overflows its panel is worse than one that takes two lines.
        <div className="flex flex-wrap items-center gap-2">
          {existing ? (
            <Button variant="tertiary" size="sm" onClick={remove}>
              {labels.imageRemove}
            </Button>
          ) : null}
          {/* Only for a picture that already exists: there is nothing to convert while the popover is
              being used to insert one, and the URL field is the link at that point anyway. */}
          {existing ? (
            <Button variant="tertiary" size="sm" onClick={toLink} disabled={src.trim().length === 0}>
              {labels.imageToLink}
            </Button>
          ) : null}
          {/* Pushed to the far end so the row reads as two groups rather than three peers: the two
              tertiary buttons ACT ON THE NODE (destroy it, convert it), while this one applies the
              fields above. `ml-auto` survives the wrap — on a second line it simply starts it. */}
          <Button className="ml-auto" size="sm" onClick={apply} disabled={src.trim().length === 0}>
            {labels.imageApply}
          </Button>
        </div>
      }
    >
      {/* No `autoFocus` — Base UI focuses the first tabbable element AFTER the anchor is measured,
          while React's `autoFocus` fires during the mount commit and scrolls the page to the popup's
          pre-measurement position. See the note in `LinkPopover`. */}
      <div className="flex flex-col gap-3">
        <Input
          label={labels.imageUrl}
          value={src}
          onChange={(event) => setSrc(event.target.value)}
          placeholder="https://example.com/photo.jpg"
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              refocus.current = true;
              return;
            }
            if (event.key !== "Enter") return;
            event.preventDefault();
            apply();
          }}
        />
        <Input
          label={labels.imageAlt}
          hint={labels.imageAltHint}
          value={alt}
          onChange={(event) => setAlt(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              refocus.current = true;
              return;
            }
            if (event.key !== "Enter") return;
            event.preventDefault();
            apply();
          }}
        />
        {/* Last, because it is the optional one — and a field rather than a second surface: "where
            does this picture go" is a property of the image, not a separate object to manage. */}
        <Input
          label={labels.imageHref}
          hint={labels.imageHrefHint}
          value={href}
          onChange={(event) => setHref(event.target.value)}
          placeholder="https://example.com"
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              refocus.current = true;
              return;
            }
            if (event.key !== "Enter") return;
            event.preventDefault();
            apply();
          }}
        />
      </div>
    </Popover>
  );
}
