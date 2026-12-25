import type { BankSlug } from "../config/banks";

export type { BankSlug };

export type InvoiceStatus = "open" | "closed" | "paid" | "overdue" | "covered";

export interface InvoiceDetails {
  cycleStart?: string;
  cycleEnd?: string;
  status?: InvoiceStatus;
  creditAvailable?: number;
  creditCarriedIn?: number;
  creditCarriedOut?: number;
  previousRemaining?: number;
}

export interface CreditCardRef {
  id: string;
  bank: BankSlug;
  dueDay: number;
  memberId: string;
}

export interface PaymentAllocation {
  billingMonth: string | null;
  amount: number;
}

export interface CreditCardPayment {
  id: string;
  creditCardId: string;
  amount: number;
  month: number;
  year: number;
  billingMonth: string;
  paidAt: string | null;
  note: string | null;
  createdAt: string;
  allocations?: PaymentAllocation[];
  credit?: number;
}

export interface CreditCardExpenseItem {
  id: string;
  title: string;
  amount: number;
  billingMonth: string;
  dueDate: string | null;
  status: string;
  isShared: boolean;
}

export interface CreditCardDebtItem {
  id: string;
  title: string;
  amount: number;
  type: string;
  status: string;
  targetMonth: string;
  dueDate: string | null;
  installmentNumber: number | null;
  installmentTotal: number | null;
}

export interface CreditCardSubscriptionItem {
  id: string;
  title: string;
  amount: number;
  type: string;
  billingDay: number;
  startMonth: string;
  endMonth: string | null;
  billingMonth?: string;
  chargeDate?: string;
  automatic?: boolean;
  markedPaid?: boolean;
}

export interface CreditCardSupplyItem {
  id: string;
  title: string;
  amount: number;
  category: string;
  billingMonth: string;
}

export interface CreditCard extends InvoiceDetails {
  id: string;
  memberId: string;
  bank: BankSlug;
  limit: number;
  initialUsedLimit: number;
  closingDay: number;
  dueDay: number;
  createdAt: string;
  updatedAt: string;
  billingMonth: string;
  dueDate: string;
  usedLimit: number;
  availableLimit: number;
  overLimit: number;
  monthlyInvoice: number;
  monthlyPaid: number;
  monthlyRemaining: number;
  monthlyCommitment: number;
  items: {
    expenses: CreditCardExpenseItem[];
    debts: CreditCardDebtItem[];
    subscriptions: CreditCardSubscriptionItem[];
    supplies?: CreditCardSupplyItem[];
  };
  nextInvoiceSupplies?: CreditCardSupplyItem[];
  payments: CreditCardPayment[];
}

export interface CreditCardInput {
  bank: BankSlug;
  limit: number;
  closingDay: number;
  dueDay: number;
  initialUsedLimit?: number;
}

export interface CreditCardPaymentInput {
  amount: number;
  month: number;
  year: number;
  paidAt?: string;
  note?: string;
}

export interface CreditCardSummaryItem extends InvoiceDetails {
  id: string;
  bank: BankSlug;
  dueDay: number;
  dueDate: string;
  limit: number;
  usedLimit: number;
  availableLimit: number;
  overLimit: number;
  monthlyInvoice: number;
  monthlyPaid: number;
  monthlyRemaining: number;
  monthlyCommitment: number;
}

export interface CreditCardAgendaItem {
  kind: "expense" | "debt" | "subscription" | "supply";
  id: string;
  title: string;
  amount: number;
  automatic?: boolean;
}

export interface CreditCardAgendaEntry {
  type: "credit_card_invoice";
  creditCardId: string;
  bank: BankSlug;
  date: string;
  status?: InvoiceStatus;
  invoice: number;
  paid: number;
  remaining: number;
  items: CreditCardAgendaItem[];
}

export interface CreditCardsSummary {
  billingMonth: string;
  totalCreditLimit: number;
  totalCreditUsed: number;
  totalCreditAvailable: number;
  totalMonthlyInvoice: number;
  totalMonthlyPaid: number;
  totalMonthlyRemaining: number;
  totalMonthlyCommitment: number;
  cardsSummary: CreditCardSummaryItem[];
  agenda: CreditCardAgendaEntry[];
  linkedItemIds: {
    expenses: string[];
    debts: string[];
    subscriptions: string[];
    supplies?: string[];
  };
}

export type PayableCard = Pick<
  CreditCard,
  "id" | "bank" | "limit" | "availableLimit" | "monthlyRemaining"
>;
