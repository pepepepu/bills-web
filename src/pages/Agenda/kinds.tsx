import { CreditCard, HandCoins, Receipt, Repeat } from "@phosphor-icons/react";

export const kindInfo = {
  expense: {
    label: "Conta",
    icon: <Receipt weight="fill" />,
    color: "var(--cat-expense)",
    to: "/contas",
  },
  debt: {
    label: "Dívida",
    icon: <HandCoins weight="fill" />,
    color: "var(--cat-debt)",
    to: "/dividas",
  },
  subscription: {
    label: "Assinatura",
    icon: <Repeat weight="fill" />,
    color: "var(--cat-subscription)",
    to: "/assinaturas",
  },
  card: {
    label: "Cartão",
    icon: <CreditCard weight="fill" />,
    color: "var(--cat-card)",
    to: "/cartoes",
  },
} as const;
