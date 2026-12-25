import {
  buildAgendaData,
  loadAgendaData,
  openAmount,
  type AgendaEntry,
} from "../pages/Agenda";
import type { CreditCardsSummary } from "../interfaces/creditCard";
import type {
  Debt,
  Expense,
  Income,
  MonthSubscription,
  Supply,
} from "../interfaces/finance";
import { cashSuppliesTotal, sumIncomes } from "../utils/cashflow";
import { ApiError, apiRequest } from "./api";
import { listIncomes } from "./incomeServices";
import { listSupplies } from "./supplyServices";

interface RawMonthFlow {
  month: string;
  expenses: Expense[];
  debts: Debt[];
  subscriptions: MonthSubscription[];
  cards: CreditCardsSummary | null;
  incomes: Income[];
  supplies: Supply[];
  remaining?: MonthBalance;
}

export interface MonthBalance {
  cash: number;
  cardLimit: number;
  total: number;
}

export const cashAmount = (e: AgendaEntry) =>
  e.kind === "card" ? (e.paidAmount ?? 0) : e.amount;

export const projectedAmount = (e: AgendaEntry) =>
  e.kind === "card" ? cashAmount(e) + openAmount(e) : e.amount;

type AgendaData = Awaited<ReturnType<typeof loadAgendaData>>;

function buildMonthFlow(
  { entries: agenda, cards }: AgendaData,
  incomes: Income[],
  supplies: Supply[],
  balance?: MonthBalance,
) {
  const totals = sumIncomes(incomes);
  const houseNet = sumIncomes(incomes.filter((i) => i.isShared)).net;
  const cashSupplies = cashSuppliesTotal(supplies);
  const outflow =
    agenda.reduce((acc, e) => acc + cashAmount(e), 0) + cashSupplies;
  const remaining = totals.net - outflow;
  const cardLimit = cards?.totalCreditAvailable ?? 0;
  return {
    agenda,
    incomes: totals,
    houseNet,
    supplies,
    cashSupplies,
    outflow,
    remaining,
    balance: balance ?? {
      cash: remaining,
      cardLimit,
      total: remaining + cardLimit,
    },
    toPay: agenda.reduce((acc, e) => acc + openAmount(e), 0),
    cards,
  };
}

export type MonthFlow = ReturnType<typeof buildMonthFlow>;

async function loadMonthFlowLegacy(month: string): Promise<MonthFlow> {
  const [agenda, incomes, supplies] = await Promise.all([
    loadAgendaData(month),
    listIncomes(month, "available"),
    listSupplies(month),
  ]);
  return buildMonthFlow(agenda, incomes, supplies);
}

export async function loadMonthFlows(months: string[]): Promise<MonthFlow[]> {
  let raw: RawMonthFlow[];
  try {
    raw = await apiRequest<RawMonthFlow[]>("/month-flow", {
      query: { months: months.join(",") },
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return Promise.all(months.map(loadMonthFlowLegacy));
    }
    throw error;
  }
  const byMonth = new Map(raw.map((r) => [r.month, r]));
  return months.map((month) => {
    const r = byMonth.get(month);
    if (!r) throw new ApiError("Resposta incompleta da API.", 500);
    return buildMonthFlow(
      buildAgendaData(r.expenses, r.debts, r.subscriptions, r.cards),
      r.incomes,
      r.supplies,
      r.remaining,
    );
  });
}

export async function loadMonthFlow(month: string): Promise<MonthFlow> {
  const [flow] = await loadMonthFlows([month]);
  return flow;
}
