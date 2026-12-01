/**
 * Cache em memória dos dados das telas (chave = tela + parâmetros, ex. mês).
 *
 * - Ao voltar para uma tela já aberta, os dados aparecem na hora, sem
 *   skeleton e sem nova requisição.
 * - Qualquer alteração (POST/PUT/PATCH/DELETE) marca tudo como desatualizado:
 *   a tela atual recarrega e as outras atualizam em segundo plano ao serem
 *   abertas de novo, mostrando os dados antigos enquanto isso.
 * - Depois de MAX_AGE também atualiza em segundo plano (mudanças feitas por
 *   outra pessoa da casa).
 */
const MAX_AGE = 5 * 60 * 1000;

interface Entry {
  value: unknown;
  at: number;
  stale: boolean;
}

const store = new Map<string, Entry>();

export const dataCache = {
  get<T>(key: string): { value: T; stale: boolean } | undefined {
    const entry = store.get(key);
    if (!entry) return undefined;
    return {
      value: entry.value as T,
      stale: entry.stale || Date.now() - entry.at > MAX_AGE,
    };
  },
  set(key: string, value: unknown) {
    store.set(key, { value, at: Date.now(), stale: false });
  },
  /** Marca tudo como desatualizado (depois de uma alteração). */
  invalidate() {
    store.forEach((entry) => {
      entry.stale = true;
    });
  },
  /** Apaga tudo (logout). */
  clear() {
    store.clear();
  },
};
