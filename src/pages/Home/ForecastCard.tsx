import styled from "styled-components";
import { Badge, Card, Loading, Muted, SectionTitle } from "../../components";
import { numeric } from "../../styles/typography";
import { currentMonth, formatBRL, monthLabel } from "../../utils/format";
import type { MonthOverview } from "./overview";

const Months = styled.ul`
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
`;

const MonthRow = styled.li`
  display: grid;
  grid-template-columns: 5.6rem 1fr auto;
  align-items: center;
  gap: 0.6rem;
  font-size: ${({ theme }) => theme.fontSizes.sm};

  .name {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .value {
    ${numeric}
    font-weight: ${({ theme }) => theme.fontWeights.semibold};
    text-align: right;
    min-width: 6.5rem;
  }
`;

const Value = styled.span<{ $negative: boolean }>`
  color: ${({ theme, $negative }) =>
    $negative ? theme.semantic.negative : theme.ink.primary};
`;

const Track = styled.span`
  position: relative;
  height: 8px;
  border-radius: 9999px;
  background: ${({ theme }) => theme.colors.fill};
  overflow: hidden;
`;

const Fill = styled.span<{ $pct: number; $negative: boolean }>`
  position: absolute;
  inset: 0 auto 0 0;
  width: ${({ $pct }) => $pct}%;
  border-radius: 9999px;
  background: ${({ theme, $negative }) =>
    $negative ? theme.semantic.negative : theme.semantic.positiveFill};
  transition: width 0.5s ${({ theme }) => theme.motion.spring};
`;

const shortMonth = (m: string) => {
  const label = monthLabel(m);
  return `${label.slice(0, 3)} ${label.slice(-4)}`;
};

interface ForecastCardProps {
  months: MonthOverview[] | null;
  loading: boolean;
}

/** Sobra prevista mês a mês, do mês atual em diante. */
const ForecastCard = ({ months, loading }: ForecastCardProps) => {
  const now = currentMonth();
  const list = (months ?? []).filter((m) => m.month >= now);
  const top = Math.max(1, ...list.map((m) => Math.abs(m.free)));
  const pct = (v: number) => Math.min(100, (Math.abs(v) / top) * 100);

  return (
    <Card>
      <SectionTitle>Previsões</SectionTitle>
      <Muted>
        Quanto sobra em cada mês: entradas menos saídas (contas, dívidas,
        assinaturas e compras em dinheiro).
      </Muted>

      {loading && !months ? (
        <Loading />
      ) : list.length > 0 ? (
        <>
          <Months>
            {list.map((m) => {
              const negative = m.free < 0;
              const estimated = m.estimatedIncome || m.estimatedBills;
              return (
                <MonthRow key={m.month}>
                  <span className="name">
                    {shortMonth(m.month)}
                    {estimated && <Badge>Estimado</Badge>}
                  </span>
                  <Track>
                    <Fill $pct={pct(m.free)} $negative={negative} />
                  </Track>
                  <Value className="value" $negative={negative}>
                    {formatBRL(m.free)}
                  </Value>
                </MonthRow>
              );
            })}
          </Months>
          <Muted>
            Verde: sobra dinheiro. Vermelho: falta. Meses futuros sem entradas pessoais
            lançadas usam o salário do cadastro; sem contas, repetem as do mês
            atual.
          </Muted>
        </>
      ) : null}
    </Card>
  );
};

export default ForecastCard;
