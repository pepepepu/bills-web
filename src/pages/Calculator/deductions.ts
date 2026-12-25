import type { Spending } from "../../interfaces/spending";
import type { MonthFlow } from "../../services/monthFlow";
import { sumMoney } from "../../utils/format";

export type DeductionGroup =
  "expense" | "debt" | "subscription" | "spending" | "card";

interface Item {
  id: string;
  label: string;
  amount: number;
  group: DeductionGroup;
  isShared: boolean;
}

export const monthDeductions = (
  { agenda, balance }: Pick<MonthFlow, "agenda" | "balance">,
  spendings: Spending[],
) => {
  const items: Item[] = [
    ...agenda
      .filter((e) => !e.onCard)
      .map((e) => ({
        id: e.id,
        label: e.title,
        amount: e.amount,
        group: e.kind,
        isShared: !!e.isShared,
      })),
    ...spendings.map((s) => ({
      id: s.id,
      label: s.description,
      amount: s.amount ?? 0,
      group: "spending" as const,
      isShared: s.isShared,
    })),
  ];
  const totals: Record<DeductionGroup, number | null> = {
    expense: balance.outflow.expenses,
    debt: balance.outflow.debts,
    subscription: balance.outflow.subscriptions,
    spending: balance.outflow.spendings,
    card: null,
  };
  const deductions = items.map(({ amount, isShared, ...item }) => ({
    ...item,
    isShared,
    value: isShared ? sumMoney([amount * balance.houseShare]) : amount,
  }));

  for (const [group, total] of Object.entries(totals)) {
    if (total === null) continue;
    const members = deductions.filter((d) => d.group === group);
    const last = members.filter((d) => d.isShared).at(-1);
    if (!last) continue;
    const rounding = sumMoney([total, ...members.map((d) => -d.value)]);
    if (Math.abs(rounding) <= members.length / 100) {
      last.value = sumMoney([last.value, rounding]);
    }
  }

  return deductions.map(({ id, label, value, group }) => ({
    id,
    label,
    value,
    group,
  }));
};
