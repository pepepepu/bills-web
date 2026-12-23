import { ThemeModeProvider } from "./contexts/ThemeModeContext";
import { HideValuesProvider } from "./contexts/HideValuesContext";
import { ThemeSync } from "./components";
import { GlobalStyle } from "./styles/global";
import { AuthProvider } from "./contexts/AuthContext";
import { MonthProvider } from "./contexts/MonthContext";
import { ToastProvider } from "./contexts/ToastContext";
import { AppRoutes } from "./routes";
import "./styles/reset.css";

export function App() {
  return (
    <ThemeModeProvider>
      <GlobalStyle />
      <ToastProvider>
        <AuthProvider>
          <ThemeSync />
          <HideValuesProvider>
            <MonthProvider>
              <AppRoutes />
            </MonthProvider>
          </HideValuesProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeModeProvider>
  );
}

export default App;
