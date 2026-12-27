import type {
  Settlement,
  SettlementPayment,
  SettlementPaymentInput,
} from "../interfaces/settlement";
import { apiRequest } from "./api";

export const getSettlement = (month: string) =>
  apiRequest<Settlement>("/settlements", { query: { month } });

export const createSettlement = (data: SettlementPaymentInput) =>
  apiRequest<SettlementPayment>("/settlements/payments", {
    method: "POST",
    body: data,
  });

export const cancelSettlement = (id: string) =>
  apiRequest<{ message: string }>(`/settlements/payments/${id}`, {
    method: "DELETE",
  });
