import styled, { css } from "styled-components";

/** Interruptor estilo iOS. */

const Track = styled.button<{ $on: boolean }>`
  position: relative;
  width: 51px;
  height: 31px;
  flex-shrink: 0;
  border-radius: 999px;
  background: ${({ $on, theme }) =>
    $on ? theme.colors.primary : theme.colors.fillStrong};
  transition: background 0.3s ease;

  &:disabled {
    opacity: 0.5;
  }

  &::after {
    content: "";
    position: absolute;
    top: 2px;
    left: 2px;
    width: 27px;
    height: 27px;
    border-radius: 50%;
    background: #fff;
    box-shadow:
      0 3px 8px rgba(0, 0, 0, 0.15),
      0 1px 1px rgba(0, 0, 0, 0.16);
    transform: translateX(${({ $on }) => ($on ? 20 : 0)}px);
    transition:
      transform 0.45s ${({ theme }) => theme.motion.bounce},
      width 0.2s ease;
  }

  &:active::after {
    width: 32px;
    ${({ $on }) =>
      $on &&
      css`
        transform: translateX(15px);
      `}
  }
`;

const Switch = ({
  on,
  onChange,
  label,
  disabled,
}: {
  on: boolean;
  onChange: (on: boolean) => void;
  label: string;
  disabled?: boolean;
}) => (
  <Track
    type="button"
    role="switch"
    aria-checked={on}
    aria-label={label}
    disabled={disabled}
    $on={on}
    onClick={() => onChange(!on)}
  />
);

export default Switch;
