import { useMoney } from "../../hooks/useMoney";
import type { MonthFlow } from "../../services/monthFlow";
import { HeroMetric, Metric, MetricRow } from "./ui";

interface MonthRemainingProps {
  flow?: Pick<MonthFlow, "balance" | "cards"> | null;
  compact?: boolean;
}

const MonthRemaining = ({ flow, compact }: MonthRemainingProps) => {
  const money = useMoney();
  const { cash, cardLimit, total } = flow?.balance ?? { cash: 0, cardLimit: 0, total: 0 };

  return (
    <HeroMetric
      label="Restante do mês"
      amount={total}
      compact={compact}
      tone={total < 0 ? "negative" : undefined}
      details={
        flow?.cards?.cardsSummary.length
          ? {
              label: "Ver dinheiro e limite do cartão",
              content: (
                <MetricRow>
                  <Metric
                    label="Em dinheiro"
                    value={money(cash)}
                    tone={cash < 0 ? "danger" : undefined}
                  />
                  <Metric label="Limite do cartão" value={money(cardLimit)} />
                </MetricRow>
              ),
            }
          : undefined
      }
    />
  );
};

export default MonthRemaining;
