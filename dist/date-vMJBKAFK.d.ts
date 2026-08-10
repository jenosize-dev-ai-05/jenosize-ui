/**
 * Which day a week grid starts on — **the house default is Monday**, in every locale.
 *
 * This deliberately does NOT default to the locale's own week start, and the reversal is worth
 * recording because the opposite rule shipped first ("the locale carries `weekStartsOn`, so there is
 * no second knob"). Two things broke it:
 *
 * 1. **Most locales are Sunday-start, and that is not what a work calendar wants.** CLDR puts
 *    `en-US`, `ja` **and `th`** on Sunday (`new Intl.Locale("th").weekInfo.firstDay === 7` — Thai wall
 *    calendars really do lead with อาทิตย์). So "follow the locale" meant "Sunday" for most of this
 *    library's users, and a Sunday column split their working week across two rows.
 * 2. **Language and layout are different questions.** Switching a UI to Thai should change the
 *    weekday NAMES; it should not silently reflow the grid. Tying the two together made the week
 *    start un-settable without also changing the language.
 *
 * `"locale"` hands the decision back for the app that genuinely wants it — an i18n product that
 * follows the user's language everywhere. It is a member rather than the default so that the common
 * case needs no prop and the deferral is a written choice.
 */
type WeekStart = "locale" | "sunday" | "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday";

export type { WeekStart as W };
