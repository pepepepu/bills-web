import React, { useState, useEffect } from "react";
import type { Member, LoginRequest, RegisterRequest } from "../interfaces/auth";
import { DEMO_TOKEN, demoMember, isDemo, setDemo } from "../demo/session";
import { dataCache } from "../services/cache";
import { loginService, registerService } from "../services/authServices";
import { setCycleStartDay } from "../utils/format";
import { AuthContext } from "./auth";

/** Quando o token vence (ms desde 1970), lido do `exp` do JWT. */
function tokenExpiry(token: string): number | null {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { exp } = JSON.parse(atob(payload)) as { exp?: number };
    return exp ? exp * 1000 : null;
  } catch {
    return null;
  }
}

const isExpired = (token: string) => {
  const exp = tokenExpiry(token);
  return exp === null || exp <= Date.now();
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Member | null>(() => {
    if (isDemo()) return demoMember;
    const storagedUser = localStorage.getItem("@Bills:user");
    const parsed: Member | null = storagedUser
      ? JSON.parse(storagedUser)
      : null;
    // Antes do MonthProvider montar, para o mês inicial já seguir a janela.
    setCycleStartDay(parsed?.cycleStartDay);
    return parsed;
  });

  const [token, setToken] = useState<string | null>(() => {
    if (isDemo()) return DEMO_TOKEN;
    const saved = localStorage.getItem("@Bills:token");
    return saved && !isExpired(saved) ? saved : null;
  });

  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isDemo()) return;
    if (token && user) {
      localStorage.setItem("@Bills:token", token);
      localStorage.setItem("@Bills:user", JSON.stringify(user));
    } else {
      localStorage.removeItem("@Bills:token");
      localStorage.removeItem("@Bills:user");
    }
  }, [token, user]);

  const clearError = () => {
    setError(null);
  };

  const login = async (credentials: LoginRequest) => {
    setLoading(true);
    setError(null);

    try {
      if (!credentials.email.includes("@")) {
        throw new Error("Insira um endereço de e-mail válido.");
      }

      if (!credentials.password) {
        throw new Error("Informe sua senha.");
      }

      const response = await loginService(credentials);

      setCycleStartDay(response.member.cycleStartDay);
      setUser(response.member);
      setToken(response.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro inesperado.");
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const register = async (data: RegisterRequest) => {
    setLoading(true);
    setError(null);

    try {
      if (!data.name.trim()) {
        throw new Error("O nome é obrigatório.");
      }

      if (!data.email.includes("@")) {
        throw new Error("Insira um endereço de e-mail válido.");
      }

      if (data.password.length < 8) {
        throw new Error("A senha deve ter pelo menos 8 caracteres.");
      }

      if (data.monthlyIncome < 0 || isNaN(data.monthlyIncome)) {
        throw new Error("Informe uma renda válida.");
      }

      const response = await registerService(data);

      setCycleStartDay(response.member.cycleStartDay);
      setUser(response.member);
      setToken(response.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro inesperado.");
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const startDemo = () => {
    setDemo(true);
    dataCache.clear();
    setCycleStartDay(demoMember.cycleStartDay);
    setError(null);
    setUser(demoMember);
    setToken(DEMO_TOKEN);
  };

  const logout = () => {
    setDemo(false);
    dataCache.clear();
    setCycleStartDay(1);
    setUser(null);
    setToken(null);
    localStorage.removeItem("@Bills:token");
    localStorage.removeItem("@Bills:user");
  };

  // Sai sozinho quando o token vence, sem esperar a próxima chamada dar 401.
  useEffect(() => {
    const exp = token ? tokenExpiry(token) : null;
    if (exp === null) return;
    // setTimeout estoura acima de ~24 dias e dispararia na hora.
    const timer = setTimeout(logout, Math.min(exp - Date.now(), 2 ** 31 - 1));
    return () => clearTimeout(timer);
  }, [token]);

  const updateUser = (data: Partial<Member>) => {
    if (data.cycleStartDay !== undefined) setCycleStartDay(data.cycleStartDay);
    setUser((current) => (current ? { ...current, ...data } : current));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token && !!user,
        loading,
        error,
        login,
        register,
        startDemo,
        logout,
        updateUser,
        clearError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
