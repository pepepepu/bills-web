import {
  ArrowCircleDown,
  HandArrowDown,
  HandCoins,
  Receipt,
  Repeat,
  ShoppingCart,
  type Icon,
} from "@phosphor-icons/react";

/** Subopções do botão "Novo": abrem a tela já com o formulário de criação. */
export const createOptions: {
  label: string;
  to: string;
  icon: Icon;
  color: string;
}[] = [
  {
    label: "Entrada",
    to: "/entradas",
    icon: ArrowCircleDown,
    color: "var(--badge-income)",
  },
  {
    label: "Conta",
    to: "/contas",
    icon: Receipt,
    color: "var(--badge-expense)",
  },
  {
    label: "Dívida",
    to: "/dividas",
    icon: HandCoins,
    color: "var(--badge-debt)",
  },
  {
    label: "Assinatura",
    to: "/assinaturas",
    icon: Repeat,
    color: "var(--badge-subscription)",
  },
  {
    label: "Compras",
    to: "/compras",
    icon: ShoppingCart,
    color: "var(--badge-supply)",
  },
  {
    label: "A receber",
    to: "/receber",
    icon: HandArrowDown,
    color: "var(--badge-receivable)",
  },
];
