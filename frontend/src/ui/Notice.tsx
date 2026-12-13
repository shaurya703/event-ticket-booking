import type { ReactNode } from "react";

type Tone = "error" | "success";

const TONES: Record<Tone, string> = {
  error: "border-red-200 bg-red-50 text-red-800",
  success: "border-teal-200 bg-teal-50 text-teal-900",
};

/**
 * An inline message. Errors are announced immediately (role="alert");
 * confirmations politely (role="status").
 */
export function Notice({
  tone,
  children,
  className = "",
}: {
  tone: Tone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-md border px-4 py-3 text-sm ${TONES[tone]} ${className}`}
    >
      {children}
    </div>
  );
}
