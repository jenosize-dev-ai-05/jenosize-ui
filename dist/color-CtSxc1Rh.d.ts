type SemanticColor = "neutral" | "brand" | "success" | "warning" | "error" | "info";
/** Canonical order — playground reference grids + docs iterate this. */
declare const SEMANTIC_COLORS: readonly ["neutral", "brand", "success", "warning", "error", "info"];
declare function isSemanticColor(x: unknown): x is SemanticColor;

export { type SemanticColor as S, SEMANTIC_COLORS as a, isSemanticColor as i };
