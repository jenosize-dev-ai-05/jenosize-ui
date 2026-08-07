# GLOSSARY — jenosize-ui doc lingo

ศัพท์เฉพาะที่ใช้ทั่ว repo นี้ (AGENTS.md, docs/, harness scripts, memory). แต่ละคำมี
**นิยามสั้น** + **ประโยคตัวอย่างการใช้** แบบที่พูดจริงเวลารีวิว/สั่ง agent/เขียน commit.

> ถ้าคำไหนขัดกับ human docs (`docs/README.md`, `IMPLEMENTATION-PLAN.md`, `theme.md`) — human docs ชนะ แก้ไฟล์นี้.

---

## 1) แกนสถาปัตยกรรม (core architecture)

**primitive** — ตัว headless component ที่ให้พฤติกรรม + a11y (เกือบทั้งหมดคือ Base UI) ไม่มีหน้าตา

> "Select ยืมพฤติกรรมจาก Base UI **primitive** แล้วเราวาด visual เองทับ"

**headless** — component ที่มี logic/a11y แต่ไม่มี style

> "เราไม่ style ใน Base UI — มันเป็น **headless** เราคุม visual 100% ฝั่งเรา"

**styled-on-headless** — golden rule ของ repo: เอา headless มาแล้วแปะ Tailwind visual ของเราทับ

> "ทุกคอมโพเนนต์ต้องเป็น **styled-on-headless** — ห้าม copy โค้ด React Aria ของ Untitled UI มา"

**opinionated** — ยึดมั่นดีฟอลต์ มี variant น้อย ไม่ยืดหยุ่นให้ปรับสีดิบ

> "อย่าเพิ่ง prop สีมาให้ปรับเอง — ไลบรารีนี้ **opinionated**, few fixed variants"

**1:1 / fidelity / visual contract** — _(ยกเลิกแล้ว)_ กติกาเดิม: clone หน้าตา Untitled UI เป๊ะทุก state
ทั้ง light+dark. ตอนนี้ baseline คือ **ไลบรารีของเราเอง** — อ้างอิงข้างนอกเมื่อสั่งเป็นครั้งๆ ไปเท่านั้น (AGENTS §8)

> "อย่าไปแก้ Select ให้ตรง UUI เอง — **visual contract** ตอนนี้คือให้ match sibling ที่ ship อยู่"

**cva** — map เล็กๆ key ด้วย union ของ variant → string ของ class (BASE/VARIANT/SIZE)

> "เพิ่ม size `xl` ก็แค่เติม key ใน **cva** map ของ SIZE"

**cn()** — `clsx` + `tailwind-merge`; รวม class + resolve ตัวชนกัน

> "อย่า string-concat class เอง ใช้ **cn()** เดี๋ยว tailwind-merge จัดตัวชนให้"

**polymorphism / `useRender` / render prop** — เปลี่ยน element ที่ render โดยไม่ใช้ `as` string (ต้องห้าม)

> "อยากให้ Button เป็น `<a>` ก็ใช้ **render prop** ผ่าน **useRender** — เราแบน `as=` prop"

## 2) Token system

**token / semantic role** — token ที่สื่อความหมาย (`bg-brand-solid`, `text-primary`, `ring-focus-ring`); components ใช้ได้แต่พวกนี้

> "อย่า hardcode สี — map ไป **semantic role token** ที่ theme.css ประกาศไว้"

**ramp** — สีดิบไล่เฉด `25`–`950` (`gray-600`, `brand-500`); **ห้ามใช้ตรงๆ ใน components**

> "guard เตือนว่า `text-brand-500` เป็น raw **ramp** — เปลี่ยนเป็น `text-brand-secondary`"

**theme.css** — source of truth ของ ramp + role (`src/styles/theme.css`)

> "สีที่ต้องใช้ยังไม่มี role — ไปเพิ่ม role ที่ **theme.css** พร้อม `.dark` pairing ก่อน"

## 3) Field / validity

**Field / validity contract** — control ที่รับ input wire validity ผ่าน Base UI `Field`: `invalid?`, `error?`

> "Combobox ต้องตาม **validity contract** — error ที่ไม่ว่าง implies invalid, ห้าม copy JSX ของ Input"

**FieldFrame** — scaffold ภายในที่ครอบ `Field.Root` + label + hint + error ให้

> "control แค่ส่ง control tree เป็น children เข้า **FieldFrame** — มันคุม label/error เอง"

**useFieldValidity()** — hook รวม `invalid`/`error` เป็น state เดียว

> "อย่าเช็ก invalid เอง เรียก **useFieldValidity(invalid, error)**"

## 3.5) Slots (content slots)

**slot** — จุดที่ caller ยัด node เข้าไปได้ (leading/trailing content); component แค่ "วาง" ให้

> "อยากได้ไอคอนหน้า label ก็ส่งเข้า **slot** `leading` — component จัด `aria-hidden`/`shrink-0` ให้เอง"

**leading / trailing** — ชื่อ slot มาตรฐานทั้งไลบรารี (ห้าม `leadingIcon`/`startIcon`/`endIcon`); node-typed

> "อย่าตั้งชื่อ prop `startIcon` — ทั้ง repo ใช้ **leading / trailing** ชื่อเดียว code-gen จะได้ไม่เดา"

**slots:check** — gate บังคับ naming ของ slot (`leading`/`trailing`, ห้าม `*Icon`)

> "prop ชื่อ `iconTrailing` — **slots:check** fail, rename เป็น `trailing`"

**text affix** — ข้อความประกอบ (`https://`, `THB`) ไม่ใช่ slot คนละตัว: ส่งเป็น **string** เข้า `leading`/`trailing` ตัวเดิม
(ไม่มี prop ชื่อ `prefix`/`suffix` — **slots:check** ban ไว้)

> "อันนี้เป็น text affix — ส่ง string เข้า **leading** ได้เลย ไม่ต้องมี prop ใหม่"

**icon / addon** — สองชื่อที่อยู่นอกกฎ slot จริงๆ: `icon` ของ single-icon control (`ButtonUtility`) กับ
`leadingAddon`/`trailingAddon` ที่เป็น addon แบบมีกรอบและกดได้ — เก็บชื่อเดิม

> "อันนี้เป็น interactive addon ไม่ใช่ slot — ใช้ **trailingAddon** ตามเดิม"

## 4) List API policy

**data-first / flat-only** — API สาธารณะคือ prop `options` + bounded props ล้วน ไม่มี compound parts export

> "Select เป็น Tier A — **flat-only**, `<Select options=…/>` render ทั้งตัวจาก data"

**compound / compound-first / parts-namespace** — รูป `X.Root`/`X.Trigger`/`X.Content`; ใช้ได้เมื่อ compound ปลดล็อก
ความสามารถที่ flat call ทำไม่ได้จริงๆ (= Tier B ซึ่ง**ตอนนี้ว่างเปล่า** — Dialog/AlertDialog/DropdownMenu/Tabs เป็น flat หมดแล้ว)

> "จะ expose `X.Root` ได้ต้องพิสูจน์ก่อนว่า flat ทำไม่ได้ — ไม่งั้น **compound:check** fail"

**options** — canonical prop ของ Tier-A list controls ที่เลือก "ค่า" (ยกเว้น DropdownMenu กับ Tabs ที่ข้อมูลเป็น
_action_ / _panel_ จึงใช้ `items`)

> "playground ต้อง lead ด้วย **options** — ไม่มี compound example ให้ demo แล้ว"

**Tier A / B / C** — A = data-first flat (Select/Combobox/RadioGroup/CheckboxGroup/TagGroup + DropdownMenu/Tabs ผ่าน
`items`), B = compound — **ไม่มีตัวไหนเหลือแล้ว**, C = single control (Checkbox/Switch)

> "อยากได้ compound เหรอ — ต้องขึ้น **Tier B** ก่อน ซึ่งวันนี้ยังว่างอยู่"

## 5) Playground / docs

**story-first** — โครงหน้า playground: kitchen-sink → stories → the family → reference matrix

> "หน้า RadioPage ยังไม่ **story-first** — มันเปิดด้วย variant grid แทนที่จะ sell ด้วย real-context story"

**kitchen-sink** — playground all-in-one มี control ครบทุก prop + code-gen

> "ใส่ prop ใหม่ใน **kitchen-sink** playground ให้ครบก่อน แล้วค่อยทำ story"

**registry** — `playground/components-registry.ts` ขับ sidebar/หน้า มี `status: ready|todo`

> "ทำหน้าเสร็จแล้วค่อยพลิก **registry** entry จาก `todo` → `ready`"

**always show the code / code-gen** — ทุก interactive playground ต้อง render source ที่ reproduce preview ได้

> "preview มี control แต่ไม่มีโค้ด — **play:check** fail เพราะละเมิด **always show the code**"

**the family** — playground ย่อยของ sibling components ในหน้าเดียวกัน

> "TagPage มี **the family** section รวม TagGroup กับ TagInput ไว้ด้วยกัน"

**reference (matrix)** — appendix ที่แจกแจงทุก variant·size·state·slot·prop ทั้ง light+dark

> "story ให้ focus ไว้ — เอา coverage ครบๆ ไปไว้ท้ายหน้าใน **reference** matrix"

## 6) Guards & gates (deterministic harness)

**harness** — คำร่มของระบบเครื่องมือตรวจ/ทดสอบทั้งชุด (script + gate + hook)

> "commit ใหม่ต้องผ่าน deterministic **harness** ก่อน — pre-commit เรียก run-gates.mjs `fast`"

**guard / guardrail** — กลไกกันเขียนผิดกติกา 3 ชั้น (edit-time hook / eslint / scaffold gate)

> "**guard** บล็อกไม่ให้ใส่ `as=` prop ใน src/components เลยตั้งแต่ตอนแก้ไฟล์"

**gate** — ด่านตรวจ deterministic ที่ต้องผ่าน (exit ≠ 0 = fail)

> "docs กับ source ไม่ตรงกัน — **docs:check gate** ตีตกเลย"

**run-gates.mjs** — single source of truth ว่า gate ชุดไหนต้องรัน (`fast` = pre-commit, `full` = pre-push/release)

> "อย่าเพิ่ม gate กระจาย — ลงทะเบียนใน **run-gates.mjs** ที่เดียว pre-commit/pre-push จะได้ไม่ drift"

**hook** — (1) git hook (`.githooks/` pre-commit/pre-push) (2) Claude Code hook (guard edit-time)

> "git **hook** ตอน pre-push จะรัน full suite รวม tests + build"

**artifact** — ไฟล์ generated ที่ commit ไว้เทียบ drift (`api-snapshot.md`, `catalog.json`, `graph.json`)

> "แก้ props แล้วลืม regen — **artifact** `catalog.json` เลย stale, gate fail"

**drift** — ความไม่ตรงกันระหว่าง 2 แหล่ง (docs↔source, artifact↔ที่ commit)

> "prop table ใน docs **drift** จาก `SelectProps` จริง — `docs:check` จับได้"

**snapshot (API snapshot)** — ภาพนิ่งของ public API ที่ commit ไว้ (`api-snapshot.md`)

> "เพิ่ม export ใหม่ต้อง `pnpm api` regen **snapshot** ไม่งั้น `api:check` fail"

**scaffold** — โครงสำเร็จรูปที่ generate ให้ (`gen:component`) หรือ FieldFrame ที่ครอบให้

> "เริ่มคอมโพเนนต์ใหม่ด้วย `pnpm gen:component` ให้มัน **scaffold** โครงมาก่อน"

## 7) Compound API gate

**compound:check** — gate บังคับให้ expose รูปที่ง่ายสุดที่ยัง expressive; parts ต้องตั้ง displayName

> "Tooltip ship compound ซ้ำซ้อน — **compound:check** fail, ต้องเหลือ flat อย่างเดียว"

**displayName (dotted)** — part ต้องตั้งชื่อ dotted สาธารณะ กันชื่อภายในหลุดใน devtools/gen code

> "`TooltipTrigger2` โผล่ใน generated code — ลืมตั้ง **displayName** เป็น `Tooltip.Trigger`"

## 8) Visual verification

_(`eval:visual` / `visual-judge` / `capture-candidates` — LM-judge pipeline ที่เทียบกับ reference crop
ของ Untitled UI — **ถูกลบทิ้งแล้ว** พร้อมกับกติกา 1:1)_

**rubric / 6-axis** — เกณฑ์ให้คะแนน 6 แกน (eval-rubric.md) ใช้ตอน audit — baseline คือ sibling ที่ ship อยู่

> "audit agent ให้คะแนนตาม **6-axis rubric** เทียบกับ control ตัวอื่นในไลบรารี"

**gallery** — 1 ภาพต่อ (component × theme) ของงานเรา เสิร์ฟให้ agent ผ่าน MCP (`gallery/<slug>.<theme>.png`)

> "`pnpm gallery button` capture **gallery** shot ทั้ง light+dark ให้ agent ดู"

**test:visual / screenshot regression** — snapshot test ของ screenshot (`tests/visual/__screenshots__/`)

> "แก้ padding ของ Dialog แล้ว **test:visual** แดง — update baseline ด้วย `test:visual:update`"

**baseline** — ภาพอ้างอิงที่ commit ไว้ให้ regression test เทียบ

> "จงใจเปลี่ยน visual — commit **baseline** ใหม่มาด้วย ไม่งั้นรีวิวไม่รู้ว่า intended"

## 9) Contrast & graph gates

**contrast (WCAG AA)** — gate เช็ก contrast ของ role pairs ทั้ง 2 theme (คำนวณได้เพราะ token-driven)

> "ใครทำ `fg-muted` สว่างไป — **contrast** gate จับ เพราะมันคำนวณ ratio ตรงๆ"

**parity (theme-parity)** — light กับ dark ต้องสมมาตร (role เดียวกันครบทั้งสอง theme)

> "เพิ่ม role ใหม่แต่ลืม `.dark` pairing — **parity** check fail"

**graph** — internal dependency DAG ของคอมโพเนนต์ (`graph.json` + mermaid)

> "select→avatar+tag เป็น edge ใน **graph** — regen ด้วย `pnpm graph` ถ้าเพิ่ม import"

**boundary (violation)** — foundation component ห้ามเอื้อมขึ้นไป import control ที่สูงกว่า

> "Badge ไป import Select — **boundary violation**, `graph:check` ตีตก"

**cycle** — วงจร import วนกลับ; gate fail ถ้ามี

> "เพิ่ม import แล้วเกิด **cycle** A→B→A — graph gate แดงทันที"

## 10) Structure & distribution

**barrel** — ไฟล์ที่ re-export รวม (`src/index.ts` = barrel หลัก)

> "export คอมโพเนนต์ใหม่จาก **barrel** `src/index.ts` ด้วย ไม่งั้น import ไม่เจอ"

**subpath entry** — barrel ต่อคอมโพเนนต์ (`src/entries/<name>.ts`) → `import { X } from "jenosize-ui/<name>"`

> "ทำ **subpath entry** ให้ tag ด้วย เพื่อ import แบบ `jenosize-ui/tag` ได้"

**MCP server** — `scripts/mcp-server.mjs` เสิร์ฟ props/usage/screenshot ให้ agent ผ่าน `mcp__jenosize-ui__*`

> "agent ดึงรูปคอมโพเนนต์จาก gallery ผ่าน **MCP server** ได้เลย ไม่ต้องเปิด browser"

**ref / `.refs` checkout** — checkout read-only ของ Untitled UI (`pnpm ref:uui`) — เปิดอ่าน **เฉพาะตอนที่สั่งให้ ref** เท่านั้น

> "งานนี้ให้ match tabs ของ UUI — อ่านค่า radius/shadow จริงจาก **`.refs`** checkout ดีกว่า WebFetch"

**cheat-sheet** — ตาราง raw-class → semantic-token ใน `new-component` skill

> "แปลง `gray-600` เป็น role ไหน ดู **cheat-sheet** ใน skill ก่อน"

**git dependency (pinned by tag)** — distribute แบบ git dep ผูก tag; ยังใช้ได้ แต่ไม่ใช่ทางหลักแล้ว

> "ทาง default คือ `pnpm add jenosize-ui` จาก npm — **git dep ผูก tag** เก็บไว้ให้ของที่ pin tag อยู่แล้ว"

**publish (npm)** — `pnpm release <bump> --push --npm` เท่านั้น; ไม่มี CI, publisher คือเครื่อง maintainer

> "อย่า `npm publish` มือเปล่า — ต้องผ่าน `pnpm release … --npm` เพราะมันรัน FULL gates + tag ให้ตรงกับ tarball"

**dist-tag (`--npm-tag`)** — ชื่อที่ consumer resolve ถึง; `latest` คือตัวที่ `pnpm add` เปล่าๆ ได้ไป

> "`--npm-tag next` = publish แล้วยังไม่ขยับ `latest` — ลง `@next` ไปเทสต์ tarball จริงก่อน แล้วค่อย `npm dist-tag add …@<ver> latest`. เลข version ถูกใช้ไปแล้วทั้งสองทาง dist-tag คุมแค่ว่าใคร resolve ถึง"

**skill (dynamic context)** — procedure หนักๆ ที่โหลดตอนต้องใช้ (`.claude/skills/new-component/`)

> "จะ port คอมโพเนนต์ใหม่ ให้โหลด **new-component skill** ก่อน — workflow + cheat-sheet อยู่ในนั้น"
