import {
  Basket,
  BeerBottle,
  Bread,
  Broom,
  Carrot,
  Drop,
  FirstAidKit,
  Cow,
  House,
  Package,
  PawPrint,
} from "@phosphor-icons/react";

export const SUPPLY_CATEGORIES = [
  "Mercado",
  "Feira",
  "Açougue",
  "Padaria",
  "Bebidas",
  "Limpeza",
  "Higiene",
  "Farmácia",
  "Pets",
  "Casa",
  "Outros",
];

const icons: Record<string, React.ReactNode> = {
  Mercado: <Basket weight="fill" />,
  Feira: <Carrot weight="fill" />,
  Açougue: <Cow weight="fill" />,
  Padaria: <Bread weight="fill" />,
  Bebidas: <BeerBottle weight="fill" />,
  Limpeza: <Broom weight="fill" />,
  Higiene: <Drop weight="fill" />,
  Farmácia: <FirstAidKit weight="fill" />,
  Pets: <PawPrint weight="fill" />,
  Casa: <House weight="fill" />,
};

export const supplyCategoryOptions = (current: string) =>
  (SUPPLY_CATEGORIES.includes(current)
    ? SUPPLY_CATEGORIES
    : [...SUPPLY_CATEGORIES, current]
  ).map((category) => ({
    value: category,
    label: category,
    leading: icons[category] ?? <Package weight="fill" />,
  }));
