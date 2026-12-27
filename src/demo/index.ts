import { SPENDING_CATEGORIES } from "../config/spendingCategories";
import { currentMonth } from "../utils/format";
import {
  cardsSummary,
  creditCard,
  debts,
  expenses,
  incomes,
  members,
  monthFlow,
  monthIncome,
  receivables,
  settlement,
  spendings,
  statement,
  subscriptions,
} from "./data";

type Query = Record<string, string | undefined>;

const cardMonth = ({ year, month }: Query) =>
  year && month ? `${year}-${month.padStart(2, "0")}` : currentMonth();

const matches = (value: unknown, filter: string | undefined) =>
  !filter || String(value) === filter;

const listSpendings = (query: Query) =>
  spendings(query.month ?? currentMonth()).filter(
    (spending) =>
      matches(spending.spendingCategory, query.category) &&
      matches(spending.paymentMethod, query.paymentMethod) &&
      matches(spending.creditCardId, query.creditCardId) &&
      matches(spending.needsDateReview, query.needsDateReview) &&
      (query.scope === "house"
        ? spending.isShared
        : query.scope !== "mine" || !spending.isShared),
  );

const lists: Record<string, (query: Query) => unknown> = {
  "/members": members,
  "/members/me/income": ({ month = currentMonth() }) => monthIncome(month),
  "/month-flow": ({ months = "" }) =>
    months.split(",").filter(Boolean).map(monthFlow),
  "/expenses": ({ month = currentMonth(), frequency }) =>
    expenses(month).filter((expense) => matches(expense.frequency, frequency)),
  "/debts": ({ month = currentMonth(), type }) =>
    debts(month).filter((debt) => matches(debt.type, type)),
  "/subscriptions": ({ month = currentMonth() }) => subscriptions(month),
  "/incomes": ({ month = currentMonth(), scope, kind }) =>
    scope === "house"
      ? []
      : incomes(month).filter((income) => matches(income.kind, kind)),
  "/receivables": ({ kind, status }) =>
    receivables().filter(
      (receivable) =>
        matches(receivable.kind, kind) && matches(receivable.status, status),
    ),
  "/settlements": ({ month = currentMonth() }) => settlement(month),
  "/spendings": listSpendings,
  "/spendings/categories": () => [...SPENDING_CATEGORIES],
  "/spendings/legacy-pending": () => [],
  "/credit-cards": (query) =>
    query.archived === "true" ? [] : [creditCard(cardMonth(query))],
  "/credit-cards/summary": (query) => cardsSummary(cardMonth(query)),
};

export function demoResponse(path: string, query: Query = {}): unknown {
  const list = lists[path];
  if (list) return list(query);
  const invoiceMonth = path.match(
    /^\/credit-cards\/[^/]+\/invoices\/([^/]+)\/statement$/,
  );
  if (invoiceMonth) return statement(invoiceMonth[1]);
  if (path.startsWith("/credit-cards/")) return creditCard(cardMonth(query));
  return undefined;
}
