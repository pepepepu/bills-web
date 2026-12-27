import {
  ArrowCircleDown,
  CreditCard,
  HandArrowDown,
  HandCoins,
  Receipt,
  Repeat,
  ShoppingBag,
  type Icon,
} from "@phosphor-icons/react";
import type { Tone } from "./uiStyles";

export const createOptions: {
  label: string;
  to: string;
  icon: Icon;
  tone: Tone;
}[] = [
  {
    label: "Entrada",
    to: "/entradas",
    icon: ArrowCircleDown,
    tone: "success",
  },
  {
    label: "Conta",
    to: "/contas",
    icon: Receipt,
    tone: "info",
  },
  {
    label: "Dívida",
    to: "/dividas",
    icon: HandCoins,
    tone: "danger",
  },
  {
    label: "Assinatura",
    to: "/assinaturas",
    icon: Repeat,
    tone: "teal",
  },
  {
    label: "Cartão",
    to: "/cartoes",
    icon: CreditCard,
    tone: "indigo",
  },
  {
    label: "Gasto",
    to: "/gastos",
    icon: ShoppingBag,
    tone: "warning",
  },
  {
    label: "A receber",
    to: "/receber",
    icon: HandArrowDown,
    tone: "purple",
  },
];
