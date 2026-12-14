import { css } from "styled-components";
import { squircle } from "./squircle";

/**
 * Visual único de campo de texto do app inteiro:
 * Input (atom), TextInput, Select, MoneyInput, Login e Cadastro usam este.
 */
export const fieldSurface = css`
  width: 100%;
  min-height: 50px;
  background-color: ${({ theme }) => theme.colors.field};
  border: 1px solid ${({ theme }) => theme.colors.fieldBorder};
  ${squircle(12)}
  font-size: 1rem; /* 16px: evita o zoom automático do iOS */
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  font-weight: ${({ theme }) => theme.fontWeights.regular};
  color: ${({ theme }) => theme.colors.text.body};
  -webkit-text-fill-color: ${({ theme }) => theme.colors.text.body};

  &:-webkit-autofill,
  &:-webkit-autofill:hover,
  &:-webkit-autofill:focus,
  &:-webkit-autofill:active,
  & input:-webkit-autofill,
  & input:-webkit-autofill:hover,
  & input:-webkit-autofill:focus,
  & input:-webkit-autofill:active {
    -webkit-box-shadow: 0 0 0 1000px var(--bg-field) inset !important;
    box-shadow: 0 0 0 1000px var(--bg-field) inset !important;
    -webkit-text-fill-color: var(--ink-primary) !important;
    caret-color: var(--ink-primary);
    transition: background-color 99999s ease-in-out 0s;
  }
  transition:
    border-color ${({ theme }) => theme.motion.duration.quick} ${({ theme }) => theme.motion.quick},
    box-shadow ${({ theme }) => theme.motion.duration.quick} ${({ theme }) => theme.motion.quick},
    opacity ${({ theme }) => theme.motion.duration.quick} ease;

  /* desabilitado (ex.: enquanto o formulário está salvando) */
  &:disabled,
  &:has(:disabled) {
    opacity: 0.6;
    cursor: not-allowed;
  }
`;

export const fieldFocus = css`
  border-color: ${({ theme }) => theme.accent.base};
  box-shadow: 0 0 0 4px ${({ theme }) => theme.accent.soft};
`;

export const fieldPadding = "0 0.95rem";
