import React, { forwardRef, useLayoutEffect, useRef, useState } from "react";
import styled, { css, type DefaultTheme } from "styled-components";
import { appear, pop, shimmer, tabIn } from "../../styles/animations";
import { fieldFocus, fieldPadding, fieldSurface } from "../../styles/field";
import { media } from "../../styles/medias";
import { concentric, squircle, squircleMask } from "../../styles/squircle";
import { numeric, typography } from "../../styles/typography";
import { formatBRL } from "../../utils/format";
import { shouldSanitize, stripHtml } from "../../utils/sanitize";

/** Peças visuais compartilhadas pelas telas, todas a partir do theme.ts. */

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

/** Superfície agrupada: uma única camada limpa, sem vidro. */
export const surface = css`
  background: ${({ theme }) => theme.bg.grouped};
  border: 1px solid var(--card-border);
  box-shadow:
    inset 0 1px 0 var(--card-specular),
    ${({ theme }) => theme.shadows.e1};
`;

/** Padding simétrico dos cards: 20px no celular, 24px no desktop. */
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

  /* vazio: o estado vazio respira direto no canvas */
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

/** Rótulo de seção acima de uma lista agrupada (estilo Ajustes do iOS). */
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

/** Superfície única do padrão Inset Grouped List do iOS. */
export const InsetGroup = styled.div`
  ${surface}
  ${squircle(22)}
  overflow: hidden;
`;

/** Linha de uma InsetGroup: hairline alinhada ao padding interno. */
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

/** Nota curta abaixo de um grupo, fora da superfície. */
export const GroupFootnote = styled.p`
  ${typography.footnote}
  padding: 6px 16px 0;
  color: ${({ theme }) => theme.ink.secondary};
`;

/** Seletor compacto dentro de uma linha (valor à direita, estilo iOS). */
export const InlineSelect = styled.select`
  appearance: none;
  border: 0;
  background: transparent;
  padding: 0.25rem 1.1rem 0.25rem 0.25rem;
  font: inherit;
  text-align: right;
  color: ${({ theme }) => theme.ink.secondary};
  -webkit-text-fill-color: ${({ theme }) => theme.ink.secondary};
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 24 24' fill='none' stroke='%238A8882' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m7 9 5-5 5 5M7 15l5 5 5-5'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right center;
  cursor: pointer;
  outline: none;
`;

/** Losango da marca (o ponto da logo girado 45°). */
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

const HeroHint = styled.span`
  ${typography.footnote}
  ${numeric}
  color: ${({ theme }) => theme.ink.muted};
`;

/** Valor de destaque da tela, direto no canvas, em Young Serif. */
export const HeroMetric = ({
  label,
  amount,
  hint,
  tone,
  compact,
}: {
  label: React.ReactNode;
  amount: number;
  hint?: React.ReactNode;
  tone?: "positive" | "negative";
  compact?: boolean;
}) => {
  const [, sign = "", value = ""] =
    formatBRL(amount).match(/^(-?)R\$\s?(.*)$/) ?? [];
  return (
    <HeroBox>
      <HeroLabel>
        <BrandDot />
        {label}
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

/** Dois destaques lado a lado (ex.: Compras: dinheiro e vales). */
export const HeroPair = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
`;

/** Métricas secundárias lado a lado, separadas por hairlines. */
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

/** Cor de fundo e do ícone de cada tom. */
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

/** Quadradinho squircle com ícone colorido (títulos, atalhos, estados vazios). */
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

/** Ação discreta no topo de um card (ex.: "Editar"), alinhada ao título. */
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

/** Título de card, com subtítulo colado e ação opcional à direita. */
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
  $variant?: "solid" | "outline" | "primary" | "ghost" | "danger";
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
  border: 1px solid transparent;
  white-space: nowrap;
  ${pressable}

  ${({ theme, $variant = "primary" }) => {
    switch ($variant) {
      case "outline":
        return css`
          border-color: ${theme.colors.borderLight};
          color: ${theme.colors.text.body};
          background: transparent;
        `;
      case "danger":
        return css`
          background: ${theme.colors.dangerLight};
          color: ${theme.colors.danger};
        `;
      case "ghost":
        return css`
          background: ${theme.colors.fill};
          color: ${theme.colors.text.body};
          &:hover:not(:disabled) {
            background: ${theme.colors.fillStrong};
          }
        `;
      case "solid":
        return css`
          background: ${theme.colors.secondary};
          color: ${theme.colors.text.light};
          &:hover:not(:disabled) {
            background: ${theme.colors.secondaryHover};
          }
        `;
      default:
        return css`
          background: ${theme.accent.gradient};
          color: ${theme.ink.onAccent};
          box-shadow:
            inset 0 1px 0 rgba(255, 255, 255, 0.18),
            ${theme.shadows.button};
          &:hover:not(:disabled) {
            filter: brightness(1.05);
          }
        `;
    }
  }}

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    box-shadow: none;
  }

  svg {
    font-size: 1.1em;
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
  transition:
    transform 360ms ${({ theme }) => theme.motion.spring},
    width 360ms ${({ theme }) => theme.motion.spring};
`;

/** Controle segmentado estilo iOS: a pílula ativa desliza até a opção marcada. */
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

/** Troca de conteúdo entre abas: fade curto com leve subida. */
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

/** Estado vazio monocromático, solto no canvas, com ação opcional. */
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

/** Lista agrupada estilo iOS: uma superfície só, com hairlines recuadas. */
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

/** Metadados de um item numa linha só: "Vale · Cai em 28/12 · Aguardando". */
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

/** Métrica solta no canvas; com $highlight vira o destaque em Young Serif. */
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

/* ---------- Skeletons ---------- */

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

/* ---------- Formulários ---------- */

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
  /** Desabilita todos os campos e botões do formulário (ex.: salvando). */
  disabled?: boolean;
};

/**
 * Formulário padrão. Com `disabled`, um <fieldset disabled> trava de uma vez
 * todos os inputs, selects e botões de dentro, enquanto a requisição roda.
 */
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

  /* data no iOS: alinhada à esquerda e com a mesma altura */
  &[type="date"] {
    -webkit-appearance: none;
    appearance: none;
    display: flex;
    align-items: center;
    text-align: left;
  }
  &::-webkit-date-and-time-value {
    text-align: left;
  }
`;

/** Campo de texto padrão. Limpa qualquer HTML digitado ou colado. */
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

export const Select = styled.select`
  ${fieldBox}
  appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%238E8E93' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 0.9rem center;
  padding-right: 2.2rem;
`;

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
