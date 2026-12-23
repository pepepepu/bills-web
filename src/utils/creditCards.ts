import type { CreditCard, CreditCardsSummary } from "../interfaces/creditCard";
import { formatBRL } from "./format";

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

export const cardLimitError = (
  cards: Pick<CreditCard, "id" | "limit" | "usedLimit">[],
  cardId: string,
  amount: number,
  previous?: { cardId: string | null; amount: number; counted: boolean },
) => {
  const card = cards.find((c) => c.id === cardId);
  if (!card) return undefined;
  const sameCard = previous?.cardId === cardId;
  if (previous && sameCard && amount <= previous.amount) return undefined;
  const freed = previous && sameCard && previous.counted ? previous.amount : 0;
  const available = Math.max(
    0,
    Math.round((card.limit - card.usedLimit + freed) * 100) / 100,
  );
  return Math.round(amount * 100) / 100 > available
    ? `Limite insuficiente: ${formatBRL(available)} disponível.`
    : undefined;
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
