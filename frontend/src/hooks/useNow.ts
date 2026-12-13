import { useEffect, useState } from "react";

/**
 * The current time, refreshed periodically, so that a page left open
 * notices when an event starts and disables booking or cancelling.
 */
export function useNow(intervalMs = 20_000): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);

  return now;
}
