import styled from "styled-components";
import { Card, Loading, Muted, SectionTitle } from "../../components";
import { numeric } from "../../styles/typography";
import { currentMonth, monthLabel } from "../../utils/format";
import type { MonthOverview } from "./overview";
import { useMoney } from "../../hooks/useMoney";

const Months = styled.ul`
  display: flex;
  flex-direction: column;
  gap: 0.7rem;
  container-type: inline-size;
`;

const MonthRow = styled.li`
  display: grid;
  grid-template-columns: 5.6rem 1fr auto;
  align-items: center;
  gap: 0.6rem;
  font-size: ${({ theme }) => theme.fontSizes.sm};

  .name {
    ${numeric}
    line-height: 20px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;

    i {
      margin-left: 1px;
      font-style: normal;
      color: ${({ theme }) => theme.ink.secondary};
    }
  }

  .value {
    ${numeric}
    font-weight: ${({ theme }) => theme.fontWeights.semibold};
    text-align: right;
    min-width: 6.5rem;
  }

  @container (max-width: 13.5rem) {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0.35rem 0.4rem;

    .value {
      min-width: 0;
      margin-left: auto;
    }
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

  @container (max-width: 13.5rem) {
    order: 1;
    flex: 0 0 100%;
  }
`;

const Fill = styled.span<{ $pct: number; $negative: boolean; $estimated: boolean }>`
  position: absolute;
  inset: 0 auto 0 0;
  width: 100%;
  border-radius: 9999px;
  background: ${({ theme, $negative }) =>
    $negative ? theme.semantic.negative : theme.semantic.positiveFill};
  opacity: ${({ $estimated }) => ($estimated ? 0.45 : 1)};
  transform: scaleX(${({ $pct }) => $pct / 100});
  transform-origin: left center;
  transition: transform 0.5s ${({ theme }) => theme.motion.spring};
`;

const shortMonth = (m: string) => {
  const label = monthLabel(m);
  return `${label.slice(0, 3)} ${label.slice(-4)}`;
};

interface ForecastCardProps {
  months: MonthOverview[] | null;
  loading: boolean;
}

const ForecastCard = ({ months, loading }: ForecastCardProps) => {
  const money = useMoney();
  const now = currentMonth();
  const list = (months ?? []).filter((m) => m.month >= now);
  const top = Math.max(1, ...list.map((m) => Math.abs(m.free)));
  const pct = (v: number) => Math.min(100, (Math.abs(v) / top) * 100);

  return (
    <Card>
      <SectionTitle>Previsões</SectionTitle>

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
                    {estimated && <i>*</i>}
                  </span>
                  <Track>
                    <Fill
                      $pct={pct(m.free)}
                      $negative={negative}
                      $estimated={estimated}
                    />
                  </Track>
                  <Value className="value" $negative={negative}>
                    {money(m.free)}
                  </Value>
                </MonthRow>
              );
            })}
          </Months>
          {list.some((m) => m.estimatedIncome || m.estimatedBills) && (
            <Muted>* Estimado com o salário do cadastro e as contas deste mês.</Muted>
          )}
        </>
      ) : null}
    </Card>
  );
};

export default ForecastCard;
