import { useEffect, useState } from "react";
import { PROJECTS } from "@/data/portfolio";
import { fetchProjects, type ApiProject } from "@/lib/api";

/**
 * Shared projects store.
 *
 * Fetches /api/projects once and caches the result at module level so the
 * Projects section and the navbar search share one request. If the API is not
 * reachable (e.g. purely static hosting), it silently falls back to the
 * built-in PROJECTS list from src/data/portfolio.ts.
 */

export type ProjectItem = {
  id: string;
  title: string;
  description: string;
  href: string;
  image: string;
  tag: string;
  sort_order?: number;
};

const FALLBACK: ProjectItem[] = PROJECTS.map((p, index) => ({ ...p, id: `local-${index + 1}` }));

type State = {
  projects: ProjectItem[];
  loading: boolean;
  usingFallback: boolean;
};

let state: State = { projects: FALLBACK, loading: true, usingFallback: true };
let started = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

function toItems(rows: ApiProject[]): ProjectItem[] {
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    href: row.href,
    image: row.image,
    tag: row.tag,
    sort_order: row.sort_order,
  }));
}

async function loadProjects(force = false): Promise<void> {
  if (started && !force) return;
  started = true;
  state = { ...state, loading: true };
  emit();
  try {
    const rows = await fetchProjects();
    state = { projects: toItems(rows), loading: false, usingFallback: false };
  } catch {
    state = { projects: FALLBACK, loading: false, usingFallback: true };
  }
  emit();
}

export function refreshProjects(): Promise<void> {
  return loadProjects(true);
}

export function useProjects() {
  const [, setTick] = useState(0);

  useEffect(() => {
    const listener = () => setTick((t) => t + 1);
    listeners.add(listener);
    void loadProjects();
    return () => {
      listeners.delete(listener);
    };
  }, []);

  return { ...state, refresh: refreshProjects };
}
