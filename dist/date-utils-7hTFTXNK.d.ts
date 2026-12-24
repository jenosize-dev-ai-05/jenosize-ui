type SegName = "month" | "day" | "year" | "hour" | "minute" | "second" | "dayPeriod";
/** Year era for the DISPLAY of the year segment. The stored value is always CE.
 *  NOT part of {@link DateInputProps.format}: the era is a calendar, not a layout —
 *  พ.ศ. has no token in the date-fns vocabulary the format borrows. */
type Era = "ce" | "be";
type HourCycle = 12 | 24;
/** One rendered segment: what it edits, and the literal text before it. */
interface SegSpec {
    seg: SegName;
    /** Literal rendered BEFORE this segment — whatever the `format` put between the
     *  two tokens ("/", ":", " ", ", "). `null` for the first segment. */
    sep: string | null;
    /** The token this segment came from — `HH` vs `hh` is what sets the hour cycle. */
    token: string;
}
/** Order of the date segments, needed to resolve an ambiguous pasted triple. */
type DateOrder = "mdy" | "dmy" | "ymd";
/** What a `format` string resolves to. Shape only — era/year bounds live on {@link DateConfig}. */
interface ParsedFormat {
    /** Segments in render order, each with the literal that precedes it. */
    segs: SegSpec[];
    /** Carries a full date (year + month + day). */
    hasDate: boolean;
    /** Carries a time (hour + minute). */
    hasTime: boolean;
    /** `true` when the format asked for a seconds segment. */
    hasSeconds: boolean;
    /** 12-hour when the format used `hh` + `a`. */
    hourCycle: HourCycle;
    /** Reading order of the date segments (for paste resolution). */
    dateOrder: DateOrder;
}

export type { DateOrder as D, Era as E, HourCycle as H, ParsedFormat as P };
