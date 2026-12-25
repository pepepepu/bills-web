import { CurrencyCircleDollar } from "@phosphor-icons/react";
import { Input } from "../atoms";
import { formatBRL, parseMoneyText } from "../../utils/format";

interface MoneyInputProps {
  value: string;
  onChange: (masked: string) => void;
  autoFocus?: boolean;
  id?: string;
  required?: boolean;
  placeholder?: string;
  disabled?: boolean;
}

const MoneyInput = ({
  value,
  onChange,
  autoFocus,
  id,
  required,
  placeholder = "R$ 0,00",
  disabled,
}: MoneyInputProps) => (
  <Input
    id={id}
    mask="money"
    inputMode="numeric"
    placeholder={placeholder}
    value={value}
    autoFocus={autoFocus}
    required={required}
    disabled={disabled}
    withIcon
    icon={<CurrencyCircleDollar />}
    onChange={(e) => onChange(e.target.value)}
    onPaste={(e) => {
      const amount = parseMoneyText(e.clipboardData.getData("text"));
      e.preventDefault();
      if (amount !== null) onChange(formatBRL(amount));
    }}
  />
);

export default MoneyInput;
