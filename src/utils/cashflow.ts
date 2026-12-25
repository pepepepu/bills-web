import type { Income } from "../interfaces/finance";
import type { Spending } from "../interfaces/spending";
import { sumMoney, toNumber } from "./format";

export const sumIncomes = (items: Income[]) => {
  const gross = items.reduce((acc, i) => acc + toNumber(i.amount), 0);
  const cash = items.filter((i) => i.kind !== "voucher");
  const net = cash.reduce((acc, i) => acc + toNumber(i.amount), 0);
  const received = cash
    .filter((i) => i.received)
    .reduce((acc, i) => acc + toNumber(i.amount), 0);
  const extra = items
    .filter((i) => i.kind === "extra")
    .reduce((acc, i) => acc + toNumber(i.amount), 0);
  return { gross, net, received, extra };
};

export type IncomeTotals = ReturnType<typeof sumIncomes>;

export const voucherBalance = (
  vouchers: Income[],
  spendings: Spending[],
  memberId: string,
) => {
  const paid = spendings.filter((s) => s.paymentMethod === "voucher");
  const owners = [...new Set([memberId, ...vouchers.map((v) => v.memberId)])];
  return sumMoney(
    owners.map((owner) => {
      const own = owner === memberId;
      const balance = sumMoney([
        ...vouchers.filter((v) => v.memberId === owner).map((v) => v.amount),
        ...paid
          .filter((s) => (s.paidByMemberId ?? memberId) === owner)
          .map((s) => -(s.amount ?? 0)),
      ]);
      return own ? balance : Math.max(0, balance);
    }),
  );
};
