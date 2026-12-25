import type { BankSlug } from "../config/banks";

export type { BankSlug };

export type InvoiceStatus = "open" | "closed" | "paid" | "overdue" | "covered";

export type PaymentExcess = "credit" | "settle";

export interface InvoiceDetails {
  cycleStart?: string;
  cycleEnd?: string;
  status?: InvoiceStatus;
  creditAvailable?: number;
  creditCarriedIn?: number;
  creditCarriedOut?: number;
  previousRemaining?: number;
  excessDefault?: PaymentExcess;
  openInvoice?: OpenInvoice;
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

export type PaymentSource = "own_money" | "borrowed";

export interface LinkedDebt {
  id: string;
  title: string;
  creditorName: string | null;
  dueDate: string | null;
  status: string;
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
  source?: PaymentSource;
  linkedDebtId?: string | null;
  linkedDebt?: LinkedDebt | null;
  allocations?: PaymentAllocation[];
  credit?: number;
  unlisted?: number;
}

export interface CreditPayment {
  id: string;
  billingMonth: string;
  paidAt: string;
  amount: number;
  credit: number;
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
  spendingCategory: string;
  spentAt: string | null;
  billingMonth: string;
}

export interface InvoiceItems {
  expenses: CreditCardExpenseItem[];
  debts: CreditCardDebtItem[];
  subscriptions: CreditCardSubscriptionItem[];
  supplies: CreditCardSupplyItem[];
}

export interface OpenInvoice {
  billingMonth: string;
  cycleStart: string;
  cycleEnd: string;
  dueDate: string;
  status: InvoiceStatus;
  total: number;
  paid: number;
  remaining: number;
  creditCarriedIn: number;
  excessDefault: PaymentExcess;
  items: InvoiceItems;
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
  unlistedAmount?: number;
  creditPayments?: CreditPayment[];
  items: InvoiceItems;
  payments: CreditCardPayment[];
  isArchived?: boolean;
  archivedAt?: string | null;
  hasHistory?: boolean;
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
  source: PaymentSource;
  excess?: PaymentExcess;
  loan?: {
    creditorName: string;
    description?: string;
    dueDate: string;
    creditorPixKey?: string;
  };
  idempotencyKey: string;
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

export type StatementTermKey =
  | "previousBalance"
  | "charges"
  | "coveredByInitialLimit"
  | "creditCarriedIn"
  | "payments"
  | "laterPayments";

interface StatementItem {
  id: string;
  description: string;
  amountCents: number;
}

interface StatementGroup<T> {
  totalCents: number;
  items: T[];
}

export interface InvoiceStatementData {
  creditCardId: string;
  bank: BankSlug;
  isArchived: boolean;
  billingMonth: string;
  period: { cycleStart: string; cycleEnd: string };
  dueDate: string;
  status: InvoiceStatus;
  groups: {
    spendings: StatementGroup<
      StatementItem & { category: string; spentAt: string | null }
    >;
    subscriptions: StatementGroup<
      StatementItem & { chargeDate: string; automatic: boolean }
    >;
    expenses: StatementGroup<
      StatementItem & { dueDate: string | null; isShared: boolean }
    >;
    debts: StatementGroup<
      StatementItem & {
        dueDate: string | null;
        installmentNumber: number | null;
        installmentTotal: number | null;
      }
    >;
    payments: StatementGroup<{
      id: string;
      paidAt: string | null;
      source: PaymentSource;
      note: string | null;
      linkedDebt: LinkedDebt | null;
      amountCents: number;
    }>;
  };
  summary: {
    totalCents: number;
    unlistedCents?: number;
    previousBalanceCents: number;
    coveredByInitialLimitCents: number;
    creditCarriedInCents: number;
    paymentsCents: number;
    laterPaymentsCents: number;
    remainingCents: number;
    previousRemainingCents: number;
    creditCarriedOutCents: number;
    result: { kind: "credit" | "remaining" | "settled"; cents: number };
    equation: string;
    terms: { key: StatementTermKey; sign: 1 | -1; cents: number }[];
  };
}

export type PayableCard = Pick<
  CreditCard,
  | "id"
  | "bank"
  | "limit"
  | "availableLimit"
  | "monthlyRemaining"
  | "dueDate"
  | "previousRemaining"
  | "excessDefault"
  | "openInvoice"
>;
