import { useEffect, useState } from "react";
import { fetchWork, type ApiWork } from "@/lib/api";

/**
 * Shared work experience store (internships & employment).
 *
 * Fetches /api/work once and caches the result at module level. Used by the
 * public Work section; the admin form calls refreshWork() after saving.
 */

let work: ApiWork[] = [];
let loading = true;
let started = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

async function loadWork(force = false): Promise<void> {
  if (started && !force) return;
  started = true;
  loading = true;
  emit();
  try {
    work = await fetchWork();
  } catch {
    work = [];
  }
  loading = false;
  emit();
}

export function refreshWork(): Promise<void> {
  return loadWork(true);
}

export function useWork() {
  const [, setTick] = useState(0);

  useEffect(() => {
    const listener = () => setTick((t) => t + 1);
    listeners.add(listener);
    void loadWork();
    return () => {
      listeners.delete(listener);
    };
  }, []);

  return { work, loading, refresh: refreshWork };
}
