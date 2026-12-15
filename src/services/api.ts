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

type Query = Record<string, string | undefined>;

/** fetch autenticado com o token salvo pelo AuthContext. */
export async function apiRequest<T>(
  path: string,
  options: { method?: string; body?: unknown; query?: Query } = {},
): Promise<T> {
  const token = localStorage.getItem("@Bills:token");
  const params = new URLSearchParams();
  Object.entries(options.query ?? {}).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  const qs = params.toString();

  const response = await fetch(`${API_BASE_URL}${path}${qs ? `?${qs}` : ""}`, {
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

  // Algo mudou no servidor: as telas guardadas precisam atualizar.
  if ((options.method ?? "GET") !== "GET") dataCache.invalidate();

  return data as T;
}

/**
 * A API dorme quando fica parada (plano gratuito do Render) e leva de 30 a
 * 60 s para acordar. Um toque no /health assim que o app abre faz ela ir
 * acordando enquanto a pessoa faz login ou a tela carrega.
 */
export function wakeApi() {
  const healthUrl = API_BASE_URL.replace(/\/api\/?$/, "") + "/health";
  fetch(healthUrl, { mode: "no-cors", cache: "no-store" }).catch(() => {});
}
