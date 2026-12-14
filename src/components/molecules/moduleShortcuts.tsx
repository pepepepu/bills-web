import type { ReactNode } from "react";
import {
  ArrowCircleDown,
  CreditCard,
  HandArrowDown,
  HandCoins,
  Receipt,
  Repeat,
  ShoppingCart,
} from "@phosphor-icons/react";
import type { Tone } from "./ui";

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
  { to: "/compras", label: "Compras", icon: <ShoppingCart weight="fill" />, tone: "warning" },
  { to: "/assinaturas", label: "Assinaturas", icon: <Repeat weight="fill" />, tone: "teal" },
  { to: "/cartoes", label: "Cartões", icon: <CreditCard weight="fill" />, tone: "indigo" },
  { to: "/receber", label: "A receber", icon: <HandArrowDown weight="fill" />, tone: "purple" },
];
