/**
 * When a change reaches the caller.
 *
 * ONE union rather than a `staged?: boolean`, so the "neither" state has a name and the default is a
 * real member. `DateCommit` is a published alias of this type.
 */
type CommitMode = "instant" | "confirm";

export type { CommitMode as C };
