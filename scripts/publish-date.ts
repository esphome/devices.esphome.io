/**
 * The furthest ahead of UTC any timezone runs: UTC+14 (Kiribati's Line Islands).
 * New Zealand daylight time is UTC+13.
 */
export const MAX_UTC_OFFSET_MS: number = 14 * 60 * 60 * 1000;

/**
 * Whether a frontmatter `date-published` has not yet started in any timezone.
 *
 * gray-matter parses a bare `YYYY-MM-DD` as midnight UTC, so comparing it to the
 * validator's own clock would reject a contributor ahead of UTC who writes their
 * local today. A date is only in the future once it is later than "now" in the
 * earliest timezone, UTC+14. A value with an explicit time and offset is compared
 * the same way, as the instant it names.
 */
export function isFuturePublishDate(date: Date, now: Date = new Date()): boolean {
  return date.getTime() > now.getTime() + MAX_UTC_OFFSET_MS;
}
