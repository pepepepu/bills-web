import { getBank, type BankSlug } from "../../config/banks";
import type {
  CreditCardsSummary,
  InvoiceStatus,
} from "../../interfaces/creditCard";
import type {
  Debt,
  Expense,
  MonthSubscription,
} from "../../interfaces/finance";
import { loadCreditCardsSummary } from "../../services/creditCards";
import { listDebts } from "../../services/debtServices";
import { listExpenses } from "../../services/expenseServices";
import { listSubscriptions } from "../../services/subscriptionServices";
import { isoDay, linkedChecker } from "../../utils/creditCards";
import { debtInstallment, toNumber } from "../../utils/format";
import { invoicePeriod } from "../../utils/invoice";
import { isDebtActive, isDebtPaid, isExpensePaid } from "../../utils/status";
import { kindInfo } from "./kinds";

export interface AgendaEntry {
  id: string;
  kind: "expense" | "debt" | "subscription" | "card";
  title: string;
  amount: number;
  day: string | null;
  paid: boolean;
  postponed: boolean;
  paidAmount?: number;
  remaining?: number;
  status?: InvoiceStatus;
  period?: string;
  onCard?: boolean;
  bank?: BankSlug;
  creditCardId?: string;
  itemCount?: number;
  isShared?: boolean;
}

export const openAmount = (e: AgendaEntry) =>
  e.paid ? 0 : (e.remaining ?? e.amount);

export async function loadAgendaData(month: string) {
  const [expenses, debts, subscriptions, cards] = await Promise.all([
    listExpenses(month),
    listDebts(month),
    listSubscriptions(month),
    loadCreditCardsSummary(month),
  ]);
  return buildAgendaData(expenses, debts, subscriptions, cards);
}

export function buildAgendaData(
  expenses: Expense[],
  debts: Debt[],
  subscriptions: MonthSubscription[],
  cards: CreditCardsSummary | null,
) {
  const linked = linkedChecker(cards);
  const entries: AgendaEntry[] = [
    ...expenses
      .filter((e) => !linked("expense", e))
      .map((e) => ({
        id: e.id,
        kind: "expense" as const,
        title: e.title,
        amount: toNumber(e.amount),
        day: e.dueDate ? e.dueDate.slice(0, 10) : null,
        paid: isExpensePaid(e),
        postponed: false,
        isShared: e.isShared,
      })),
    ...debts
      .filter((d) => isDebtActive(d) && !linked("debt", d))
      .map((d) => ({
        id: d.id,
        kind: "debt" as const,
        title: debtInstallment(d).name,
        amount: toNumber(d.amount),
        day: d.dueDate ? d.dueDate.slice(0, 10) : null,
        paid: isDebtPaid(d),
        postponed: d.status === "postponed",
        isShared: d.type === "family",
      })),
    ...subscriptions
      .filter((s) => !linked("subscription", s))
      .map((s) => ({
        id: s.id,
        kind: "subscription" as const,
        title: s.title,
        amount: toNumber(s.amount),
        day: s.dueDate.slice(0, 10),
        paid: s.paid || !!s.automatic,
        postponed: false,
        onCard: !!s.automatic,
        isShared: s.type === "family",
      })),
    ...(cards?.agenda ?? []).map((c) => {
      const remaining = toNumber(c.remaining);
      const card = cards?.cardsSummary.find((s) => s.id === c.creditCardId);
      return {
        id: `card-${c.creditCardId}`,
        kind: "card" as const,
        title: `Fatura ${getBank(c.bank).name}`,
        amount: toNumber(c.invoice),
        paidAmount: toNumber(c.paid),
        remaining,
        status: c.status ?? card?.status,
        period: invoicePeriod(card),
        day: isoDay(c.date),
        paid: remaining <= 0,
        postponed: false,
        bank: c.bank,
        creditCardId: c.creditCardId,
        itemCount: c.items.length,
      };
    }),
  ];
  return { entries, cards };
}

export const entryPath = (e: AgendaEntry) =>
  e.kind === "card" && e.creditCardId
    ? `/cartoes?cartao=${e.creditCardId}`
    : kindInfo[e.kind].to;

export const itemsLabel = (count: number) =>
  `${count} ${count === 1 ? "item" : "itens"}`;

export const entryMeta = (e: AgendaEntry) => {
  if (e.kind !== "card") return [];
  return [e.period, e.itemCount ? itemsLabel(e.itemCount) : ""].filter(
    (part): part is string => !!part,
  );
};

export const groupByDay = (entries: AgendaEntry[]) => {
  const byDay = new Map<string, AgendaEntry[]>();
  entries.forEach((e) => {
    const key = e.day ?? "sem-data";
    byDay.set(key, [...(byDay.get(key) ?? []), e]);
  });
  return byDay;
};
