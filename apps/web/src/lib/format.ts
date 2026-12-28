/** Campus time everywhere, so server and browser render the same text. */
const timeZone = 'Asia/Karachi';
const CAMPUS_OFFSET_MS = 5 * 60 * 60 * 1000; // Pakistan has no daylight saving

const formatter = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', { timeZone, ...options });
const full = formatter({ weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const clock = formatter({ hour: '2-digit', minute: '2-digit' });
const day = formatter({ day: 'numeric' });
const month = formatter({ month: 'short' });

export const formatDate = (iso: string) => full.format(new Date(iso));
export const formatTime = (iso: string) => clock.format(new Date(iso));
export const formatDay = (iso: string) => day.format(new Date(iso));
export const formatMonth = (iso: string) => month.format(new Date(iso));

/** ISO instant <-> the value of an <input type="datetime-local"> in campus time. */
export const toLocalInput = (iso: string) => new Date(Date.parse(iso) + CAMPUS_OFFSET_MS).toISOString().slice(0, 16);
export const fromLocalInput = (value: string) => (value ? new Date(`${value}:00+05:00`).toISOString() : '');

export const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`;
export const titleCase = (value: string) => value.charAt(0) + value.slice(1).toLowerCase();
