import type { BookingStatus } from "../api/types";

const STYLES: Record<BookingStatus, string> = {
  confirmed: "bg-teal-50 text-teal-800 ring-teal-200",
  cancelled: "bg-stone-100 text-stone-600 ring-stone-200",
};

const LABELS: Record<BookingStatus, string> = {
  confirmed: "Confirmed",
  cancelled: "Cancelled",
};

export function StatusBadge({ status }: { status: BookingStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${STYLES[status]}`}
    >
      {LABELS[status]}
    </span>
  );
}
