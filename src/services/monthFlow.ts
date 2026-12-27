import { buildAgendaData, openAmount, type AgendaEntry } from "../pages/Agenda/data";
import type { CreditCardsSummary } from "../interfaces/creditCard";
import type {
  Debt,
  Expense,
  Income,
  MonthSubscription,
} from "../interfaces/finance";
import { sumIncomes } from "../utils/cashflow";
import { sumMoney } from "../utils/format";
import { ApiError, apiRequest } from "./api";

export interface MonthBalance {
  cash: number;
  cardLimit: number;
  total: number;
  outflow: {
    expenses: number;
    debts: number;
    subscriptions: number;
    spendings: number;
    invoices: number;
    total: number;
  };
  openInvoice: number;
  borrowedPayments: number;
  houseShare: number;
}

interface RawMonthFlow {
  month: string;
  expenses: Expense[];
  debts: Debt[];
  subscriptions: MonthSubscription[];
  cards: CreditCardsSummary | null;
  incomes: Income[];
  remaining: MonthBalance;
}

function buildMonthFlow(raw: RawMonthFlow) {
  const { entries } = buildAgendaData(
    raw.expenses,
    raw.debts,
    raw.subscriptions,
    raw.cards,
  );
  return {
    agenda: entries,
    incomeItems: raw.incomes,
    incomes: sumIncomes(raw.incomes),
    houseNet: sumIncomes(raw.incomes.filter((i) => i.isShared)).net,
    outflow: sumMoney([raw.remaining.outflow.total, raw.remaining.openInvoice]),
    balance: raw.remaining,
    toPay: sumMoney(entries.map((e: AgendaEntry) => openAmount(e))),
    cards: raw.cards,
  };
}

export type MonthFlow = ReturnType<typeof buildMonthFlow>;

export async function loadMonthFlows(months: string[]): Promise<MonthFlow[]> {
  const raw = await apiRequest<RawMonthFlow[]>("/month-flow", {
    query: { months: months.join(",") },
  });
  const byMonth = new Map(raw.map((r) => [r.month, r]));
  return months.map((month) => {
    const flow = byMonth.get(month);
    if (!flow) throw new ApiError("Resposta incompleta da API.", 500);
    return buildMonthFlow(flow);
  });
}

export async function loadMonthFlow(month: string): Promise<MonthFlow> {
  const [flow] = await loadMonthFlows([month]);
  return flow;
}
