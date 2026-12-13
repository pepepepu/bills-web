import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { ThemeProvider } from "styled-components";
import { darkTheme, lightTheme } from "../styles/theme";
import { tokens } from "../styles/tokens";
import {
  THEME_STORAGE_KEY,
  ThemeModeContext,
  type ThemePreference,
} from "./themeMode";

const DARK_QUERY = "(prefers-color-scheme: dark)";

const readStored = (): ThemePreference => {
  try {
    const v = localStorage.getItem(THEME_STORAGE_KEY);
    return v === "light" || v === "dark" || v === "system" ? v : "system";
  } catch {
    return "system";
  }
};

const systemIsDark = () =>
  typeof window !== "undefined" && !!window.matchMedia?.(DARK_QUERY).matches;

type ViewTransitionDoc = Document & {
  startViewTransition?: (cb: () => void) => { ready: Promise<void> };
};

/** Tema claro/escuro do app, salvo no navegador e sincronizado com o perfil. */
export function ThemeModeProvider({ children }: { children: React.ReactNode }) {
  const [preference, setPref] = useState<ThemePreference>(readStored);
  const [systemDark, setSystemDark] = useState(systemIsDark);

  useEffect(() => {
    const mq = window.matchMedia?.(DARK_QUERY);
    if (!mq) return;
    const onChange = () => setSystemDark(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const mode = preference === "system" ? (systemDark ? "dark" : "light") : preference;
  const theme = mode === "dark" ? darkTheme : lightTheme;

  useLayoutEffect(() => {
    const html = document.documentElement;
    html.dataset.theme = mode;
    html.style.colorScheme = mode;
    html.style.backgroundColor = theme.raw.canvas;

    const metas = document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]');
    const forced = preference !== "system";
    metas.forEach((meta) => {
      const media = meta.getAttribute("media") ?? "";
      const scheme = forced ? mode : media.includes("dark") ? "dark" : "light";
      meta.content = tokens[scheme]["bg-canvas"];
    });
  }, [mode, preference, theme]);

  const setPreference = useCallback(
    (next: ThemePreference, origin?: { x: number; y: number }) => {
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        /* navegador sem storage: só não lembra */
      }

      const nextMode = next === "system" ? (systemIsDark() ? "dark" : "light") : next;
      const changes = nextMode !== mode;
      const doc = document as ViewTransitionDoc;
      const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

      if (!changes || reduced) {
        setPref(next);
        return;
      }

      // Com View Transitions: o tema novo cresce em círculo a partir do clique.
      if (doc.startViewTransition) {
        const x = origin?.x ?? window.innerWidth / 2;
        const y = origin?.y ?? 0;
        const radius = Math.hypot(
          Math.max(x, window.innerWidth - x),
          Math.max(y, window.innerHeight - y),
        );
        const transition = doc.startViewTransition(() => {
          flushSync(() => setPref(next));
        });
        transition.ready
          .then(() => {
            document.documentElement.animate(
              {
                clipPath: [
                  `circle(0px at ${x}px ${y}px)`,
                  `circle(${radius}px at ${x}px ${y}px)`,
                ],
              },
              {
                duration: 700,
                easing: "cubic-bezier(0.32, 0.72, 0, 1)",
                pseudoElement: "::view-transition-new(root)",
              },
            );
          })
          .catch(() => undefined);
        return;
      }

      // Sem View Transitions: as cores mudam com um fade.
      const html = document.documentElement;
      html.classList.add("theme-fade");
      setPref(next);
      window.setTimeout(() => html.classList.remove("theme-fade"), 500);
    },
    [mode],
  );

  const value = useMemo(
    () => ({ preference, mode, setPreference }),
    [preference, mode, setPreference],
  );

  return (
    <ThemeModeContext.Provider value={value}>
      <ThemeProvider theme={theme}>{children}</ThemeProvider>
    </ThemeModeContext.Provider>
  );
}
