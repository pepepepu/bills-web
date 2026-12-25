import { cashAmount, loadMonthFlows, projectedAmount } from "../../services/monthFlow";
import { currentMonth, shiftMonth } from "../../utils/format";

export interface MonthOverview {
  month: string;
  income: number;
  outflow: number;
  free: number;
  future: boolean;
  estimatedIncome: boolean;
  estimatedBills: boolean;
}

export async function loadOverview(
  before: number,
  after: number,
  baseSalary: number,
): Promise<MonthOverview[]> {
  const now = currentMonth();
  const months = Array.from({ length: before + after + 1 }, (_, i) =>
    shiftMonth(now, i - before),
  );

  const flows = await loadMonthFlows(months);
  const raw = months.map((month, i) => {
    const flow = flows[i];
    const amountOf = month > now ? projectedAmount : cashAmount;
    const sum = (kind: string) =>
      flow.agenda
        .filter((e) => e.kind === kind)
        .reduce((acc, e) => acc + amountOf(e), 0);
    return {
      month,
      personalNet: flow.incomes.net - flow.houseNet,
      houseNet: flow.houseNet,
      bills: sum("expense"),
      rest: sum("debt") + sum("subscription") + sum("card") + flow.cashSupplies,
    };
  });

  const currentBills = raw.find((r) => r.month === now)?.bills ?? 0;

  return raw.map((r) => {
    const future = r.month > now;
    const estimatedIncome = future && r.personalNet === 0 && baseSalary > 0;
    const estimatedBills = future && r.bills === 0 && currentBills > 0;
    const income = (estimatedIncome ? baseSalary : r.personalNet) + r.houseNet;
    const outflow = (estimatedBills ? currentBills : r.bills) + r.rest;
    return {
      month: r.month,
      income,
      outflow,
      free: income - outflow,
      future,
      estimatedIncome,
      estimatedBills,
    };
  });
}
