import { useCallback, useEffect, useState } from "react";
import { dataCache } from "../services/cache";

interface State<T> {
  key: string;
  data: T | null;
  loading: boolean;
  error: string | null;
}

/**
 * Carrega dados e expõe reload(), loading e error.
 *
 * Com cacheName, o resultado fica guardado (services/cache.ts) por
 * cacheName + deps: reabrir a tela mostra os dados na hora, sem buscar de
 * novo, a não ser que algo tenha mudado desde então.
 * Ao trocar as deps (ex.: mês) sem cache, os dados são limpos para mostrar o
 * skeleton; reload() depois de uma ação mantém os dados na tela enquanto
 * atualiza.
 */
export function useAsync<T>(
  loader: () => Promise<T>,
  deps: unknown[],
  cacheName?: string,
) {
  const key = `${cacheName ?? ""}:${JSON.stringify(deps)}`;
  const cacheKey = cacheName ? key : null;

  const [state, setState] = useState<State<T>>(() =>
    initialState<T>(key, cacheKey),
  );

  // Trocou de mês/filtro: começa do cache (ou vazio) sem esperar um efeito.
  let current = state;
  if (state.key !== key) {
    current = initialState<T>(key, cacheKey);
    setState(current);
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(loader, deps);

  const reload = useCallback(async () => {
    setState((s) =>
      s.key === key ? { ...s, loading: true, error: null } : s,
    );
    try {
      const value = await run();
      if (cacheKey) dataCache.set(cacheKey, value);
      setState((s) =>
        s.key === key ? { ...s, data: value, loading: false } : s,
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro inesperado.";
      setState((s) =>
        s.key === key ? { ...s, error: message, loading: false } : s,
      );
    }
  }, [run, key, cacheKey]);

  useEffect(() => {
    const hit = cacheKey ? dataCache.get<T>(cacheKey) : undefined;
    if (hit && !hit.stale) return;
    reload();
  }, [reload, cacheKey]);

  const setData = useCallback(
    (data: T | null) => {
      if (cacheKey && data !== null) dataCache.set(cacheKey, data);
      setState((s) => (s.key === key ? { ...s, data } : s));
    },
    [key, cacheKey],
  );

  return {
    data: current.data,
    setData,
    loading: current.loading,
    error: current.error,
    reload,
  };
}

function initialState<T>(key: string, cacheKey: string | null): State<T> {
  const hit = cacheKey ? dataCache.get<T>(cacheKey) : undefined;
  return {
    key,
    data: hit?.value ?? null,
    loading: !hit || hit.stale,
    error: null,
  };
}
