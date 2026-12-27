import type { HouseMember, MonthIncome } from "../interfaces/finance";
import { apiRequest } from "./api";

export const listMembers = () => apiRequest<HouseMember[]>("/members");

export const updateMe = (data: {
  name?: string;
  monthlyIncome?: number;
  pixKey?: string | null;
  cycleStartDay?: number;
  /** Trocar o e-mail exige a senha atual. */
  email?: string;
  currentPassword?: string;
  emailNotifications?: boolean;
  notifyDaysBefore?: number;
  notifyOverdue?: boolean;
  themePreference?: "light" | "dark" | "system";
  sellerMode?: boolean;
}) =>
  apiRequest<HouseMember & { houseId: string; incomeFrom?: string }>("/members/me", {
    method: "PUT",
    body: data,
  });

export const getMonthIncome = (month: string) =>
  apiRequest<MonthIncome>("/members/me/income", { query: { month } });

export const informPastIncome = (month: string, amount: number) =>
  apiRequest<MonthIncome>("/members/me/income", {
    method: "PUT",
    body: { month, amount },
  });

export const updateResidence = (
  id: string,
  data: { joinedMonth: string | null; leftMonth: string | null },
) =>
  apiRequest<Pick<HouseMember, "id" | "joinedMonth" | "leftMonth">>(
    `/members/${id}/residence`,
    { method: "PUT", body: data },
  );

/** Manda um lembrete de teste para o e-mail do usuário logado. */
export const sendTestEmail = () =>
  apiRequest<{ sent: boolean; to: string }>("/notifications/test", {
    method: "POST",
  });
