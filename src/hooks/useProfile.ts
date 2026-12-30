import { useEffect, useState } from "react";
import { PROFILE } from "@/data/portfolio";
import { API_BASE } from "@/lib/api";

/**
 * Shared profile store (email, mobile number, profile photo, about text…).
 *
 * Fetches /api/profile once and merges the editable fields over the built-in
 * defaults from src/data/portfolio.ts, so the site still renders if the API is
 * unreachable. The admin profile form calls refreshProfile() after saving.
 */

export type ProfileData = {
  name: string;
  shortName: string;
  role: string;
  email: string;
  phone: string;
  whatsapp: string;
  whatsappPlain: string;
  resume: string;
  about: string;
  aboutSecondary: string;
  photo: string;
};

const FALLBACK: ProfileData = {
  name: PROFILE.name,
  shortName: PROFILE.shortName,
  role: PROFILE.role,
  email: PROFILE.email,
  phone: PROFILE.phone,
  whatsapp: PROFILE.whatsapp,
  whatsappPlain: PROFILE.whatsappPlain,
  resume: PROFILE.resume,
  about: PROFILE.about,
  aboutSecondary: PROFILE.aboutSecondary,
  photo: PROFILE.photo,
};

type ApiProfile = {
  name?: string;
  short_name?: string;
  role?: string;
  email?: string;
  phone?: string;
  whatsapp?: string;
  resume?: string;
  about?: string;
  about_secondary?: string;
  photo?: string;
};

function toProfile(api: ApiProfile): ProfileData {
  const phone = api.phone || FALLBACK.phone;
  const digits = phone.replace(/\D/g, "");
  return {
    name: api.name || FALLBACK.name,
    shortName: api.short_name || FALLBACK.shortName,
    role: api.role || FALLBACK.role,
    email: api.email || FALLBACK.email,
    phone,
    whatsapp: api.whatsapp || FALLBACK.whatsapp,
    whatsappPlain: digits ? `https://wa.me/+${digits}` : FALLBACK.whatsappPlain,
    resume: api.resume || FALLBACK.resume,
    about: api.about || FALLBACK.about,
    aboutSecondary: api.about_secondary || FALLBACK.aboutSecondary,
    photo: api.photo !== undefined ? api.photo : FALLBACK.photo,
  };
}

let state: { profile: ProfileData; loading: boolean } = { profile: FALLBACK, loading: true };
let started = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

async function loadProfile(force = false): Promise<void> {
  if (started && !force) return;
  started = true;
  state = { ...state, loading: true };
  emit();
  try {
    const response = await fetch(`${API_BASE}/profile`);
    if (!response.ok) throw new Error(`Request failed (${response.status})`);
    const data = (await response.json()) as ApiProfile;
    state = { profile: toProfile(data), loading: false };
  } catch {
    state = { profile: FALLBACK, loading: false };
  }
  emit();
}

export function refreshProfile(): Promise<void> {
  return loadProfile(true);
}

export function useProfile() {
  const [, setTick] = useState(0);

  useEffect(() => {
    const listener = () => setTick((t) => t + 1);
    listeners.add(listener);
    void loadProfile();
    return () => {
      listeners.delete(listener);
    };
  }, []);

  return { ...state, refresh: refreshProfile };
}
