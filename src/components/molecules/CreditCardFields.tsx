import styled from "styled-components";
import { Wallet } from "@phosphor-icons/react";
import { BANK_LIST, getBank, type BankSlug } from "../../config/banks";
import type { CreditCard, CreditCardRef } from "../../interfaces/creditCard";
import { useMoney } from "../../hooks/useMoney";
import Select, { type SelectOption } from "./Select";

const Pill = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.1rem 0.5rem;
  border-radius: ${({ theme }) => theme.radius.full};
  font-size: 0.6875rem;
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  line-height: 1.45;
  letter-spacing: 0.01em;
  white-space: nowrap;
  flex-shrink: 0;
`;

export const BankBadge = ({ bank }: { bank: string }) => {
  const info = getBank(bank);
  return (
    <Pill
      style={{ background: info.accentColor, color: info.foreground }}
      title={`No cartão ${info.name}`}
    >
      {info.name}
    </Pill>
  );
};

const bankOptions: SelectOption<BankSlug>[] = BANK_LIST.map((b) => ({
  value: b.id,
  label: b.name,
  dotColor: b.background,
}));

export const BankSelect = ({
  value,
  onChange,
  disabled,
}: {
  value: BankSlug;
  onChange: (bank: BankSlug) => void;
  disabled?: boolean;
}) => (
  <Select
    label="Banco"
    title="Escolha o banco"
    value={value}
    onChange={onChange}
    options={bankOptions}
    disabled={disabled}
    searchable
  />
);

export const CreditCardSelect = ({
  value,
  onChange,
  cards,
  current,
  disabled,
  error,
  hideEmpty,
  required,
}: {
  value: string;
  onChange: (id: string) => void;
  cards: Pick<CreditCard, "id" | "bank" | "availableLimit">[];
  current?: CreditCardRef | null;
  disabled?: boolean;
  error?: string;
  hideEmpty?: boolean;
  required?: boolean;
}) => {
  const money = useMoney();
  const foreign = current && !cards.some((c) => c.id === current.id) ? current : null;
  const visible = hideEmpty
    ? cards.filter((c) => c.availableLimit > 0 || c.id === current?.id)
    : cards;
  const options: SelectOption[] = [
    ...(required
      ? []
      : [
          {
            value: "",
            label: "Nenhum",
            description: "Dinheiro / Pix",
            leading: <Wallet weight="bold" />,
          },
        ]),
    ...visible.map((c) => ({
      value: c.id,
      label: getBank(c.bank).name,
      description: `${money(c.availableLimit)} disponível`,
      dotColor: getBank(c.bank).background,
    })),
    ...(foreign
      ? [
          {
            value: foreign.id,
            label: getBank(foreign.bank).name,
            description: "Cartão de outra pessoa",
            dotColor: getBank(foreign.bank).background,
          },
        ]
      : []),
  ];
  return (
    <Select
      label={required ? "Cartão de crédito" : "Cartão de crédito (opcional)"}
      placeholder={options.length ? "Escolha o cartão" : "Nenhum cartão com limite"}
      error={error}
      title="Pagar com"
      value={value}
      onChange={onChange}
      options={options}
      disabled={disabled}
    />
  );
};
