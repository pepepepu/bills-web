import React, { forwardRef, useId, useLayoutEffect, useRef, useState } from "react";
import styled, { css, type DefaultTheme } from "styled-components";
import { Question } from "@phosphor-icons/react";
import { appear, pop, shimmer, tabIn } from "../../styles/animations";
import { fieldFocus, fieldPadding, fieldSurface } from "../../styles/field";
import { media } from "../../styles/medias";
import { concentric, squircle, squircleMask } from "../../styles/squircle";
import { numeric, typography } from "../../styles/typography";
import { formatBRL } from "../../utils/format";
import { shouldSanitize, stripHtml } from "../../utils/sanitize";

export const pressable = css`
  transition:
    transform ${({ theme }) => theme.motion.duration.tap} ${({ theme }) => theme.motion.tap},
    background-color ${({ theme }) => theme.motion.duration.quick} ${({ theme }) => theme.motion.quick},
    box-shadow ${({ theme }) => theme.motion.duration.quick} ${({ theme }) => theme.motion.quick},
    opacity ${({ theme }) => theme.motion.duration.quick} ease;

  &:active:not(:disabled) {
    transform: scale(0.97);
  }
`;

export const surface = css`
  background: ${({ theme }) => theme.bg.grouped};
  border: 1px solid var(--card-border);
  box-shadow:
    inset 0 1px 0 var(--card-specular),
    ${({ theme }) => theme.shadows.e1};
`;

const cardPad = css`
  --card-pad: 20px;

  ${media.desktop} {
    --card-pad: 24px;
  }
`;

export const Card = styled.section`
  ${surface}
  ${squircle(22)}
  ${cardPad}
  padding: var(--card-pad);
  display: flex;
  flex-direction: column;
  gap: 1rem;

  > * {
    margin-block: 0;
  }

  &:has(> [data-empty]) {
    flex: 1;
    padding-inline: 0;
    background: transparent;
    border-color: transparent;
    box-shadow: none;
  }
`;

export const SectionTitle = styled.h2`
  ${typography.headline}
  font-size: 1.25rem;
  letter-spacing: -0.02em;
`;

export const GroupLabel = styled.h3`
  ${typography.footnote}
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0 1rem 0.4rem;
  color: ${({ theme }) => theme.ink.secondary};
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.04em;
`;

export const InsetGroup = styled.div`
  ${surface}
  ${squircle(22)}
  overflow: hidden;
`;

export const InsetRow = styled.div<{ $action?: boolean }>`
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  width: 100%;
  min-height: 50px;
  padding: 12px 16px;
  text-align: left;
  color: ${({ theme, $action }) => ($action ? theme.accent.ink : theme.ink.primary)};
  font-weight: ${({ $action }) => ($action ? 500 : 400)};

  & + &::before {
    content: "";
    position: absolute;
    top: 0;
    left: 16px;
    right: 0;
    height: 1px;
    background: ${({ theme }) => theme.colors.separator};
  }

  ${({ $action, theme }) =>
    $action &&
    css`
      transition: background ${theme.motion.duration.quick} ease;

      &:active:not(:disabled) {
        background: ${theme.colors.fill};
      }

      &:disabled {
        opacity: 0.5;
      }
    `}
`;

export const GroupFootnote = styled.p`
  ${typography.footnote}
  padding: 6px 16px 0;
  color: ${({ theme }) => theme.ink.secondary};
`;

export const BrandDot = styled.span<{ $size?: number }>`
  display: inline-block;
  width: ${({ $size = 7 }) => $size}px;
  height: ${({ $size = 7 }) => $size}px;
  border-radius: ${({ $size = 7 }) => Math.round($size * 0.32)}px;
  background: ${({ theme }) => theme.accent.base};
  transform: rotate(45deg);
  flex-shrink: 0;
`;

const HeroBox = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  min-width: 0;
`;

const HeroLabel = styled.span`
  ${typography.subhead}
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  color: ${({ theme }) => theme.ink.secondary};
`;

const HeroValue = styled.strong<{
  $tone?: "positive" | "negative";
  $compact?: boolean;
}>`
  ${typography.display}
  ${({ $compact }) =>
    $compact &&
    css`
      font-size: clamp(1.375rem, 0.6rem + 3.6vw, 2.1rem);
    `}
  display: flex;
  align-items: baseline;
  gap: 0.3rem;
  color: ${({ theme, $tone }) =>
    $tone === "negative" ? theme.semantic.negative : theme.ink.primary};

  small {
    ${typography.subhead}
    ${numeric}
    color: ${({ theme }) => theme.ink.secondary};
  }
`;

const HeroInfo = styled.button`
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: ${({ theme }) => theme.radius.full};
  font-size: 1.125rem;
  color: ${({ theme }) => theme.ink.tertiary};
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;

  &::after {
    content: "";
    position: absolute;
    inset: -12px;
  }

  &[aria-expanded="true"] {
    color: ${({ theme }) => theme.accent.ink};
  }
`;

const HeroDetails = styled.div`
  margin-top: 0.5rem;
`;

const HeroHint = styled.span`
  ${typography.footnote}
  ${numeric}
  color: ${({ theme }) => theme.ink.muted};
`;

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
  const [, sign = "", value = ""] =
    formatBRL(amount).match(/^(-?)R\$\s?(.*)$/) ?? [];
  const [open, setOpen] = useState(false);
  const detailsId = useId();
  return (
    <HeroBox>
      <HeroLabel>
        <BrandDot />
        {label}
        {details && (
          <HeroInfo
            type="button"
            aria-label={details.label}
            aria-expanded={open}
            aria-controls={detailsId}
            onClick={() => setOpen(!open)}
          >
            <Question weight={open ? "fill" : "regular"} />
          </HeroInfo>
        )}
      </HeroLabel>
      <HeroValue $tone={tone} $compact={compact}>
        <small>R$</small>
        {sign}
        {value}
      </HeroValue>
      {hint && <HeroHint>{hint}</HeroHint>}
      {details && (
        <HeroDetails id={detailsId} hidden={!open}>
          {details.content}
        </HeroDetails>
      )}
    </HeroBox>
  );
};

export const HeroPair = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
`;

const metricValueSize = css`
  font-size: clamp(0.92rem, 3.6vw, 1.15rem);
  letter-spacing: -0.02em;
  white-space: nowrap;
`;

export const MetricRow = styled.div`
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);

  > * {
    min-width: 0;
    padding-inline: 11px;
  }

  > :first-child {
    padding-left: 0;
  }

  > :last-child {
    padding-right: 0;
  }

  > * + * {
    border-left: 1px solid ${({ theme }) => theme.colors.separator};
  }
`;

const MetricBox = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  min-width: 0;

  span {
    ${typography.footnote}
    color: ${({ theme }) => theme.ink.secondary};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
`;

const MetricValue = styled.strong<{ $tone?: Tone }>`
  ${typography.headline}
  ${numeric}
  ${metricValueSize}
  overflow: hidden;
  text-overflow: ellipsis;
  color: ${({ theme, $tone }) =>
    $tone && $tone !== "neutral" ? toneColors(theme, $tone)[1] : theme.ink.primary};
`;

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

export type Tone =
  | "success"
  | "warning"
  | "danger"
  | "primary"
  | "neutral"
  | "info"
  | "indigo"
  | "purple"
  | "teal";

export const toneColors = (
  theme: DefaultTheme,
  tone: Tone,
) =>
  ({
    success: [theme.semantic.positiveSoft, theme.semantic.positive],
    warning: [theme.semantic.warningSoft, theme.semantic.warning],
    danger: [theme.semantic.negativeSoft, theme.semantic.negative],
    primary: [theme.accent.soft, theme.accent.ink],
    info: [theme.semantic.infoSoft, theme.semantic.info],
    indigo: [theme.colors.indigoLight, theme.colors.indigo],
    purple: [theme.colors.purpleLight, theme.category.receivable],
    teal: [theme.colors.tealLight, theme.category.subscription],
    neutral: [theme.colors.fill, theme.ink.secondary],
  })[tone];

export const IconTile = styled.span<{ $tone?: Tone; $size?: number }>`
  ${squircleMask}
  width: ${({ $size = 30 }) => $size}px;
  height: ${({ $size = 30 }) => $size}px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  font-size: ${({ $size = 30 }) => Math.round($size * 0.56)}px;
  ${({ theme, $tone = "primary" }) => {
    const [bg, fg] = toneColors(theme, $tone);
    return css`
      background: ${bg};
      color: ${fg};
    `;
  }}
`;

const CardTitleRow = styled.div`
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
  min-width: 0;
`;

const CardHeading = styled.div`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;

  h2 {
    ${typography.headline}
    font-size: 1.125rem;
    letter-spacing: -0.02em;
  }

  p {
    ${typography.subhead}
    ${numeric}
    color: ${({ theme }) => theme.ink.secondary};
  }
`;

export const CardAction = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  height: 28px;
  margin-right: -10px;
  padding: 0 10px;
  border-radius: ${({ theme }) => theme.radius.full};
  ${typography.subhead}
  font-weight: 500;
  color: ${({ theme }) => theme.accent.ink};
  white-space: nowrap;
  ${pressable}

  &:hover:not(:disabled) {
    background: ${({ theme }) => theme.colors.fill};
  }
`;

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

export const Muted = styled.span`
  font-size: ${({ theme }) => theme.fontSizes.sm};
  color: ${({ theme }) => theme.colors.text.muted};
`;

export const Row = styled.div<{ $gap?: string; $justify?: string }>`
  display: flex;
  align-items: center;
  flex-wrap: ${({ $justify }) =>
    $justify === "space-between" ? "nowrap" : "wrap"};
  gap: ${({ $gap }) => $gap || "0.5rem"};
  justify-content: ${({ $justify }) => $justify || "flex-start"};
`;

export const PillButton = styled.button<{
  $variant?: "solid" | "outline" | "secondary" | "primary" | "ghost" | "danger";
  $full?: boolean;
  $small?: boolean;
}>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  width: ${({ $full }) => ($full ? "100%" : "auto")};
  min-height: ${({ $small }) => ($small ? "34px" : "50px")};
  padding: ${({ $small }) => ($small ? "0.45rem 0.95rem" : "0.8rem 1.25rem")};
  border-radius: ${({ theme }) => theme.radius.full};
  font-size: ${({ theme, $small }) =>
    $small ? theme.fontSizes.sm : theme.fontSizes.md};
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  border: 1.5px solid transparent;
  box-shadow: none;
  background-image: none;
  white-space: nowrap;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  transition:
    transform ${({ theme }) => theme.motion.duration.tap} ${({ theme }) => theme.motion.tap},
    background-color ${({ theme }) => theme.motion.duration.quick} ${({ theme }) => theme.motion.quick},
    border-color ${({ theme }) => theme.motion.duration.quick} ${({ theme }) => theme.motion.quick},
    color ${({ theme }) => theme.motion.duration.quick} ${({ theme }) => theme.motion.quick},
    opacity ${({ theme }) => theme.motion.duration.quick} ease;

  &:active:not(:disabled) {
    transform: scale(0.98);
  }

  ${({ theme, $variant = "primary" }) => {
    switch ($variant) {
      case "outline":
      case "secondary":
        return css`
          background-color: transparent;
          border-color: ${theme.accent.line};
          color: ${theme.accent.line};
          &:hover:not(:disabled),
          &:active:not(:disabled) {
            background-color: ${theme.accent.tint};
          }
        `;
      case "danger":
        return css`
          background-color: ${theme.colors.dangerLight};
          color: ${theme.colors.danger};
          &:hover:not(:disabled),
          &:active:not(:disabled) {
            background-color: var(--danger-soft-hover);
          }
        `;
      case "ghost":
        return css`
          background-color: ${theme.colors.fill};
          color: ${theme.colors.text.body};
          &:hover:not(:disabled),
          &:active:not(:disabled) {
            background-color: ${theme.colors.fillStrong};
          }
        `;
      case "solid":
        return css`
          background-color: ${theme.colors.secondary};
          color: ${theme.colors.text.light};
          &:hover:not(:disabled),
          &:active:not(:disabled) {
            background-color: ${theme.colors.secondaryHover};
          }
        `;
      default:
        return css`
          background-color: ${theme.accent.fill};
          color: ${theme.ink.onAccent};
          &:hover:not(:disabled),
          &:active:not(:disabled) {
            background-color: ${theme.accent.fillHover};
          }
        `;
    }
  }}

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.accent.line};
    outline-offset: 2px;
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  svg {
    font-size: 1.1em;
  }

  @media (prefers-reduced-motion: reduce) {
    &:active:not(:disabled) {
      transform: none;
    }
  }
`;

export const IconButton = styled.button`
  position: relative;
  width: 36px;
  height: 36px;
  border-radius: ${({ theme }) => theme.radius.full};
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: ${({ theme }) => theme.colors.text.body};
  background: ${({ theme }) => theme.colors.fill};
  font-size: 1.05rem;
  flex-shrink: 0;
  ${pressable}

  &:hover {
    background: ${({ theme }) => theme.colors.fillStrong};
  }

  svg {
    font-size: 1.15rem;
  }

  &::after {
    content: "";
    position: absolute;
    inset: -4px;
  }
`;

export const Badge = styled.span<{ $tone?: Tone }>`
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.12rem 0.5rem;
  border-radius: ${({ theme }) => theme.radius.full};
  font-size: 0.7rem;
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  letter-spacing: 0.01em;
  ${numeric}
  white-space: nowrap;
  flex-shrink: 0;

  ${({ theme, $tone = "neutral" }) => {
    const [bg, fg] = toneColors(theme, $tone);
    return css`
      background: ${bg};
      color: ${fg};
    `;
  }}
`;

const SegmentTrack = styled.div`
  position: relative;
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: 1fr;
  padding: 3px;
  ${squircle(14)}
  background: ${({ theme }) => theme.colors.fill};
`;

const SegmentThumb = styled.span`
  position: absolute;
  top: 3px;
  bottom: 3px;
  left: 0;
  ${squircle(concentric(14, 3))}
  background: var(--segment-active);
  box-shadow: var(--segment-shadow);
  pointer-events: none;
  transition: transform 360ms ${({ theme }) => theme.motion.spring};
`;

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

const segmentOption = css<{ $active: boolean }>`
  position: relative;
  z-index: 1;
  ${squircle(concentric(14, 3))}
  color: ${({ theme, $active }) => ($active ? theme.ink.primary : theme.ink.secondary)};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-weight: ${({ theme, $active }) =>
    $active ? theme.fontWeights.semibold : theme.fontWeights.medium};
  white-space: nowrap;
  background: transparent;
  transition: color ${({ theme }) => theme.motion.duration.quick} ${({ theme }) => theme.motion.quick};
`;

export const Chips = styled(Segmented)`
  ${media.tabletAndUp} {
    width: fit-content;
    max-width: 100%;
    align-self: flex-start;
  }
`;

export const Chip = styled.button.attrs<{ $active: boolean }>(({ $active }) => ({
  "aria-pressed": $active,
}))<{ $active: boolean }>`
  ${segmentOption}
  min-height: 34px;
  padding: 0.4rem 0.75rem;

  ${media.tabletAndUp} {
    padding-inline: 22px;
  }
`;

export const TabPanel = styled.div`
  display: contents;

  > * {
    animation: ${tabIn} 200ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
  }
`;

export const ErrorBanner = styled.div`
  padding: 0.8rem 1rem;
  background-color: ${({ theme }) => theme.colors.dangerLight};
  ${squircle(14)}
  color: ${({ theme }) => theme.semantic.negative};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-weight: ${({ theme }) => theme.fontWeights.medium};
`;

export const InfoBanner = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 0.6rem;
  padding: 0.8rem 1rem;
  background-color: ${({ theme }) => theme.colors.infoLight};
  ${squircle(14)}

  svg {
    font-size: 1.15rem;
    color: ${({ theme }) => theme.colors.info};
    margin-top: 0.05rem;
  }
  color: ${({ theme }) => theme.colors.text.secondary};
  font-size: ${({ theme }) => theme.fontSizes.sm};
`;

const EmptyBox = styled.div`
  flex: 1;
  min-height: 280px;
  padding: 2rem 1.5rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  text-align: center;
  ${appear}

  > svg {
    font-size: 52px;
    margin-bottom: 10px;
    color: ${({ theme }) => theme.ink.secondary};
  }

  strong {
    font-size: 1.0625rem;
    line-height: 1.3;
    font-weight: 600;
    letter-spacing: -0.01em;
    color: ${({ theme }) => theme.ink.primary};
  }

  span {
    max-width: 340px;
    font-size: 0.875rem;
    line-height: 1.5;
    color: ${({ theme }) => theme.ink.secondary};
  }

  > div {
    margin-top: 14px;
  }
`;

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

export const List = styled.ul`
  display: flex;
  flex-direction: column;
`;

export const GroupedList = styled(List)`
  ${surface}
  ${squircle(22)}
  ${cardPad}
  overflow: hidden;
  padding-block: calc(var(--card-pad) - 12px);

  > li {
    padding-inline: var(--card-pad);
  }

  > li:not(:last-child)::after {
    left: var(--card-pad);
  }
`;

export const ListItem = styled.li<{ $done?: boolean; $inset?: boolean }>`
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.8rem;
  min-height: 52px;
  padding: 12px 0;
  transition: opacity 0.3s ease;
  opacity: ${({ $done }) => ($done ? 0.55 : 1)};
  ${appear}

  ${Array.from(
    { length: 8 },
    (_, i) => `&:nth-child(${i + 1}) { animation-delay: ${i * 30}ms; }`,
  ).join("\n")}

  &:not(:last-child)::after {
    content: "";
    position: absolute;
    left: ${({ $inset }) => ($inset ? "2.6rem" : "0")};
    right: 0;
    bottom: 0;
    height: 1px;
    background: ${({ theme }) => theme.colors.separator};
  }
`;

export const ItemMain = styled.button`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.25rem;
  text-align: left;
  color: inherit;
`;

export const ItemMeta = styled.span`
  ${typography.footnote}
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  max-width: 100%;
  color: ${({ theme }) => theme.ink.secondary};
  white-space: nowrap;
  font-variant-numeric: tabular-nums;

  > span {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  > * {
    flex-shrink: 0;
  }

  > span:first-child {
    flex-shrink: 1;
  }
`;

export const ItemTitle = styled.span<{ $done?: boolean }>`
  font-weight: ${({ theme }) => theme.fontWeights.medium};
  text-decoration: ${({ $done }) => ($done ? "line-through" : "none")};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 100%;
`;

export const Amount = styled.span<{ $tone?: "danger" | "success" }>`
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  ${numeric}
  white-space: nowrap;
  flex-shrink: 0;
  color: ${({ theme, $tone }) =>
    $tone === "danger"
      ? theme.colors.danger
      : $tone === "success"
        ? theme.colors.successText
        : theme.colors.text.body};
`;

export const CheckButton = styled.button<{ $checked: boolean }>`
  width: 26px;
  height: 26px;
  border-radius: ${({ theme }) => theme.radius.full};
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.9rem;
  border: 1.5px solid
    ${({ theme, $checked }) =>
      $checked ? theme.colors.success : theme.colors.borderLight};
  background: ${({ theme, $checked }) =>
    $checked ? theme.colors.success : "transparent"};
  color: ${({ theme }) => theme.colors.text.light};
  transition:
    background 0.25s ease,
    border-color 0.25s ease;
  ${({ $checked }) =>
    $checked &&
    css`
      animation: ${pop} 0.35s ${({ theme }) => theme.motion.bounce};
    `}

  &:disabled {
    opacity: 0.4;
  }
`;

export const TotalsGrid = styled.div`
  ${appear}
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  row-gap: 1.1rem;
  margin-left: -12px;
  padding-top: 0.25rem;
  clip-path: inset(0 0 0 12px);

  &:has(> :nth-child(4)) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
`;

export const Stat = styled.div<{ $highlight?: boolean }>`
  position: relative;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  color: ${({ theme }) => theme.ink.primary};
  ${({ $highlight, theme }) =>
    $highlight
      ? css`
          grid-column: 1 / -1;
          order: -1;
          margin: 0 0 0.35rem 12px;
        `
      : css`
          margin-left: -1px;
          padding-inline: 11px;
          border-left: 1px solid ${theme.colors.separator};
        `}

  small {
    ${typography.footnote}
    display: flex;
    align-items: center;
    gap: 0.35rem;
    color: ${({ theme }) => theme.ink.secondary};
    ${({ $highlight }) =>
      $highlight &&
      css`
        font-size: 0.9375rem;
      `}

    svg {
      font-size: 0.95rem;
      color: ${({ theme, $highlight }) =>
        $highlight ? theme.accent.base : theme.ink.tertiary};
    }
  }

  strong {
    ${numeric}
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    ${({ $highlight }) =>
      $highlight
        ? css`
            ${typography.display}
            font-variant-numeric: normal;
          `
        : css`
            ${typography.headline}
            ${metricValueSize}
          `}
  }
`;

export const Skeleton = styled.span<{
  $w?: string;
  $h?: string;
  $round?: boolean;
}>`
  display: block;
  width: ${({ $w }) => $w || "100%"};
  height: ${({ $h }) => $h || "0.9rem"};
  border-radius: ${({ $round }) => ($round ? "9999px" : "7px")};
  background: linear-gradient(
    90deg,
    var(--skeleton-base) 0%,
    var(--skeleton-shine) 50%,
    var(--skeleton-base) 100%
  );
  background-size: 200% 100%;
  animation: ${shimmer} 1.4s ease-in-out infinite;
  flex-shrink: 0;
`;

const FormRoot = styled.form`
  display: flex;
  flex-direction: column;
  gap: 1rem;
`;

const FormFieldset = styled.fieldset`
  display: flex;
  flex-direction: column;
  gap: 1rem;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
`;

type FormProps = React.FormHTMLAttributes<HTMLFormElement> & {
  disabled?: boolean;
};

export const Form = ({ disabled = false, children, ...rest }: FormProps) => (
  <FormRoot aria-busy={disabled || undefined} {...rest}>
    <FormFieldset disabled={disabled}>{children}</FormFieldset>
  </FormRoot>
);

export const Field = styled.label`
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  font-size: 0.8rem;
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  color: ${({ theme }) => theme.colors.text.secondary};
  flex: 1;
  min-width: 0;
`;

export const fieldBox = css`
  ${fieldSurface}
  padding: ${fieldPadding};
  outline: none;

  &:focus {
    ${fieldFocus}
  }
`;

const TextInputBase = styled.input`
  ${fieldBox}
`;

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

export const SegmentButton = styled.button.attrs<{ $active: boolean }>(
  ({ $active }) => ({ "aria-pressed": $active }),
)<{ $active: boolean }>`
  ${segmentOption}
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  min-height: 36px;
  padding: 0.45rem 0.5rem;
`;
