import type { Tone } from "../components";
import type {
  CreditCard,
  InvoiceDetails,
  InvoiceStatus,
} from "../interfaces/creditCard";
import type { MonthSubscription } from "../interfaces/finance";
import {
  localDay,
  monthOfDay,
  periodLabel,
  shortDate,
  todayISODate,
} from "./format";

const statusInfo: Record<InvoiceStatus, { label: string; tone: Tone }> = {
  open: { label: "Aberta", tone: "neutral" },
  closed: { label: "Fechada", tone: "warning" },
  paid: { label: "Paga", tone: "success" },
  covered: { label: "Coberta", tone: "success" },
  overdue: { label: "Vencida", tone: "danger" },
};

export const invoiceStatusInfo = (status: InvoiceStatus | null | undefined) =>
  status ? (statusInfo[status] ?? null) : null;

export const invoicePeriod = (invoice: InvoiceDetails | null | undefined) =>
  periodLabel(invoice?.cycleStart, invoice?.cycleEnd);

export const creditUsed = (card: CreditCard) =>
  Math.min(card.creditCarriedIn ?? 0, card.monthlyInvoice);

export const paidToPrevious = (card: CreditCard) => {
  const cents = card.payments
    .flatMap((p) => p.allocations ?? [])
    .filter((a) => a.billingMonth === null || a.billingMonth < card.billingMonth)
    .reduce((total, a) => total + Math.round(a.amount * 100), 0);
  return cents / 100;
};

export const subscriptionCharge = (
  subscription: MonthSubscription,
  cards: Pick<CreditCard, "id" | "createdAt">[],
) => {
  if (!subscription.automatic) return null;
  const day = subscription.dueDate.slice(0, 10);
  const card = cards.find((c) => c.id === subscription.creditCardId);
  const beforeCard = !!card && day < localDay(card.createdAt);
  if (beforeCard) {
    return { manual: false, label: "Anterior ao cadastro do cartão" };
  }
  const linkedAt = subscription.cardLinkedAt ?? subscription.createdAt;
  const beforeSubscription =
    !!card &&
    !!linkedAt &&
    subscription.billingMonth < monthOfDay(localDay(linkedAt));
  if (beforeSubscription) {
    return {
      manual: true,
      label: subscription.paid ? "Incluída na fatura" : "Fora da fatura",
    };
  }
  return {
    manual: false,
    label:
      day <= todayISODate()
        ? "Cobrada no cartão"
        : `Prevista em ${shortDate(day)}`,
  };
};
