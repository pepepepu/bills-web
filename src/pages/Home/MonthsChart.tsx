import { useState } from "react";
import styled, { css, keyframes } from "styled-components";
import { glassSheet } from "../../styles/glass";
import { numeric } from "../../styles/typography";
import { currentMonth, MASKED_BRL, monthLabel, shortMonthLabel } from "../../utils/format";
import type { MonthOverview } from "./overview";
import { useHideValues } from "../../hooks/useHideValues";
import { useMoney } from "../../hooks/useMoney";

const IN_COLOR = "var(--positive)";
const OUT_COLOR = "var(--negative)";
const FORECAST_COLOR = "var(--ink-tertiary)";
const PLOT_H = 200;

const Legend = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem 1rem;
  font-size: 0.78rem;
  color: ${({ theme }) => theme.ink.secondary};

  span {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
  }
`;

const Swatch = styled.i<{ $color: string; $faded?: boolean }>`
  width: 10px;
  height: 10px;
  border-radius: 3px;
  background: ${({ $color }) => $color};
  opacity: ${({ $faded }) => ($faded ? 0.4 : 1)};
`;

const Plot = styled.div`
  position: relative;
  height: ${PLOT_H}px;
  margin-left: 3.2rem;
  display: flex;
  align-items: flex-end;
  border-bottom: 1px solid ${({ theme }) => theme.colors.separator};
`;

const GridLine = styled.div<{ $bottom: number }>`
  position: absolute;
  left: 0;
  right: 0;
  bottom: ${({ $bottom }) => $bottom}%;
  border-top: 1px dashed ${({ theme }) => theme.colors.separator};
  pointer-events: none;

  span {
    position: absolute;
    right: calc(100% + 0.45rem);
    top: -0.5em;
    font-size: 0.68rem;
    line-height: 1;
    white-space: nowrap;
    color: ${({ theme }) => theme.ink.muted};
    ${numeric}
  }
`;

const Column = styled.button<{ $active: boolean }>`
  position: relative;
  flex: 1;
  height: 100%;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 2px;
  border-radius: 10px 10px 0 0;
  background: ${({ $active, theme }) => ($active ? theme.colors.fill : "transparent")};
  transition: background 0.2s ease;
  cursor: default;
`;

const barGrow = keyframes`
  from { transform: scaleY(0); }
  to   { transform: scaleY(1); }
`;

const Bar = styled.span<{ $color: string; $h: number; $future: boolean }>`
  width: min(16px, 30%);
  height: ${({ $h }) => $h}%;
  min-height: ${({ $h }) => ($h > 0 ? 2 : 0)}px;
  border-radius: 5px 5px 2px 2px;
  background: ${({ $color }) => $color};
  transform-origin: bottom center;
  animation: ${barGrow} 0.6s ${({ theme }) => theme.motion.spring} both;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }

  ${({ $future, $color }) =>
    $future &&
    css`
      opacity: 0.55;
      background: repeating-linear-gradient(
        135deg,
        ${$color} 0 3px,
        transparent 3px 6px
      );
      box-shadow: inset 0 0 0 1px ${$color};
    `}
`;

const Labels = styled.div`
  margin-left: 3.2rem;
  display: flex;

  span {
    flex: 1;
    text-align: center;
    font-size: 0.72rem;
    padding-top: 0.4rem;
    color: ${({ theme }) => theme.ink.muted};
  }

  .now {
    font-weight: ${({ theme }) => theme.fontWeights.semibold};
    color: ${({ theme }) => theme.accent.ink};
  }
`;

const Tooltip = styled.div<{ $left: number }>`
  position: absolute;
  bottom: calc(100% + 0.5rem);
  left: ${({ $left }) => $left}%;
  transform: translateX(-50%);
  z-index: 5;
  min-width: 11rem;
  padding: 0.6rem 0.75rem;
  ${glassSheet}
  border-radius: 14px;
  font-size: 0.78rem;
  pointer-events: none;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;

  strong {
    font-size: 0.85rem;
  }

  div {
    display: flex;
    align-items: center;
    gap: 0.4rem;
  }

  b {
    margin-left: auto;
    ${numeric}
  }

  small {
    color: ${({ theme }) => theme.ink.muted};
  }
`;

const Wrapper = styled.div`
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
`;

const SrOnly = styled.table`
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
`;

/** Arredonda o topo do eixo para um número "bonito". */
const niceMax = (value: number) => {
  if (value <= 0) return 1000;
  const pow = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 2.5, 5, 10].find((s) => s * pow >= value) ?? 10;
  return step * pow;
};

const compactBRL = (value: number) =>
  value >= 1000
    ? `R$ ${(value / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil`
    : `R$ ${Math.round(value)}`;

const MonthsChart = ({ months }: { months: MonthOverview[] }) => {
  const money = useMoney();
  const { hidden } = useHideValues();
  const [active, setActive] = useState<number | null>(null);
  const now = currentMonth();
  const max = niceMax(Math.max(...months.map((m) => Math.max(m.income, m.outflow))));
  const pct = (v: number) => Math.max(0, Math.min(100, (v / max) * 100));
  const hovered = active !== null ? months[active] : null;

  return (
    <Wrapper>
      <Legend>
        <span>
          <Swatch $color={IN_COLOR} /> Entradas
        </span>
        <span>
          <Swatch $color={OUT_COLOR} /> Saídas
        </span>
        <span>
          <Swatch $color={FORECAST_COLOR} $faded /> Previsto
        </span>
      </Legend>

      <Plot onMouseLeave={() => setActive(null)}>
        {[0.5, 1].map((f) => (
          <GridLine key={f} $bottom={f * 100}>
            <span>{hidden ? MASKED_BRL : compactBRL(max * f)}</span>
          </GridLine>
        ))}
        {months.map((m, i) => (
          <Column
            key={m.month}
            type="button"
            $active={active === i}
            aria-label={`${monthLabel(m.month)}: entradas ${money(m.income)}, saídas ${money(m.outflow)}`}
            onMouseEnter={() => setActive(i)}
            onFocus={() => setActive(i)}
            onBlur={() => setActive(null)}
            onClick={() => setActive(active === i ? null : i)}
          >
            <Bar $color={IN_COLOR} $h={pct(m.income)} $future={m.future} />
            <Bar $color={OUT_COLOR} $h={pct(m.outflow)} $future={m.future} />
          </Column>
        ))}
        {hovered && active !== null && (
          <Tooltip $left={((active + 0.5) / months.length) * 100}>
            <strong>
              {monthLabel(hovered.month)}
              {hovered.future ? " (previsto)" : ""}
            </strong>
            <div>
              <Swatch $color={IN_COLOR} /> Entradas <b>{money(hovered.income)}</b>
            </div>
            <div>
              <Swatch $color={OUT_COLOR} /> Saídas <b>{money(hovered.outflow)}</b>
            </div>
            <div>
              Sobra <b>{money(hovered.free)}</b>
            </div>
            {(hovered.estimatedIncome || hovered.estimatedBills) && (
              <small>
                {hovered.estimatedIncome && "Entradas estimadas. "}
                {hovered.estimatedBills && "Contas estimadas pelo mês atual."}
              </small>
            )}
          </Tooltip>
        )}
      </Plot>

      <Labels aria-hidden>
        {months.map((m) => (
          <span key={m.month} className={m.month === now ? "now" : undefined}>
            {shortMonthLabel(m.month)}
          </span>
        ))}
      </Labels>

      <SrOnly>
        <caption>Entradas e saídas por mês</caption>
        <thead>
          <tr>
            <th>Mês</th>
            <th>Entradas</th>
            <th>Saídas</th>
            <th>Sobra</th>
          </tr>
        </thead>
        <tbody>
          {months.map((m) => (
            <tr key={m.month}>
              <td>
                {monthLabel(m.month)}
                {m.future ? " (previsto)" : ""}
              </td>
              <td>{money(m.income)}</td>
              <td>{money(m.outflow)}</td>
              <td>{money(m.free)}</td>
            </tr>
          ))}
        </tbody>
      </SrOnly>
    </Wrapper>
  );
};

export default MonthsChart;
