import type { CreditCardsSummary } from "../interfaces/creditCard";

export const creditCardChange = (
  draftId: string,
  originalId: string | null | undefined,
  editing: boolean,
) => {
  const next = draftId || null;
  if (editing && next === (originalId ?? null)) return {};
  if (!editing && !next) return {};
  return { creditCardId: next };
};

type LinkedKind = "expense" | "debt" | "subscription";

export const linkedChecker = (summary: CreditCardsSummary | null) => {
  const sets: Record<LinkedKind, Set<string>> = {
    expense: new Set(summary?.linkedItemIds.expenses ?? []),
    debt: new Set(summary?.linkedItemIds.debts ?? []),
    subscription: new Set(summary?.linkedItemIds.subscriptions ?? []),
  };
  return (kind: LinkedKind, item: { id: string; creditCardId?: string | null }) =>
    !!item.creditCardId && sets[kind].has(item.id);
};

export const isoDay = (iso: string | null | undefined) =>
  iso ? iso.slice(0, 10) : null;

export const monthParts = (month: string) => {
  const [year, m] = month.split("-").map(Number);
  return { year, month: m };
};
