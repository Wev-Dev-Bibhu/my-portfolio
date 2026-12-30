import { useEffect, useState } from "react";
import { fetchCoreSkills, type ApiCoreSkill } from "@/lib/api";

/**
 * Shared core-skills store. Fetches /api/core-skills once and caches at module
 * level; the admin form calls refreshCoreSkills() after saving.
 */

let skills: ApiCoreSkill[] = [];
let loading = true;
let started = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

async function loadCoreSkills(force = false): Promise<void> {
  if (started && !force) return;
  started = true;
  loading = true;
  emit();
  try {
    skills = await fetchCoreSkills();
  } catch {
    skills = [];
  }
  loading = false;
  emit();
}

export function refreshCoreSkills(): Promise<void> {
  return loadCoreSkills(true);
}

export function useCoreSkills() {
  const [, setTick] = useState(0);

  useEffect(() => {
    const listener = () => setTick((t) => t + 1);
    listeners.add(listener);
    void loadCoreSkills();
    return () => {
      listeners.delete(listener);
    };
  }, []);

  return { skills, loading, refresh: refreshCoreSkills };
}
