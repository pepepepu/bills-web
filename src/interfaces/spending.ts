import type { CreditCardRef, InvoiceStatus } from "./creditCard";
import type { SupplyPaymentMethod } from "./finance";

export type SpendingPaymentMethod = SupplyPaymentMethod;

export interface Spending {
  id: string;
  description: string;
  amount: number | null;
  suggestedAmount: number | null;
  spentAt: string | null;
  spendingCategory: string;
  isShared: boolean;
  isPurchased: boolean;
  paymentMethod: SpendingPaymentMethod;
  creditCardId: string | null;
  creditCard: CreditCardRef | null;
  paidByMemberId: string | null;
  paidByMember: { id: string; name: string } | null;
  needsDateReview: boolean;
  billingMonth: string;
}

export interface SpendingInput {
  description: string;
  amount: number;
  spentAt: string;
  spendingCategory: string;
  isShared: boolean;
  paymentMethod: SpendingPaymentMethod;
  creditCardId?: string | null;
  paidByMemberId?: string | null;
}

export type SpendingUpdate = Partial<SpendingInput> & { confirmDate?: true };

export interface CardLimitDetails {
  limit: number;
  usedLimit: number;
  overLimit: number;
}

export interface InvoiceChangeDetails {
  billingMonth: string;
  dueDate: string;
  previousStatus: InvoiceStatus;
  status: InvoiceStatus;
  difference: number;
  previousTotal: number;
  total: number;
  remaining: number;
  previousCredit: number;
  credit: number;
}

export type InvoiceWarningCode =
  | "INVOICE_CLOSED"
  | "INVOICE_PAID"
  | "INVOICE_OVERDUE";

export type SpendingWarning = {
  message: string;
  creditCardId: string;
} & (
  | { code: "CARD_LIMIT_EXCEEDED"; details: CardLimitDetails | null }
  | { code: InvoiceWarningCode; details: InvoiceChangeDetails | null }
);

export type SavedSpending = Spending & { warnings: SpendingWarning[] };

export interface DeletedSpending {
  message: string;
  warnings: SpendingWarning[];
}

export interface SpendingFilters {
  month?: string;
  category?: string;
  paymentMethod?: SpendingPaymentMethod;
  creditCardId?: string;
  scope?: "all" | "house" | "mine";
  needsDateReview?: boolean;
}
