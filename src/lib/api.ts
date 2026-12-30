/** Small typed client for the portfolio backend API. */

export const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined) || "/api";

export const TOKEN_KEY = "portfolio-admin-token";

export type ApiProject = {
  id: number;
  title: string;
  description: string;
  href: string;
  image: string;
  tag: string;
  sort_order: number;
};

export type ProjectInput = {
  title: string;
  description: string;
  href: string;
  image: string;
  tag: string;
  sort_order: number;
};

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function readError(response: Response): Promise<string> {
  try {
    const data = await response.json();
    const detail = data?.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail) && detail.length > 0) {
      // pydantic validation error list → first human-readable message
      const first = detail[0];
      const msg = typeof first?.msg === "string" ? first.msg : "Invalid input";
      const loc = Array.isArray(first?.loc) ? first.loc[first.loc.length - 1] : undefined;
      return loc ? `${loc}: ${msg}` : msg;
    }
  } catch {
    /* not JSON */
  }
  return `Request failed (${response.status})`;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, init);
  } catch {
    throw new ApiError("Could not reach the server. Please check your connection and try again.", 0);
  }
  if (!response.ok) {
    throw new ApiError(await readError(response), response.status);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

/* ── Public API ─────────────────────────────────────────────────────────── */

export function fetchProjects(): Promise<ApiProject[]> {
  return request<ApiProject[]>("/projects");
}

/* ── Admin auth ─────────────────────────────────────────────────────────── */

export function getToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string): void {
  try {
    window.localStorage.setItem(TOKEN_KEY, token);
  } catch {
    /* storage unavailable */
  }
}

export function clearToken(): void {
  try {
    window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage unavailable */
  }
}

export async function adminLogin(
  username: string,
  password: string,
): Promise<{ access_token: string; expires_in: number }> {
  return request("/admin/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
}

/* ── Admin projects CRUD ────────────────────────────────────────────────── */

function authHeaders(token: string): Record<string, string> {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

export function adminListProjects(token: string): Promise<ApiProject[]> {
  return request<ApiProject[]>("/admin/projects", { headers: authHeaders(token) });
}

export function adminCreateProject(token: string, payload: ProjectInput): Promise<ApiProject> {
  return request<ApiProject>("/admin/projects", {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export function adminUpdateProject(
  token: string,
  id: number,
  payload: ProjectInput,
): Promise<ApiProject> {
  return request<ApiProject>(`/admin/projects/${id}`, {
    method: "PUT",
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export function adminDeleteProject(token: string, id: number): Promise<void> {
  return request<void>(`/admin/projects/${id}`, {
    method: "DELETE",
    headers: authHeaders(token),
  });
}

/* ── Admin profile (email, mobile number, photo) ────────────────────────── */

export type AdminProfile = {
  email: string;
  phone: string;
  photo: string;
  whatsapp: string;
};

export type AdminProfileInput = {
  email: string;
  phone: string;
  photo: string;
};

export function adminGetProfile(token: string): Promise<AdminProfile> {
  return request<AdminProfile>("/admin/profile", { headers: authHeaders(token) });
}

export function adminUpdateProfile(token: string, payload: AdminProfileInput): Promise<AdminProfile> {
  return request<AdminProfile>("/admin/profile", {
    method: "PUT",
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export async function adminUploadProfilePhoto(token: string, file: File): Promise<{ url: string }> {
  const form = new FormData();
  form.append("file", file);
  let response: Response;
  try {
    response = await fetch(`${API_BASE}/admin/uploads/photo`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    });
  } catch {
    throw new ApiError("Could not reach the server. Please check your connection and try again.", 0);
  }
  if (!response.ok) {
    throw new ApiError(await readError(response), response.status);
  }
  return (await response.json()) as { url: string };
}

/* ── Work experience (internships & employment) ─────────────────────────── */

export type WorkKind = "Internship" | "Employment";

export type ApiWork = {
  id: number;
  kind: WorkKind;
  role: string;
  company: string;
  location: string;
  start_date: string;
  end_date: string;
  description: string;
  sort_order: number;
};

export type WorkInput = {
  kind: WorkKind;
  role: string;
  company: string;
  location: string;
  start_date: string;
  end_date: string;
  description: string;
  sort_order: number;
};

export function fetchWork(): Promise<ApiWork[]> {
  return request<ApiWork[]>("/work");
}

export function adminListWork(token: string): Promise<ApiWork[]> {
  return request<ApiWork[]>("/admin/work", { headers: authHeaders(token) });
}

export function adminCreateWork(token: string, payload: WorkInput): Promise<ApiWork> {
  return request<ApiWork>("/admin/work", {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export function adminUpdateWork(token: string, id: number, payload: WorkInput): Promise<ApiWork> {
  return request<ApiWork>(`/admin/work/${id}`, {
    method: "PUT",
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export function adminDeleteWork(token: string, id: number): Promise<void> {
  return request<void>(`/admin/work/${id}`, {
    method: "DELETE",
    headers: authHeaders(token),
  });
}

/* ── Core skills ────────────────────────────────────────────────────────── */

export type ApiCoreSkill = {
  id: number;
  name: string;
  level: number;
  sort_order: number;
};

export type CoreSkillInput = {
  name: string;
  level: number;
  sort_order: number;
};

export function fetchCoreSkills(): Promise<ApiCoreSkill[]> {
  return request<ApiCoreSkill[]>("/core-skills");
}

export function adminListCoreSkills(token: string): Promise<ApiCoreSkill[]> {
  return request<ApiCoreSkill[]>("/admin/core-skills", { headers: authHeaders(token) });
}

export function adminCreateCoreSkill(token: string, payload: CoreSkillInput): Promise<ApiCoreSkill> {
  return request<ApiCoreSkill>("/admin/core-skills", {
    method: "POST",
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export function adminUpdateCoreSkill(
  token: string,
  id: number,
  payload: CoreSkillInput,
): Promise<ApiCoreSkill> {
  return request<ApiCoreSkill>(`/admin/core-skills/${id}`, {
    method: "PUT",
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
}

export function adminDeleteCoreSkill(token: string, id: number): Promise<void> {
  return request<void>(`/admin/core-skills/${id}`, {
    method: "DELETE",
    headers: authHeaders(token),
  });
}
