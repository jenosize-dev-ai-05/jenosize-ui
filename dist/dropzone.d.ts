import { c as FileExtension } from './use-uploads-cHo2p7Gn.js';
export { B as BucketResult, D as Dropzone, a as DropzoneProps, F as FILE_TONE, b as FILE_TONE_BUCKETS, d as FileList, e as FileListProps, f as FileListTreatment, g as FileRejectReason, h as FileRejection, i as FileRules, G as GLYPH_BOX, K as KnownFileExtension, U as UploadContext, j as UploadEvent, k as UploadFile, l as UploadStatus, m as UploadTransport, n as UseUploadsOptions, o as UseUploadsResult, p as bucketFiles, q as extensionTone, r as fileExtension, s as fileGlyphSource, t as fileTone, u as formatFileSize, v as invalidAcceptEntries, w as isFileTypeAccepted, x as reduceUpload, y as splitBatchProgress, z as toUploadFile, A as useUploads } from './use-uploads-cHo2p7Gn.js';
import * as React from 'react';
import '@base-ui/react/use-render';
import './labels-CuSlirP_.js';
import './color-CtSxc1Rh.js';

interface FileTypeGlyphProps {
    /**
     * The file TYPE, and the only input — required, because it is the whole subject of the component:
     * a glyph with no type to name is not a file glyph, it is a rectangle.
     *
     * A bare extension, no dot (`"xlsx"`, `"pdf"`). NOT a file name and NOT a MIME string: parsing one
     * of those is the caller's step, and `fileExtension` / `fileGlyphSource` are exported for exactly
     * that. Taking a name here meant sniffing a vocabulary we own out of caller data, which is the
     * looseness AGENTS §4 warns about — the prop described a filename while the component only ever
     * used four characters of it.
     *
     * {@link FileExtension} is the 27 members of {@link FILE_TONE} plus any other string: the known
     * set autocompletes and a typo is visible beside it, while a real `.parquet` still renders. The
     * tone follows from this value and nothing else — see {@link extensionTone}.
     *
     * `""` is legal and draws the bare page, which is what an extensionless file (`Makefile`,
     * `.env`, a name ending in a dot) resolves to.
     */
    extension: FileExtension;
    /** Layout/spacing only, merged via `cn()`. */
    className?: string;
}
/** Our own fixed chrome, so the whole tile is `aria-hidden`: the row's `<p>` already announces the
 *  file name, and a duplicated "PDF" is noise. This is NOT the slot-policy violation §4 warns about
 *  — that rule is about a CALLER's node, and `fileIcon` (the caller's seam) is never wrapped. */
declare function FileTypeGlyph({ extension, className }: FileTypeGlyphProps): React.JSX.Element;

export { FileExtension, FileTypeGlyph, type FileTypeGlyphProps };
