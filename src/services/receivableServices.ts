import type {
  Receivable,
  ReceivableInput,
  ReceivableKind,
  ReceivableStatus,
} from "../interfaces/finance";
import { apiRequest } from "./api";

/** Só os valores a receber do usuário logado. */
export const listReceivables = (
  kind?: ReceivableKind,
  status?: ReceivableStatus,
) => apiRequest<Receivable[]>("/receivables", { query: { kind, status } });

export const getReceivable = (id: string) =>
  apiRequest<Receivable>(`/receivables/${id}`);

export const createReceivable = (data: ReceivableInput) =>
  apiRequest<Receivable>("/receivables", { method: "POST", body: data });

/** Valor, desconto, parcelas e 1º vencimento só mudam sem parcelas pagas. */
export const updateReceivable = (id: string, data: Partial<ReceivableInput>) =>
  apiRequest<Receivable>(`/receivables/${id}`, { method: "PUT", body: data });

/** Dá baixa na parcela ou estorna. */
export const toggleReceivableInstallment = (id: string, installmentId: string) =>
  apiRequest<Receivable>(
    `/receivables/${id}/installments/${installmentId}/toggle`,
    { method: "PATCH" },
  );

/** Quita todas as parcelas em aberto. */
export const payReceivable = (id: string) =>
  apiRequest<Receivable>(`/receivables/${id}/pay`, { method: "PATCH" });

export const deleteReceivable = (id: string) =>
  apiRequest<{ message: string }>(`/receivables/${id}`, { method: "DELETE" });
