import { useCallback } from "react";
import type { ThemePreference } from "../contexts/themeMode";
import { updateMe } from "../services/houseServices";
import { useAuth } from "./useAuth";
import { useThemeMode } from "./useThemeMode";

/** Troca o tema na hora e salva no perfil (preferência do usuário). */
export function useSaveTheme() {
  const { user, updateUser } = useAuth();
  const { setPreference } = useThemeMode();

  return useCallback(
    (next: ThemePreference, origin?: { x: number; y: number }) => {
      setPreference(next, origin);
      if (!user) return;
      updateUser({ themePreference: next });
      // falha de rede não desfaz o tema: ele já ficou salvo no navegador
      updateMe({ themePreference: next }).catch(() => undefined);
    },
    [user, updateUser, setPreference],
  );
}
