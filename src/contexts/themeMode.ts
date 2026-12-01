import { createContext } from "react";

export type ThemePreference = "light" | "dark" | "system";

export interface ThemeModeData {
  /** O que o usuário escolheu. */
  preference: ThemePreference;
  /** O tema em uso de fato (resolve "system"). */
  mode: "light" | "dark";
  /**
   * Troca o tema. Com `origin` (ponto do clique), o tema novo se espalha
   * num círculo a partir dali.
   */
  setPreference: (
    preference: ThemePreference,
    origin?: { x: number; y: number },
  ) => void;
}

export const ThemeModeContext = createContext<ThemeModeData>(
  {} as ThemeModeData,
);

export const THEME_STORAGE_KEY = "@Bills:theme";
