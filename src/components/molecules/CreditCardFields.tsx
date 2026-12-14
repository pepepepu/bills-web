import styled from "styled-components";
import { BANK_LIST, getBank, type BankSlug } from "../../config/banks";
import type { CreditCard, CreditCardRef } from "../../interfaces/creditCard";
import { contrastInk } from "../../utils/creditCards";
import { formatBRL } from "../../utils/format";
import { Field, Select } from "./ui";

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
      style={{ background: info.accentColor, color: contrastInk(info.accentColor) }}
      title={`No cartão ${info.name}`}
    >
      {info.name}
    </Pill>
  );
};

const Wrap = styled.div`
  position: relative;
  display: flex;

  > select {
    padding-left: 2.35rem;
  }
`;

const Swatch = styled.i`
  position: absolute;
  left: 0.95rem;
  top: 50%;
  width: 14px;
  height: 14px;
  margin-top: -7px;
  border-radius: 5px;
  pointer-events: none;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.25);
  transition: background 0.3s ease;
`;

const NoneSwatch = styled(Swatch)`
  background: ${({ theme }) => theme.colors.fillStrong};
  box-shadow: none;
`;

export const BankSelect = ({
  value,
  onChange,
  disabled,
}: {
  value: BankSlug;
  onChange: (bank: BankSlug) => void;
  disabled?: boolean;
}) => (
  <Field>
    Banco
    <Wrap>
      <Swatch aria-hidden style={{ background: getBank(value).gradient }} />
      <Select
        required
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value as BankSlug)}
      >
        {BANK_LIST.map((b) => (
          <option key={b.id} value={b.id}>
            {b.name}
          </option>
        ))}
      </Select>
    </Wrap>
  </Field>
);

export const CreditCardSelect = ({
  value,
  onChange,
  cards,
  current,
  disabled,
}: {
  value: string;
  onChange: (id: string) => void;
  cards: Pick<CreditCard, "id" | "bank" | "availableLimit">[];
  current?: CreditCardRef | null;
  disabled?: boolean;
}) => {
  const foreign = current && !cards.some((c) => c.id === current.id) ? current : null;
  const selectedBank =
    cards.find((c) => c.id === value)?.bank ??
    (foreign && foreign.id === value ? foreign.bank : null);
  return (
    <Field>
      Cartão de crédito (opcional)
      <Wrap>
        {selectedBank ? (
          <Swatch aria-hidden style={{ background: getBank(selectedBank).gradient }} />
        ) : (
          <NoneSwatch aria-hidden />
        )}
        <Select
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="">Nenhum (Dinheiro / Pix)</option>
          {cards.map((c) => (
            <option key={c.id} value={c.id}>
              {getBank(c.bank).name} · {formatBRL(c.availableLimit)} disponível
            </option>
          ))}
          {foreign && (
            <option value={foreign.id}>{getBank(foreign.bank).name} · de outra pessoa</option>
          )}
        </Select>
      </Wrap>
    </Field>
  );
};
