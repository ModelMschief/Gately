const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";

export function getToken(): string | null {
  return localStorage.getItem("gately_token");
}

export function setToken(token: string | null) {
  if (token) localStorage.setItem("gately_token", token);
  else localStorage.removeItem("gately_token");
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(init.headers || {});
  if (!headers.has("Content-Type") && init.body) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data as T;
}
