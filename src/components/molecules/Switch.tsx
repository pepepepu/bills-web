import styled from "styled-components";

/** Interruptor estilo iOS. */

const Track = styled.button<{ $on: boolean }>`
  position: relative;
  width: 51px;
  height: 31px;
  flex-shrink: 0;
  border-radius: 999px;
  background: ${({ $on, theme }) =>
    $on ? theme.accent.base : theme.colors.fillStrong};
  transition: background ${({ theme }) => theme.motion.duration.quick} ${({ theme }) => theme.motion.quick};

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
    background: ${({ theme }) => theme.ink.onAccent};
    box-shadow: var(--segment-shadow);
    transform: translateX(${({ $on }) => ($on ? 20 : 0)}px);
    transform-origin: ${({ $on }) => ($on ? "right" : "left")} center;
    transition: transform ${({ theme }) => theme.motion.duration.spring} ${({ theme }) => theme.motion.spring};
  }

  &:active::after {
    transform: translateX(${({ $on }) => ($on ? 20 : 0)}px) scaleX(1.18);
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
