import type { Settlement } from "../interfaces/settlement";
import { apiRequest } from "./api";

export const getSettlement = (month: string) =>
  apiRequest<Settlement>("/settlements", { query: { month } });
