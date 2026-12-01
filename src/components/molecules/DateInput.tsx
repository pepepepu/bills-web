import styled from "styled-components";
import { CalendarBlank } from "@phosphor-icons/react";
import { fieldFocus, fieldPadding, fieldSurface } from "../../styles/field";
import { formatDate } from "../../utils/format";

/**
 * Campo de data que sempre mostra dd/mm/aaaa, em qualquer navegador.
 * Por cima fica um <input type="date"> transparente: o toque abre o
 * seletor nativo e o valor continua no formato "aaaa-mm-dd".
 */
const Wrapper = styled.div`
  ${fieldSurface}
  position: relative;
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: ${fieldPadding};

  &:focus-within {
    ${fieldFocus}
  }

  svg {
    flex-shrink: 0;
    font-size: 1.15rem;
    color: ${({ theme }) => theme.colors.text.muted};
  }
`;

const Value = styled.span<{ $empty: boolean }>`
  font-variant-numeric: tabular-nums;
  color: ${({ theme, $empty }) =>
    $empty ? theme.colors.text.muted : theme.colors.text.body};
  -webkit-text-fill-color: currentColor;
`;

const NativeInput = styled.input`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
  -webkit-appearance: none;
  appearance: none;

  &:disabled {
    cursor: not-allowed;
  }

  &::-webkit-calendar-picker-indicator {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    cursor: pointer;
  }
`;

interface DateInputProps {
  /** "aaaa-mm-dd" ou "" */
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  "aria-label"?: string;
}

const DateInput = ({ value, onChange, disabled, ...rest }: DateInputProps) => (
  <Wrapper>
    <Value $empty={!value}>{value ? formatDate(value) : "dd/mm/aaaa"}</Value>
    <CalendarBlank weight="bold" aria-hidden />
    <NativeInput
      type="date"
      value={value}
      disabled={disabled}
      aria-label={rest["aria-label"]}
      onChange={(e) => onChange(e.target.value)}
      onClick={(e) => {
        try {
          e.currentTarget.showPicker?.();
        } catch {
          /* navegador sem showPicker: abre do jeito nativo */
        }
      }}
    />
  </Wrapper>
);

export default DateInput;
