import { forwardRef, useId, type ComponentPropsWithoutRef, type ReactNode } from "react";
import styled from "styled-components";
import { fieldFocus, fieldSurface } from "../../styles/field";
import { numeric, typography } from "../../styles/typography";
import { stripHtml } from "../../utils/sanitize";
import FieldFrame from "./FieldFrame";

interface TextareaProps extends ComponentPropsWithoutRef<"textarea"> {
  label?: string;
  helperText?: ReactNode;
  error?: string;
  counter?: boolean;
}

const Wrap = styled.div`
  position: relative;
  display: flex;
  flex-direction: column;
`;

const Area = styled.textarea<{ $counter: boolean }>`
  ${fieldSurface}
  display: block;
  min-height: 96px;
  padding: 0.8rem 0.95rem ${({ $counter }) => ($counter ? "1.9rem" : "0.8rem")};
  line-height: 1.4;
  font-family: inherit;
  resize: none;
  field-sizing: content;
  max-height: 220px;
  outline: none;
  -webkit-tap-highlight-color: transparent;

  &::placeholder {
    color: ${({ theme }) => theme.ink.muted};
    -webkit-text-fill-color: ${({ theme }) => theme.ink.muted};
  }

  &:focus {
    ${fieldFocus}
  }
`;

const Count = styled.span<{ $near: boolean }>`
  ${typography.caption}
  ${numeric}
  position: absolute;
  right: 0.85rem;
  bottom: 0.55rem;
  pointer-events: none;
  color: ${({ theme, $near }) => ($near ? theme.semantic.warning : theme.ink.muted)};
`;

const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, helperText, error, counter = false, id, onChange, maxLength, value, ...rest }, ref) => {
    const uid = useId();
    const areaId = id ?? `${uid}-area`;
    const helpId = `${uid}-help`;
    const length = typeof value === "string" ? value.length : 0;
    const showCount = counter && !!maxLength;
    return (
      <FieldFrame
        label={label}
        htmlFor={areaId}
        helpId={helpId}
        helperText={helperText}
        error={error}
      >
        <Wrap>
          <Area
            ref={ref}
            id={areaId}
            rows={3}
            value={value}
            maxLength={maxLength}
            $counter={showCount}
            aria-invalid={error ? true : undefined}
            aria-describedby={error || helperText ? helpId : undefined}
            onChange={(e) => {
              const clean = stripHtml(e.target.value);
              if (clean !== e.target.value) e.target.value = clean;
              onChange?.(e);
            }}
            {...rest}
          />
          {showCount && (
            <Count $near={length >= maxLength * 0.9} aria-live="polite">
              {length}/{maxLength}
            </Count>
          )}
        </Wrap>
      </FieldFrame>
    );
  },
);
Textarea.displayName = "Textarea";

export default Textarea;
