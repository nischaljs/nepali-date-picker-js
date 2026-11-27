export type Calendar = 'bs' | 'ad';

export interface DatePair {
  /** Bikram Sambat civil date, with Latin digits. */
  bs: string;
  /** Gregorian civil date, with Latin digits. */
  ad: string;
  accuracy: 'verified' | 'projected';
}

/** Convert YYYY-MM-DD in Latin or Devanagari digits. Invalid dates throw RangeError. */
export function convertDate(input: string, calendar: Calendar): DatePair;
export function formatYear(year: bigint): string;
/** Weekday of a valid Gregorian date, from Sunday (0) to Saturday (6). */
export function weekdayOf(ad: string): number;
