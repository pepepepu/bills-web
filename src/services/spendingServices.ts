import type {
  DeletedSpending,
  SavedSpending,
  Spending,
  SpendingFilters,
  SpendingInput,
  SpendingUpdate,
} from "../interfaces/spending";
import { apiRequest } from "./api";

export const listSpendings = ({
  needsDateReview,
  ...filters
}: SpendingFilters = {}) =>
  apiRequest<Spending[]>("/spendings", {
    query: {
      ...filters,
      needsDateReview:
        needsDateReview === undefined ? undefined : String(needsDateReview),
    },
  });

export const listSpendingCategories = () =>
  apiRequest<string[]>("/spendings/categories");

export const getSpending = (id: string) =>
  apiRequest<Spending>(`/spendings/${id}`);

export const createSpending = (data: SpendingInput) =>
  apiRequest<SavedSpending>("/spendings", { method: "POST", body: data });

export const updateSpending = (id: string, data: SpendingUpdate) =>
  apiRequest<SavedSpending>(`/spendings/${id}`, { method: "PUT", body: data });

export const deleteSpending = (id: string) =>
  apiRequest<DeletedSpending>(`/spendings/${id}`, { method: "DELETE" });

export const listPendingSpendings = () =>
  apiRequest<Spending[]>("/spendings/legacy-pending");

export const convertSpending = (id: string, data: SpendingInput) =>
  apiRequest<SavedSpending>(`/spendings/legacy-pending/${id}/convert`, {
    method: "POST",
    body: data,
  });
