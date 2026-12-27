import { createContext } from "react";
import type { AuthContextData } from "../interfaces/auth";

export const AuthContext = createContext<AuthContextData>(
  {} as AuthContextData,
);
