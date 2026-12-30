"use client";
import { useEffect, useState } from "react";

/** Current time, refreshed every half minute. Render only after portal data has loaded. */
export function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}
