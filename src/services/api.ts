import { DEMO_MESSAGE, isDemo } from "../demo/session";
import { dataCache } from "./cache";

export const API_BASE_URL =
  import.meta.env.VITE_API_URL || "https://bills-api-yokx.onrender.com/api";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

const request = (url: string, options: RequestInit) =>
  fetch(url, options).catch(() => {
    throw new ApiError(
      "Não foi possível falar com o servidor. Confira a conexão e tente de novo.",
      0,
    );
  });

type Query = Record<string, string | undefined>;

async function demoRequest<T>(path: string, method: string, query?: Query) {
  if (method !== "GET") throw new ApiError(DEMO_MESSAGE, 403);
  const { demoResponse } = await import("../demo");
  const data = demoResponse(path, query);
  if (data === undefined) throw new ApiError(DEMO_MESSAGE, 404);
  return data as T;
}

export async function apiRequest<T>(
  path: string,
  options: { method?: string; body?: unknown; query?: Query } = {},
): Promise<T> {
  if (isDemo()) {
    return demoRequest<T>(path, options.method ?? "GET", options.query);
  }

  const token = localStorage.getItem("@Bills:token");
  const params = new URLSearchParams();
  Object.entries(options.query ?? {}).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  const qs = params.toString();

  const response = await request(`${API_BASE_URL}${path}${qs ? `?${qs}` : ""}`, {
    method: options.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const data = await response.json().catch(() => ({}));

  if (response.status === 401) {
    window.dispatchEvent(new Event("bills:unauthorized"));
  }

  if (!response.ok) {
    throw new ApiError(
      (data as { error?: string }).error || "Não foi possível completar a ação.",
      response.status,
    );
  }

  if ((options.method ?? "GET") !== "GET") dataCache.invalidate();

  return data as T;
}

export function wakeApi() {
  if (isDemo()) return;
  const healthUrl = API_BASE_URL.replace(/\/api\/?$/, "") + "/health";
  fetch(healthUrl, { mode: "no-cors", cache: "no-store" }).catch(() => {});
}
