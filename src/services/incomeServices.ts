import type {
  Income,
  IncomeInput,
  IncomeKind,
  IncomeScope,
} from "../interfaces/finance";
import { apiRequest } from "./api";

/**
 * Entradas do mês.
 * scope "mine": minhas pessoais · "house": da casa ·
 * "available": minhas pessoais + da casa · "all" (padrão): todas.
 */
export const listIncomes = (
  month?: string,
  scope?: IncomeScope,
  kind?: IncomeKind,
) => apiRequest<Income[]>("/incomes", { query: { month, scope, kind } });

export const createIncome = (data: IncomeInput) =>
  apiRequest<Income>("/incomes", { method: "POST", body: data });

export const updateIncome = (id: string, data: Partial<IncomeInput>) =>
  apiRequest<Income>(`/incomes/${id}`, { method: "PUT", body: data });

export const toggleIncome = (id: string) =>
  apiRequest<Income>(`/incomes/${id}/toggle`, { method: "PATCH" });

export const deleteIncome = (id: string) =>
  apiRequest<{ message: string }>(`/incomes/${id}`, { method: "DELETE" });

/** Copia salário e vales do usuário de um mês para outro. */
export const copyIncomes = (fromMonth: string, toMonth: string) =>
  apiRequest<{ copied: number }>("/incomes/copy", {
    method: "POST",
    body: { fromMonth, toMonth },
  });
