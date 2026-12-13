/** The product mark: a ticket stub and the name. */
export function Brand({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden="true">
        <rect width="32" height="32" rx="7" className="fill-teal-900" />
        <path
          d="M7 11.5A1.5 1.5 0 0 1 8.5 10h15a1.5 1.5 0 0 1 1.5 1.5v2.200a2.300 2.300 0 0 0 0 4.600v2.200a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 7 20.500v-2.200a2.300 2.300 0 0 0 0-4.600z"
          className="fill-stone-50"
        />
        <path d="M19 11.500v9" className="stroke-teal-900" strokeWidth="1.400" strokeDasharray="1.600 1.600" />
      </svg>
      <span className="font-display text-lg font-semibold tracking-tight text-stone-900">
        Box Office
      </span>
    </span>
  );
}
