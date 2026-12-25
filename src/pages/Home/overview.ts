import { loadMonthFlows } from "../../services/monthFlow";
import { currentMonth, shiftMonth, sumMoney } from "../../utils/format";

export interface MonthOverview {
  month: string;
  income: number;
  outflow: number;
  free: number;
  future: boolean;
  estimatedIncome: boolean;
  estimatedBills: boolean;
}

export interface Overview {
  months: MonthOverview[];
  cardsMissing: boolean;
}

export async function loadOverview(
  before: number,
  after: number,
  baseSalary: number,
): Promise<Overview> {
  const now = currentMonth();
  const months = Array.from({ length: before + after + 1 }, (_, i) =>
    shiftMonth(now, i - before),
  );

  const flows = await loadMonthFlows(months);
  const raw = months.map((month, i) => {
    const flow = flows[i];
    const bills = flow.balance.outflow.expenses;
    return {
      month,
      personalNet: flow.incomes.net - flow.houseNet,
      houseNet: flow.houseNet,
      bills,
      rest: sumMoney([flow.outflow, -bills]),
    };
  });

  const currentBills = raw.find((r) => r.month === now)?.bills ?? 0;

  const overview = raw.map((r) => {
    const future = r.month > now;
    const estimatedIncome = future && r.personalNet === 0 && baseSalary > 0;
    const estimatedBills = future && r.bills === 0 && currentBills > 0;
    const income = sumMoney([
      estimatedIncome ? baseSalary : r.personalNet,
      r.houseNet,
    ]);
    const outflow = sumMoney([
      estimatedBills ? currentBills : r.bills,
      r.rest,
    ]);
    return {
      month: r.month,
      income,
      outflow,
      free: sumMoney([income, -outflow]),
      future,
      estimatedIncome,
      estimatedBills,
    };
  });
  return {
    months: overview,
    cardsMissing: flows.some((flow) => flow.cards === null),
  };
}
