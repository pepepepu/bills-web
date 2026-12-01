import { useState } from "react";
import styled from "styled-components";
import { CheckCircle, Sparkle, WarningCircle } from "@phosphor-icons/react";
import {
  Badge,
  Card,
  CardTitle,
  Field,
  Loading,
  MoneyInput,
  Muted,
} from "../../components";
import { squircle } from "../../styles/squircle";
import { formatBRL, monthLabel, parseMoney } from "../../utils/format";
import { bestMonthFor, type FitState, type MonthOverview } from "./overview";

const Answer = styled.div<{ $ok: boolean }>`
  ${squircle(16)}
  display: flex;
  gap: 0.6rem;
  align-items: flex-start;
  padding: 0.8rem 0.9rem;
  background: ${({ theme, $ok }) =>
    $ok ? theme.colors.successLight : theme.colors.warningLight};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  line-height: 1.4;

  svg {
    flex-shrink: 0;
    font-size: 1.3rem;
    margin-top: 1px;
    color: ${({ theme, $ok }) => ($ok ? theme.colors.successText : "#C93400")};
  }

  strong {
    display: block;
    font-size: 1rem;
  }
`;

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
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .value {
    display: inline-flex;
    align-items: center;
    justify-content: flex-end;
    gap: 0.4rem;
    font-variant-numeric: tabular-nums;
    font-weight: ${({ theme }) => theme.fontWeights.semibold};
    text-align: right;
    min-width: 6.5rem;
  }
`;

const Track = styled.span`
  position: relative;
  height: 8px;
  border-radius: 9999px;
  background: ${({ theme }) => theme.colors.fill};
  overflow: hidden;
`;

const Fill = styled.span<{ $pct: number; $state: FitState }>`
  position: absolute;
  inset: 0 auto 0 0;
  width: ${({ $pct }) => $pct}%;
  border-radius: 9999px;
  background: ${({ theme, $state }) =>
    $state === "best"
      ? theme.colors.primary
      : $state === "safe"
        ? theme.colors.success
        : $state === "tight"
          ? theme.colors.warning
          : theme.colors.fillStrong};
  transition: width 0.5s ${({ theme }) => theme.motion.spring};
`;

/** Marca do valor da compra em cima da barra. */
const Mark = styled.span<{ $pct: number }>`
  position: absolute;
  top: -2px;
  bottom: -2px;
  left: ${({ $pct }) => $pct}%;
  width: 2px;
  border-radius: 2px;
  background: ${({ theme }) => theme.colors.text.body};
  opacity: 0.55;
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
  const [masked, setMasked] = useState("");
  const value = parseMoney(masked);
  const result = months ? bestMonthFor(months, value) : null;
  const top = result
    ? Math.max(1, value, ...result.candidates.map((m) => m.free))
    : 1;
  const pct = (v: number) => Math.max(0, Math.min(100, (v / top) * 100));

  return (
    <Card>
      <CardTitle icon={<Sparkle weight="fill" />} tone="purple">
        Previsões
      </CardTitle>
      <Muted>
        Qual o melhor mês para uma compra? Cada mês conta com o seu salário
        mais o que sobrou do mês anterior, menos contas, dívidas e assinaturas.
      </Muted>
      <Field>
        Valor da compra
        <MoneyInput value={masked} onChange={setMasked} />
      </Field>

      {loading && !months ? (
        <Loading />
      ) : result && result.candidates.length > 0 ? (
        <>
          {value > 0 &&
            (result.best ? (
              <Answer $ok>
                <CheckCircle weight="fill" />
                <span>
                  <strong>{monthLabel(result.best.month)}</strong>
                  Sobram {formatBRL(result.best.free - value)} no mês depois da
                  compra, sem faltar dinheiro nos meses seguintes.
                </span>
              </Answer>
            ) : (
              <Answer $ok={false}>
                <WarningCircle weight="fill" />
                <span>
                  <strong>Ainda não cabe com folga</strong>
                  {result.roomiest && result.roomiest.free > 0
                    ? `O mês com mais folga é ${monthLabel(result.roomiest.month)}, com ${formatBRL(result.roomiest.free)}. Que tal parcelar?`
                    : "Nenhum mês tem sobra com o que está lançado hoje."}
                </span>
              </Answer>
            ))}

          <Months>
            {result.candidates.map((m, i) => {
              const state = value > 0 ? result.states[i] : "safe";
              return (
                <MonthRow key={m.month}>
                  <span className="name">
                    {shortMonth(m.month)}
                  </span>
                  <Track>
                    <Fill $pct={pct(m.free)} $state={state} />
                    {value > 0 && <Mark $pct={pct(value)} />}
                  </Track>
                  <span className="value">
                    {state === "best" && (
                      <Badge $tone="primary">Melhor</Badge>
                    )}
                    {formatBRL(m.free)}
                  </span>
                </MonthRow>
              );
            })}
          </Months>
          <Muted>
            Barra = quanto sobra no fim do mês (salário + sobra anterior −
            saídas). Verde: cabe. Amarelo: cabe no mês, mas falta depois. Sem
            salário lançado, usa o do cadastro; sem contas, repete as do mês
            atual.
          </Muted>
        </>
      ) : null}
    </Card>
  );
};

export default ForecastCard;
