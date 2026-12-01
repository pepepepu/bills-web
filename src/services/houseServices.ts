import type { HouseMember, SettlementReport } from "../interfaces/finance";
import { apiRequest } from "./api";

export const listMembers = () => apiRequest<HouseMember[]>("/members");

export const getSettlement = (month: string) =>
  apiRequest<SettlementReport>("/settlement", { query: { month } });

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
}) =>
  apiRequest<HouseMember & { houseId: string }>("/members/me", {
    method: "PUT",
    body: data,
  });

/** Manda um lembrete de teste para o e-mail do usuário logado. */
export const sendTestEmail = () =>
  apiRequest<{ sent: boolean; to: string }>("/notifications/test", {
    method: "POST",
  });
