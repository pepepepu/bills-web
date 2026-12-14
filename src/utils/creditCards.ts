import type { CreditCardsSummary } from "../interfaces/creditCard";

const luminance = (hex: string) => {
  const n = parseInt(hex.replace("#", ""), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export const contrastInk = (hex: string) =>
  luminance(hex) > 0.45 ? "#121211" : "#FFFFFF";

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
