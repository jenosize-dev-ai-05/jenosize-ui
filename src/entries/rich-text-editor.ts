export * from "../components/rich-text-editor/RichTextEditor";
/* The renderer. Same entry, same slug — the Dropzone/Avatar precedent: one folder, one spec, several
 * public components. The CSS class it wraps (`jz-prose`) is public too and lives in `theme.css`. */
export * from "../components/rich-text-editor/RichTextContent";
export type { RichTextTool, RichTextToolbar, RichTextBlockType } from "../components/rich-text-editor/tools";
export type { RichTextEditorLabels } from "../components/rich-text-editor/labels";
