import { useContext } from "react";
import { ThemeModeContext } from "../contexts/themeMode";

export const useThemeMode = () => useContext(ThemeModeContext);
