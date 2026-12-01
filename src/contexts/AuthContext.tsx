import React, { createContext, useState, useEffect } from "react";
import type {
  AuthContextData,
  Member,
  LoginRequest,
  RegisterRequest,
} from "../interfaces/auth";
import { dataCache } from "../services/cache";
import { loginService, registerService } from "../services/authServices";
import { setCycleStartDay } from "../utils/format";

export const AuthContext = createContext<AuthContextData>(
  {} as AuthContextData,
);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Member | null>(() => {
    const storagedUser = localStorage.getItem("@Bills:user");
    const parsed: Member | null = storagedUser
      ? JSON.parse(storagedUser)
      : null;
    // Antes do MonthProvider montar, para o mês inicial já seguir a janela.
    setCycleStartDay(parsed?.cycleStartDay);
    return parsed;
  });

  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem("@Bills:token");
  });

  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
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

      if (credentials.password.length < 6) {
        throw new Error("A senha deve ter no mínimo 6 caracteres.");
      }

      const response = await loginService(credentials);

      setCycleStartDay(response.member.cycleStartDay);
      setUser(response.member);
      setToken(response.token);
    } catch (err: any) {
      setError(err.message);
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

      if (data.password.length < 6) {
        throw new Error("A senha deve ter pelo menos 6 caracteres.");
      }

      if (data.monthlyIncome < 0 || isNaN(data.monthlyIncome)) {
        throw new Error("Informe uma renda válida.");
      }

      const response = await registerService(data);

      setCycleStartDay(response.member.cycleStartDay);
      setUser(response.member);
      setToken(response.token);
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    dataCache.clear();
    setCycleStartDay(1);
    setUser(null);
    setToken(null);
    localStorage.removeItem("@Bills:token");
    localStorage.removeItem("@Bills:user");
  };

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
        logout,
        updateUser,
        clearError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
