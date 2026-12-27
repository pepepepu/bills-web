import React, { forwardRef, useLayoutEffect, useRef, useState } from "react";
import { useMoney } from "../../hooks/useMoney";
import { shouldSanitize, stripHtml } from "../../utils/sanitize";
import InfoPopover from "./InfoPopover";
import {
  BrandDot,
  CardHeading,
  CardTitleRow,
  EmptyBox,
  FormFieldset,
  FormRoot,
  HeroBox,
  HeroHint,
  HeroLabel,
  HeroValue,
  MetricBox,
  MetricValue,
  SegmentThumb,
  SegmentTrack,
  TextInputBase,
  type Tone,
} from "./uiStyles";

export const HeroMetric = ({
  label,
  amount,
  hint,
  tone,
  compact,
  details,
}: {
  label: React.ReactNode;
  details?: { label: string; content: React.ReactNode };
  amount: number;
  hint?: React.ReactNode;
  tone?: "positive" | "negative";
  compact?: boolean;
}) => {
  const money = useMoney();
  const [, sign = "", value = ""] = money(amount).match(/^(-?)R\$\s?(.*)$/) ?? [];
  return (
    <HeroBox>
      <HeroLabel>
        <BrandDot />
        {label}
        {details && (
          <InfoPopover label={details.label}>{details.content}</InfoPopover>
        )}
      </HeroLabel>
      <HeroValue $tone={tone} $compact={compact}>
        <small>R$</small>
        {sign}
        {value}
      </HeroValue>
      {hint && <HeroHint>{hint}</HeroHint>}
    </HeroBox>
  );
};

export const Metric = ({
  label,
  value,
  tone,
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  tone?: Tone;
}) => (
  <MetricBox>
    <span>{label}</span>
    <MetricValue $tone={tone}>{value}</MetricValue>
  </MetricBox>
);

export const CardTitle = ({
  children,
  subtitle,
  action,
}: {
  children: React.ReactNode;
  subtitle?: React.ReactNode;
  action?: React.ReactNode;
}) => (
  <CardTitleRow>
    <CardHeading>
      <h2>{children}</h2>
      {subtitle && <p>{subtitle}</p>}
    </CardHeading>
    {action}
  </CardTitleRow>
);

export const Segmented = ({
  children,
  ...rest
}: React.HTMLAttributes<HTMLDivElement>) => {
  const ref = useRef<HTMLDivElement>(null);
  const [thumb, setThumb] = useState<{ x: number; w: number } | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const active = el.querySelector<HTMLElement>(':scope > [aria-pressed="true"]');
      setThumb(active ? { x: active.offsetLeft, w: active.offsetWidth } : null);
    };
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(el);
    const mutation = new MutationObserver(measure);
    mutation.observe(el, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["aria-pressed"],
    });
    return () => {
      resize.disconnect();
      mutation.disconnect();
    };
  }, []);

  return (
    <SegmentTrack ref={ref} {...rest}>
      {thumb && (
        <SegmentThumb
          style={{ width: thumb.w, transform: `translateX(${thumb.x}px)` }}
        />
      )}
      {children}
    </SegmentTrack>
  );
};

export const EmptyState = ({
  icon,
  title,
  children,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
}) => (
  <EmptyBox data-empty>
    {icon}
    <strong>{title}</strong>
    {children && <span>{children}</span>}
    {action && <div>{action}</div>}
  </EmptyBox>
);

type FormProps = React.FormHTMLAttributes<HTMLFormElement> & {
  disabled?: boolean;
};

export const Form = ({ disabled = false, children, ...rest }: FormProps) => (
  <FormRoot aria-busy={disabled || undefined} {...rest}>
    <FormFieldset disabled={disabled}>{children}</FormFieldset>
  </FormRoot>
);

export const TextInput = forwardRef<
  HTMLInputElement,
  React.ComponentPropsWithoutRef<"input">
>(({ onChange, type, ...rest }, ref) => (
  <TextInputBase
    ref={ref}
    type={type}
    {...rest}
    onChange={(e) => {
      if (shouldSanitize(type)) {
        const clean = stripHtml(e.target.value);
        if (clean !== e.target.value) e.target.value = clean;
      }
      onChange?.(e);
    }}
  />
));

TextInput.displayName = "TextInput";
