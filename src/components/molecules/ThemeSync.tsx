import { useEffect } from "react";
import { useAuth } from "../../hooks/useAuth";
import { useThemeMode } from "../../hooks/useThemeMode";
import { THEME_STORAGE_KEY } from "../../contexts/themeMode";

/**
 * Aplica o tema salvo no perfil quando o usuário entra (ou o perfil muda).
 * Fora isso, o tema fica no navegador.
 */
const ThemeSync = () => {
  const { user } = useAuth();
  const { setPreference } = useThemeMode();
  const saved = user?.themePreference;

  useEffect(() => {
    let local: string | null;
    try {
      local = localStorage.getItem(THEME_STORAGE_KEY);
    } catch {
      local = null;
    }
    if (saved && saved !== local) setPreference(saved);
  }, [saved, setPreference]);

  return null;
};

export default ThemeSync;
