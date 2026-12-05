/**
 * The current time, read through plain functions. Components show "today" and "this year"
 * once per render; keeping the clock read out here keeps the components themselves pure.
 */

/** Now, as a Date. */
export function currentDate(): Date {
  return new Date();
}

/** Now, in milliseconds. */
export function nowMs(): number {
  return Date.now();
}

/** Today as YYYY-MM-DD (UTC, like air dates are compared). */
export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

/** This year. */
export function currentYear(): number {
  return new Date().getFullYear();
}
