# Third-party notices

`jenosize-ui` is MIT-licensed (see `LICENSE`). It **redistributes** third-party artwork inside its
published `dist/` bundles under the permissive licences reproduced below. Each licence requires its
copyright notice to travel with every copy of the work — this file is that notice, and it ships
inside the npm package.

Provenance was established by measurement, not by memory: every `d` attribute in `src/` was scored
by character-trigram similarity against each upstream corpus. The audit method and per-glyph result
are recorded in `docs/icon-policy.md` § Tier-1 provenance.

| Upstream                                                   | Licence | What this package redistributes                                                                                                                                |
| ---------------------------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [flag-icons](https://github.com/lipis/flag-icons)          | MIT     | 271 national flags — `src/components/icons/flag/`, shipped as `dist/icons/flag.js`                                                                             |
| [Untitled UI React](https://github.com/untitleduico/react) | MIT     | 94 brand marks (`icons/payment`, `icons/app`, `icons/integration`), the `PaymentInput` card marks, four illustrations, and a handful of chrome shapes — see §2 |
| [Lucide](https://github.com/lucide-icons/lucide)           | ISC     | ~15 stroke glyphs in the internal Tier-1 set `src/components/icons/house.tsx`                                                                                  |
| [Feather](https://github.com/feathericons/feather)         | MIT     | the subset of the Lucide glyphs above that Lucide itself derives from Feather                                                                                  |

**Not redistributed.** `@untitledui/icons` and `@untitledui/file-icons` are **optional peer
dependencies**, re-exported by name only — `jenosize-ui/icons` contains no glyph geometry, and
nothing from those packages is present in `dist`. A consumer who installs them is bound by Untitled
UI's own licence terms (<https://www.untitledui.com/license>), which are **not** MIT despite that
package's npm metadata. See `docs/icon-policy.md` § Licensing.

**Engines are not redistributed either, and that is measured rather than assumed.** Every engine this
library sits on — `@tiptap/*` ＋ ProseMirror (RichTextEditor), `lowlight` (MIT) ＋ `highlight.js`
(BSD-3-Clause), which paint that editor's code blocks, recharts, `@tanstack/react-table`,
react-day-picker, date-fns, react-hook-form — is **externalised** by `tsup.config.ts`, so `dist/`
imports it and contains none of it. No entry is owed here for any of them. The highlighter is the one
where the distinction has teeth rather than being merely tidy: BSD-3-Clause §2 requires the copyright
notice and disclaimer be reproduced **in a redistribution**, so inlining those nine grammar tables
(76 kB minified, 25 kB gzip — measured) into `dist/rich-text-editor.js` is precisely what would oblige us to carry them here. `pnpm treeshake:check`
is what keeps that true for the largest of them: it bundles `dist/rich-text-editor.js` and asserts a
`node_modules/@tiptap/…` edge is still there to follow (an inlined engine would leave nothing to
follow, which would make the check pass for the wrong reason **and** silently reverse this
paragraph), and bundles `dist/button.js` to assert no other subpath reaches it. Its probe covers
`lowlight/` and `highlight.js/` too, which is what keeps the sentence above true rather than
aspirational.

**The DEMO site redistributes two more things, and the package does not.** `playground/public/`
ships to GitHub Pages, which is redistribution even though `pnpm pack` never sees it — so both are
recorded here rather than nowhere:

- **Natural Earth** (<https://www.naturalearthdata.com>) — the showcase's basemap geometry
  (`playground/public/ground/`), cut by `pnpm gen:map-ground`. **Public domain**, in its own words:
  _"All versions of Natural Earth raster ＋ vector map data found on this website are in the public
  domain… No permission is needed to use Natural Earth. Crediting the authors is unnecessary."_ It is
  credited anyway, which is the honest thing rather than the required one.
- **Noto Sans** SDF glyph atlases (`playground/public/fonts/`), fetched from OpenFreeMap by
  `pnpm gen:map-fonts` and vendored so the demo draws map labels with no third-party request.
  **SIL Open Font License 1.1** — see §5.

**Trademarks.** The payment, app and integration marks (Visa, Mastercard, American Express, JCB,
UnionPay, Figma, GitHub, Claude, ChatGPT, and others) and the national flags are trademarks or
state emblems of their respective owners. The MIT and ISC licences below grant **copyright**
permission only; they grant no trademark rights. Their inclusion here implies no affiliation with,
sponsorship by, or endorsement from any of those owners. Anyone redistributing or displaying these
marks is responsible for complying with the owner's own brand-usage terms.

---

## 1. flag-icons

Redistributed: the 271 country flags in `src/components/icons/flag/` (4x3 and 1x1), generated by
`scripts/gen-icons.mjs` from `flag-icons@7.5.0` and inlined into `dist/icons/flag.js`.

```
The MIT License (MIT)

Copyright (c) 2013 Panayiotis Lipiridis

Permission is hereby granted, free of charge, to any person obtaining a copy of
this software and associated documentation files (the "Software"), to deal in
the Software without restriction, including without limitation the rights to
use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies
of the Software, and to permit persons to whom the Software is furnished to do
so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## 2. Untitled UI React (`untitleduico/react`)

This is the **open-source MIT repository**, which is a different work from the `@untitledui/icons`
npm package (see "Not redistributed" above). Geometry re-expressed from it, verified at 1.00
similarity against the named upstream file:

- `src/components/icons/{payment,app,integration}/` — 94 brand marks, from
  `components/foundations/{payment,social,integration}-icons/` → `dist/icons/{payment,app,integration}.js`
- `src/components/payment-input/card-icons.tsx` — the card brand marks, from
  `components/foundations/payment-icons/`
- `src/components/illustration/art/{box,cloud,credit-card,documents}.tsx` — from
  `components/shared-assets/illustrations/`
- `src/components/indicator/Indicator.tsx` — the presence-dot gloss, from
  `components/base/avatar/base-components/avatar-online-indicator.tsx`
- `src/components/tooltip/Tooltip.tsx` — the arrow wedge, from `components/base/tooltip/tooltip.tsx`
- `src/components/icons/house.tsx` — `SpinnerIcon` (from `components/base/buttons/button.tsx`),
  `DashSmIcon` and `CheckSmIcon` (from the checkbox)

Colour role names, ramp values and the type scale in `src/styles/theme.css` are also held to this
repository's token set. Every value was read from this MIT checkout; none was taken from Untitled
UI PRO or from their Figma UI kit, which are separately licensed and were never used here.

```
MIT License

Copyright (c) 2025 Untitled UI

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## 3. Lucide

`lucide-react` is the source of every icon this library draws — the 2,007-icon public catalogue
(`src/components/icons/core/`) and the chrome set (`src/components/icons/house.tsx`) are both typed
re-exports of it. It is declared as a `dependency`, so the geometry is installed alongside rather
than copied into `dist`.

```
ISC License

Copyright (c) 2026 Lucide Icons and Contributors

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
```

## 4. Feather

Lucide's own licence records that a number of its icons derive from the Feather project, and
several of the glyphs listed in §3 are in that set — `arrow-right`, `alert-triangle`, `check`,
`chevron-down`, `chevron-left`, `chevron-right`, `chevron-up`, `help-circle`, `info`, `minus`,
`sidebar`, `x-circle`. Feather's notice therefore travels too.

```
The MIT License (MIT)

Copyright (c) 2013-present Cole Bemis

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

## 5. Noto Sans (SDF glyph atlases, demo site only)

Vendored under `playground/public/fonts/` so the showcase's map labels render with no third-party
request — which is what makes the pixel gate offline and deterministic. **Not present in `dist/`**:
the published package contains no font data at all, and a consumer's map draws from whatever `glyphs`
URL they configure.

Copyright 2012 Google Inc. All Rights Reserved. Licensed under the SIL Open Font License, Version
1.1 (<https://openfontlicense.org>).

```
PREAMBLE

The goals of the Open Font License (OFL) are to stimulate worldwide development of collaborative font
projects, to support the font creation efforts of academic and linguistic communities, and to provide
a free and open framework in which fonts may be shared and improved in partnership with others.

The OFL allows the licensed fonts to be used, studied, modified and redistributed freely as long as
they are not sold by themselves. The fonts, including any derivative works, can be bundled, embedded,
redistributed and/or sold with any software provided that any reserved names are not used by
derivative works. The fonts and derivatives, however, cannot be released under any other type of
license. The requirement for fonts to remain under this license does not apply to any document
created using the fonts or their derivatives.

PERMISSION & CONDITIONS

Permission is hereby granted, free of charge, to any person obtaining a copy of the Font Software, to
use, study, copy, merge, embed, modify, redistribute, and sell modified and unmodified copies of the
Font Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components, in Original or Modified Versions,
may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled, redistributed and/or sold with
any software, provided that each copy contains the above copyright notice and this license. These can
be included either as stand-alone text files, human-readable headers or in the appropriate
machine-readable metadata fields within text or binary files as long as those fields can be easily
viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font Name(s) unless explicit written
permission is granted by the corresponding Copyright Holder. This restriction only applies to the
primary font name as presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font Software shall not be used to
promote, endorse or advertise any Modified Version, except to acknowledge the contribution(s) of the
Copyright Holder(s) and the Author(s) or with their explicit written permission.

5) The Font Software, modified or unmodified, in part or in whole, must be distributed entirely under
this license, and must not be distributed under any other license. The requirement for fonts to remain
under this license does not apply to any document created using the Font Software.

TERMINATION

This license becomes null and void if any of the above conditions are not met.

DISCLAIMER

THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT
NOT LIMITED TO ANY WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE COPYRIGHT HOLDER BE LIABLE FOR
ANY CLAIM, DAMAGES OR OTHER LIABILITY, INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR
CONSEQUENTIAL DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF THE
USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM OTHER DEALINGS IN THE FONT SOFTWARE.
```
