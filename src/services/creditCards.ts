import type {
  CreditCard,
  CreditCardInput,
  CreditCardPayment,
  CreditCardPaymentInput,
  CreditCardsSummary,
} from "../interfaces/creditCard";
import { apiRequest } from "./api";

const monthQuery = (month?: string) => {
  if (!month) return {};
  const [year, m] = month.split("-");
  return { month: String(Number(m)), year };
};

export const listCreditCards = (month?: string) =>
  apiRequest<CreditCard[]>("/credit-cards", { query: monthQuery(month) });

export const getCreditCardsSummary = (month?: string) =>
  apiRequest<CreditCardsSummary>("/credit-cards/summary", {
    query: monthQuery(month),
  });

export const getCreditCard = (id: string, month?: string) =>
  apiRequest<CreditCard>(`/credit-cards/${id}`, { query: monthQuery(month) });

export const createCreditCard = (data: CreditCardInput) =>
  apiRequest<CreditCard>("/credit-cards", { method: "POST", body: data });

export const updateCreditCard = (id: string, data: Partial<CreditCardInput>) =>
  apiRequest<CreditCard>(`/credit-cards/${id}`, { method: "PUT", body: data });

export const deleteCreditCard = (id: string) =>
  apiRequest<{ message: string }>(`/credit-cards/${id}`, { method: "DELETE" });

export const payCreditCard = (id: string, data: CreditCardPaymentInput) =>
  apiRequest<{ payment: CreditCardPayment; card: CreditCard }>(
    `/credit-cards/${id}/payments`,
    { method: "POST", body: data },
  );

export const deleteCreditCardPayment = (id: string, paymentId: string) =>
  apiRequest<{ message: string; card: CreditCard }>(
    `/credit-cards/${id}/payments/${paymentId}`,
    { method: "DELETE" },
  );

export const loadCreditCardsSummary = (month: string) =>
  getCreditCardsSummary(month).catch(() => null);
