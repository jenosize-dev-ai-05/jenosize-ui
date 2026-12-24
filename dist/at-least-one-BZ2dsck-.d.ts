/**
 * A config object that must carry at least one field — `{}` is a type error.
 *
 * WHY: a grouped config prop (`paginate`, `pagination`) is off when absent and on when present, so
 * an EMPTY object is a second spelling of "on with defaults" — exactly the redundancy the flat-only
 * rules exist to delete (AGENTS §11). `Partial<T>` admits it; this does not.
 *
 * It expands to one branch per key, each requiring that key and leaving the rest optional, so every
 * field stays reachable in any combination and excess-property checking still works.
 *
 * The one cost: a value declared as the all-optional shape does not satisfy this (TypeScript cannot
 * know a `Partial<T>` variable is non-empty). Build such config inline, or narrow at the boundary.
 */
type AtLeastOne<T> = {
    [K in keyof T]-?: Required<Pick<T, K>> & Partial<Omit<T, K>>;
}[keyof T];

export type { AtLeastOne as A };
