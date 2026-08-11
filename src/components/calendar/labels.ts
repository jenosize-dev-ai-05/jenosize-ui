import type { LabelOverrides, LabelTable } from "../../lib/labels";

/**
 * Every ctx here carries an **already-formatted** display string (`when`, `time`, `period`),
 * produced by `formatIn` with the resolved locale, timezone and era. A label function never
 * receives a `Date` — formatting is the calendar's decision and translation only reorders words.
 */
export const CALENDAR_LABELS = {
  /** The grid's landmark name, when the caller gave none. */
  nav: (ctx: { period: string }) => `Calendar, ${ctx.period}`,
  agendaEmpty: "Nothing scheduled this week.",
  /** VISIBLE — the time grid's all-day row, in the hour gutter. Lowercase, matching the hour labels
   *  beneath it ("9 AM"), and the one string in this scope a user READS rather than hears. */
  allDay: "all-day",
  /** A day cell that cannot take an event. */
  unavailable: (ctx: { name: string }) => `${ctx.name} (unavailable)`,
  /** A time-grid slot button — the same "(unavailable)" suffix, on a name that includes the hour. */
  slot: (ctx: { when: string; placeable: boolean }) => `${ctx.when}${ctx.placeable ? "" : " (unavailable)"}`,
  /** The week-of-month readout. */
  weekNumber: (ctx: { week: number }) => `Week ${ctx.week}`,

  /* ── the keyboard grab's live region ───────────────────────────────── */
  grabbed: (ctx: { title: string }) => `Grabbed ${ctx.title}. Use arrow keys to move, Enter to confirm, Escape to cancel.`,
  movedTo: (ctx: { title: string; when: string }) => `${ctx.title} moved to ${ctx.when}`,
  nowEndsAt: (ctx: { title: string; time: string }) => `${ctx.title} now ends at ${ctx.time}`,
} satisfies LabelTable;

export type CalendarLabels = LabelOverrides<typeof CALENDAR_LABELS>;
