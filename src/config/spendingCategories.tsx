import {
  Basket,
  Car,
  FirstAidKit,
  ForkKnife,
  House,
  Package,
  PawPrint,
  Popcorn,
  User,
} from "@phosphor-icons/react";

export const SPENDING_CATEGORIES = [
  "Mercado",
  "Alimentação",
  "Lazer",
  "Transporte",
  "Saúde",
  "Casa",
  "Pessoal",
  "Pets",
  "Outros",
];

const icons: Record<string, React.ReactNode> = {
  Mercado: <Basket weight="fill" />,
  Alimentação: <ForkKnife weight="fill" />,
  Lazer: <Popcorn weight="fill" />,
  Transporte: <Car weight="fill" />,
  Saúde: <FirstAidKit weight="fill" />,
  Casa: <House weight="fill" />,
  Pessoal: <User weight="fill" />,
  Pets: <PawPrint weight="fill" />,
};

export const spendingCategoryIcon = (category: string) =>
  icons[category] ?? <Package weight="fill" />;

export const spendingCategoryOptions = (
  categories: string[],
  current: string,
) =>
  [...new Set([...categories, current])].map((category) => ({
    value: category,
    label: category,
    leading: spendingCategoryIcon(category),
  }));
