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
  gradient: string;
}[] = [
  {
    label: "Entrada",
    to: "/entradas",
    icon: ArrowCircleDown,
    gradient: "linear-gradient(145deg, #5BE07F 0%, #28B04E 100%)",
  },
  {
    label: "Conta",
    to: "/contas",
    icon: Receipt,
    gradient: "linear-gradient(145deg, #4DA3FF 0%, #0A6CF0 100%)",
  },
  {
    label: "Dívida",
    to: "/dividas",
    icon: HandCoins,
    gradient: "linear-gradient(145deg, #C77DFF 0%, #8E3FD1 100%)",
  },
  {
    label: "Assinatura",
    to: "/assinaturas",
    icon: Repeat,
    gradient: "linear-gradient(145deg, #5AD8EA 0%, #1E9BB3 100%)",
  },
  {
    label: "Compras",
    to: "/compras",
    icon: ShoppingCart,
    gradient: "linear-gradient(145deg, #FFB340 0%, #FF8A00 100%)",
  },
  {
    label: "A receber",
    to: "/receber",
    icon: HandArrowDown,
    gradient: "linear-gradient(145deg, #7D7AFF 0%, #5856D6 100%)",
  },
];
