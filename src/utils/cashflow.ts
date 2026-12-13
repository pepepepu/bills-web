import type { Income, Supply } from "../interfaces/finance";
import { toNumber } from "./format";

/** Totais de uma lista de entradas. Vales entram no bruto, não no líquido. */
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

/** Valor de uma compra: o gasto real ou, sem ele, o previsto. */
export const supplyCost = (s: Supply) =>
  toNumber(s.actualCost) || toNumber(s.estimatedCost);

/** Forma de pagamento (itens antigos não têm: contam como dinheiro). */
export const supplyMethod = (s: Supply) => s.paymentMethod ?? "cash";

/** Compras já feitas em dinheiro: contam como saída do mês. */
export const cashSuppliesTotal = (items: Supply[]) =>
  items
    .filter((s) => s.isPurchased && supplyMethod(s) === "cash")
    .reduce((acc, s) => acc + supplyCost(s), 0);

/** Compras já feitas no vale: saem do saldo de vales, nunca das saídas. */
export const voucherSuppliesTotal = (items: Supply[]) =>
  items
    .filter((s) => s.isPurchased && supplyMethod(s) === "voucher")
    .reduce((acc, s) => acc + supplyCost(s), 0);
