/** Display formatting. All dates are shown in the viewer's own time zone. */

const LOCALE = "en-IN";
const CURRENCY: string = import.meta.env.VITE_CURRENCY || "INR";

const wholeNumber = new Intl.NumberFormat(LOCALE);

export function formatPrice(amount: number): string {
  if (amount === 0) return "Free";
  const fractionDigits = Number.isInteger(amount) ? 0 : 2;
  return new Intl.NumberFormat(LOCALE, {
    style: "currency",
    currency: CURRENCY,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(amount);
}

/** A whole number with thousands separators, e.g. "2,400". */
export const formatCount = (count: number): string => wholeNumber.format(count);

export function seatsLabel(seats: number): string {
  if (seats === 0) return "Sold out";
  return `${wholeNumber.format(seats)} ${seats === 1 ? "seat" : "seats"} left`;
}

export function ticketsLabel(tickets: number): string {
  return `${wholeNumber.format(tickets)} ${tickets === 1 ? "ticket" : "tickets"}`;
}

const part = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat(LOCALE, options);
  return (date: Date) => formatter.format(date);
};
const monthOf = part({ month: "short" });
const weekdayOf = part({ weekday: "short" });
const timeOf = part({ hour: "numeric", minute: "2-digit" });

/** The pieces of a date shown on an event card's date block. */
export function dateParts(iso: string) {
  const date = new Date(iso);
  return {
    day: String(date.getDate()),
    month: monthOf(date),
    weekday: weekdayOf(date),
    time: timeOf(date),
    year: String(date.getFullYear()),
  };
}

/** e.g. "Mon, 1 Jul 2030, 6:30 pm" */
export function formatDateTime(iso: string): string {
  const { weekday, day, month, year, time } = dateParts(iso);
  return `${weekday}, ${day} ${month} ${year}, ${time}`;
}

const twoDigits = (value: number): string => String(value).padStart(2, "0");

/** ISO instant → value for `<input type="datetime-local">`, in local time. */
export function toDateTimeLocalValue(iso: string): string {
  const date = new Date(iso);
  const day = `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`;
  return `${day}T${twoDigits(date.getHours())}:${twoDigits(date.getMinutes())}`;
}

/** Value of a `datetime-local` input (local time) → ISO instant. */
export function fromDateTimeLocalValue(value: string): string {
  return new Date(value).toISOString();
}

export const capitalise = (text: string): string =>
  text.charAt(0).toUpperCase() + text.slice(1);
