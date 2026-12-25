import { CreditCard, Money, Ticket } from "@phosphor-icons/react";
import type { SpendingPaymentMethod } from "../interfaces/spending";

export const PAYMENT_METHODS: {
  value: SpendingPaymentMethod;
  label: string;
  icon: React.ReactNode;
}[] = [
  { value: "cash", label: "Dinheiro", icon: <Money weight="fill" /> },
  {
    value: "voucher",
    label: "Vale alimentação",
    icon: <Ticket weight="fill" />,
  },
  { value: "card", label: "Cartão", icon: <CreditCard weight="fill" /> },
];

export const paymentMethodInfo = (method: SpendingPaymentMethod) =>
  PAYMENT_METHODS.find((m) => m.value === method) ?? PAYMENT_METHODS[0];
