import styled, { css } from "styled-components";
import { WarningCircle } from "@phosphor-icons/react";
import { Badge, Metric, MetricRow } from "../../components";
import { getBank } from "../../config/banks";
import { useMoney } from "../../hooks/useMoney";
import type { CreditCard } from "../../interfaces/creditCard";
import { numeric, typography } from "../../styles/typography";
import { joinMeta, shortDate } from "../../utils/format";
import {
  creditUsed,
  invoicePeriod,
  invoiceStatusInfo,
  paidToPrevious,
} from "../../utils/invoice";

const Head = styled.header`
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 3px 0.75rem;

  h2 {
    ${typography.headline}
    font-size: 1.125rem;
    letter-spacing: -0.02em;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  p {
    ${typography.subhead}
    ${numeric}
    grid-column: 1 / -1;
    color: ${({ theme }) => theme.ink.secondary};
  }
`;

const StatusBadge = styled(Badge)`
  padding: 0.2rem 0.6rem;
  font-size: 0.8125rem;
`;

const stackedMetrics = css`
  grid-auto-flow: row;
  grid-auto-columns: auto;
  gap: 0.5rem;

  > * {
    flex-direction: row;
    align-items: baseline;
    justify-content: space-between;
    padding-inline: 0;
  }

  > * + * {
    border-left: 0;
  }
`;

const Metrics = styled(MetricRow)<{ $stacked: boolean }>`
  ${({ $stacked }) => $stacked && stackedMetrics}

  @media (max-width: 359px) {
    ${stackedMetrics}
  }
`;

const Lines = styled.dl`
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding-top: 1rem;
  border-top: 1px solid ${({ theme }) => theme.colors.separator};

  > div {
    ${typography.subhead}
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 0.75rem;
  }

  dt {
    min-width: 0;
    color: ${({ theme }) => theme.ink.secondary};
  }

  dd {
    ${numeric}
    margin: 0;
    font-weight: 600;
    white-space: nowrap;
  }

  .credit {
    color: ${({ theme }) => theme.semantic.positive};
  }
`;

const Alert = styled.div`
  ${typography.footnote}
  display: flex;
  align-items: center;
  gap: 0.4rem;
  color: ${({ theme }) => theme.semantic.negative};
  font-weight: 500;

  svg {
    font-size: 1rem;
  }
`;

const LONGEST_INLINE = "R$ 9.999,99".length;

const InvoiceSummary = ({ card }: { card: CreditCard }) => {
  const money = useMoney();
  const status = invoiceStatusInfo(card.status);
  const period = invoicePeriod(card);
  const due = shortDate(card.dueDate);
  const covered = card.monthlyPaid === 0 && card.status === "covered";
  const paid = covered ? card.monthlyInvoice : card.monthlyPaid;
  const values = [card.monthlyInvoice, paid, card.monthlyRemaining].map((v) =>
    money(v),
  );
  const lines = [
    { label: "Compras não registradas", value: card.unlistedAmount ?? 0 },
    { label: "Abatido de saldo anterior", value: paidToPrevious(card) },
    { label: "Crédito anterior usado", value: creditUsed(card) },
    {
      label: "Crédito para a próxima fatura",
      value: card.creditCarriedOut ?? 0,
      credit: true,
    },
  ].filter((line) => line.value > 0);

  return (
    <>
      <Head>
        <h2>Fatura {getBank(card.bank).name}</h2>
        {status && <StatusBadge $tone={status.tone}>{status.label}</StatusBadge>}
        <p>
          {period
            ? joinMeta(period, `vence ${due}`)
            : joinMeta(`Vence ${due}`, `fecha dia ${card.closingDay}`)}
        </p>
      </Head>
      <Metrics $stacked={values.some((v) => v.length > LONGEST_INLINE)}>
        <Metric label="Total" value={values[0]} />
        <Metric
          label={covered ? "Coberto" : "Pago"}
          value={values[1]}
          tone="success"
        />
        <Metric
          label="Restante"
          value={values[2]}
          tone={
            card.monthlyRemaining <= 0
              ? undefined
              : card.status === "overdue"
                ? "danger"
                : "warning"
          }
        />
      </Metrics>
      {lines.length > 0 && (
        <Lines>
          {lines.map((line) => (
            <div key={line.label}>
              <dt>{line.label}</dt>
              <dd className={line.credit ? "credit" : undefined}>
                {money(line.value)}
              </dd>
            </div>
          ))}
        </Lines>
      )}
      {card.overLimit > 0 && (
        <Alert>
          <WarningCircle weight="fill" />
          {money(card.overLimit)} acima do limite
        </Alert>
      )}
    </>
  );
};

export default InvoiceSummary;
