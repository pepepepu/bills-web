import type { ReactNode } from "react";
import styled from "styled-components";
import { typography } from "../../styles/typography";
import { Field } from "./uiStyles";

const FieldLabel = styled.label`
  font: inherit;
  color: inherit;
  cursor: inherit;
`;

const FieldHelp = styled.span<{ $error?: boolean }>`
  ${typography.footnote}
  color: ${({ theme, $error }) => ($error ? theme.semantic.negative : theme.ink.muted)};
`;

interface FieldFrameProps {
  label?: string;
  labelId?: string;
  htmlFor?: string;
  helpId?: string;
  helperText?: ReactNode;
  error?: string;
  children: ReactNode;
}

const FieldFrame = ({
  label,
  labelId,
  htmlFor,
  helpId,
  helperText,
  error,
  children,
}: FieldFrameProps) => {
  const help = error || helperText;
  if (!label && !help) return <>{children}</>;
  return (
    <Field as="div">
      {label && (
        <FieldLabel id={labelId} htmlFor={htmlFor}>
          {label}
        </FieldLabel>
      )}
      {children}
      {help && (
        <FieldHelp id={helpId} $error={!!error} role={error ? "alert" : undefined}>
          {help}
        </FieldHelp>
      )}
    </Field>
  );
};

export default FieldFrame;
