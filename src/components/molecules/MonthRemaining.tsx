import styled from "styled-components";
import { useMoney } from "../../hooks/useMoney";
import type { MonthFlow } from "../../services/monthFlow";
import { numeric, typography } from "../../styles/typography";
import { sumMoney } from "../../utils/format";
import { HeroMetric } from "./ui";

const Lines = styled.dl`
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  ${typography.subhead}

  > div {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 1rem;
  }

  > .result {
    padding-top: 0.6rem;
    border-top: 1px solid ${({ theme }) => theme.colors.separator};
  }

  dt {
    color: ${({ theme }) => theme.ink.secondary};
  }

  dd {
    ${numeric}
    margin: 0;
    font-weight: 600;
    white-space: nowrap;
    color: ${({ theme }) => theme.ink.primary};
  }

  .negative {
    color: ${({ theme }) => theme.semantic.negative};
  }
`;

interface MonthRemainingProps {
  flow?: Pick<MonthFlow, "balance" | "cards"> | null;
  compact?: boolean;
}

const MonthRemaining = ({ flow, compact }: MonthRemainingProps) => {
  const money = useMoney();
  const {
    cash = 0,
    cardLimit = 0,
    total = 0,
    openInvoice = 0,
  } = flow?.balance ?? {};
  const afterInvoice = sumMoney([cash, -openInvoice]);
  const line = (label: string, value: number, className?: string) => (
    <div className={className}>
      <dt>{label}</dt>
      <dd className={value < 0 ? "negative" : undefined}>{money(value)}</dd>
    </div>
  );

  return (
    <HeroMetric
      label="Restante do mês"
      amount={total}
      compact={compact}
      tone={total < 0 ? "negative" : undefined}
      details={
        flow?.cards?.cardsSummary.length
          ? {
              label: "Ver dinheiro, fatura e limite do cartão",
              content: (
                <Lines>
                  {line("Em dinheiro", cash)}
                  {line("Limite do cartão", cardLimit)}
                  {openInvoice > 0 &&
                    line("Fatura em aberto", openInvoice, "result")}
                  {openInvoice > 0 &&
                    line("Dinheiro após a fatura", afterInvoice)}
                </Lines>
              ),
            }
          : undefined
      }
    />
  );
};

export default MonthRemaining;
