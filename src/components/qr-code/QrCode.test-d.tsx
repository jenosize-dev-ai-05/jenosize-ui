/**
 * Type probes for `QrCode` — a **gate**, not a test file.
 *
 * It runs under `pnpm typecheck`, and every `@ts-expect-error` below MUST error: the moment the
 * guarantee regresses, the unused-directive becomes the compile failure. That inversion is the whole
 * point — no runtime test can assert that `<QrCode ecc="L" logo={…} />` does not typecheck.
 *
 * The one thing it holds: **`ecc="L"` / `"M"` cannot carry a `logo`.** That pair renders a code no
 * scanner reads (measured: `L`·`sm` needs a ~120-character value before a marked code survives, `L`·`lg`
 * never decodes), and it was a dev warning for the component's whole life — dev-only, so a production
 * build shipped the dead code in silence. `QrLogoLimit` is what makes it a compile error at the call
 * site; `buildQrGeometry` drops the mark for the callers a type cannot reach.
 */
import { QrCode } from "./QrCode";

const URL_ = "https://liff.line.me/ajt-loyalty/survey/SV-01";

const MARK = <path d="M0 0h24v24H0z" fill="currentColor" />;

export function Probe() {
  return (
    <>
      {/* ── a mark rides on Q and H ──────────────────────────────────────────────────────────── */}
      <QrCode value={URL_} logo={MARK} />
      <QrCode value={URL_} ecc="H" logo={MARK} />
      <QrCode value={URL_} ecc="Q" logo={{ node: MARK, size: "lg", shape: "circle" }} />

      {/* ── every level is fine BARE ─────────────────────────────────────────────────────────── */}
      <QrCode value={URL_} ecc="L" />
      <QrCode value={URL_} ecc="M" />

      {/* ── L and M cannot carry one, in either spelling ─────────────────────────────────────── */}
      {/* @ts-expect-error `ecc="L"` with a `logo` — the pair does not decode. */}
      <QrCode value={URL_} ecc="L" logo={MARK} />
      {/* @ts-expect-error `ecc="M"` with a `logo` — the pair does not decode. */}
      <QrCode value={URL_} ecc="M" logo={{ node: MARK, size: "sm" }} />
      {/* @ts-expect-error the object spelling is not a way around it either. */}
      <QrCode value={URL_} ecc="L" logo={{ node: MARK, aspect: 2 }} />

      {/* A level that is not known statically cannot be paired with a mark either — the caller has to
          narrow it, which is the point: SOMETHING has to prove the pair is legal. */}
      {/* @ts-expect-error a widened `ecc` is not provably "Q" | "H". */}
      <QrCode value={URL_} ecc={"L" as "L" | "Q"} logo={MARK} />
    </>
  );
}
