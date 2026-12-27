import type { ReactNode } from "react";
import {
  ArrowCircleDown,
  CreditCard,
  HandArrowDown,
  HandCoins,
  Receipt,
  Repeat,
  Scales,
  ShoppingBag,
} from "@phosphor-icons/react";
import type { Tone } from "./uiStyles";

export interface ModuleShortcut {
  to: string;
  label: string;
  icon: ReactNode;
  tone: Tone;
}

export const MODULE_SHORTCUTS: ModuleShortcut[] = [
  { to: "/entradas", label: "Entradas", icon: <ArrowCircleDown weight="fill" />, tone: "success" },
  { to: "/contas", label: "Contas", icon: <Receipt weight="fill" />, tone: "info" },
  { to: "/dividas", label: "Dívidas", icon: <HandCoins weight="fill" />, tone: "danger" },
  { to: "/gastos", label: "Gastos", icon: <ShoppingBag weight="fill" />, tone: "warning" },
  { to: "/assinaturas", label: "Assinaturas", icon: <Repeat weight="fill" />, tone: "teal" },
  { to: "/cartoes", label: "Cartões", icon: <CreditCard weight="fill" />, tone: "indigo" },
  { to: "/rateio", label: "Rateio", icon: <Scales weight="fill" />, tone: "primary" },
  { to: "/receber", label: "A receber", icon: <HandArrowDown weight="fill" />, tone: "purple" },
];
