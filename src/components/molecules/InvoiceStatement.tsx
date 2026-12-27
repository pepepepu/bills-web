import type { ReactNode } from "react";
import styled from "styled-components";
import { useMoney } from "../../hooks/useMoney";
import type {
  InvoiceStatementData,
  StatementTermKey,
} from "../../interfaces/creditCard";
import { numeric, typography } from "../../styles/typography";
import {
  debtInstallment,
  joinMeta,
  shortDate,
  todayISODate,
} from "../../utils/format";
import Disclosure from "./Disclosure";
import { Badge } from "./uiStyles";

const Box = styled.div`
  display: flex;
  flex-direction: column;
`;

const Line = styled.span`
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
  width: 100%;

  .sign {
    ${numeric}
    flex-shrink: 0;
    width: 0.9rem;
    font-weight: 600;
    color: ${({ theme }) => theme.ink.secondary};
  }

  .label {
    flex: 1;
    min-width: 0;
    font-weight: 500;
  }

  .count {
    ${typography.footnote}
    margin-left: 0.4rem;
    font-weight: 400;
    color: ${({ theme }) => theme.ink.secondary};
  }

  .value {
    ${numeric}
    flex-shrink: 0;
    font-weight: 600;
    white-space: nowrap;
  }
`;

const Group = styled(Disclosure)`
  border-bottom: 1px solid ${({ theme }) => theme.colors.separator};
`;

const Fixed = styled.div`
  display: flex;
  align-items: center;
  min-height: 48px;
  padding: 0.35rem 0;
  border-bottom: 1px solid ${({ theme }) => theme.colors.separator};

  > span {
    padding-right: calc(0.95rem + 0.75rem);
  }
`;

const Items = styled.ul`
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 0.25rem calc(0.95rem + 0.75rem) 0.9rem 1.4rem;

  li {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 0.75rem;
    ${typography.subhead}
  }

  li > span {
    min-width: 0;
    overflow-wrap: anywhere;
  }

  small {
    ${typography.footnote}
    ${numeric}
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.25rem 0.4rem;
    margin-top: 2px;
    color: ${({ theme }) => theme.ink.secondary};
  }

  b {
    ${numeric}
    flex-shrink: 0;
    font-weight: 500;
    white-space: nowrap;
  }
`;

const Total = styled(Fixed)<{ $last?: boolean }>`
  .label,
  .sign {
    font-weight: 600;
    color: ${({ theme }) => theme.ink.primary};
  }

  ${({ $last }) => $last && "border-bottom: 0;"}

  .credit {
    color: ${({ theme }) => theme.semantic.positive};
  }

  .due {
    color: ${({ theme }) => theme.semantic.warning};
  }
`;

const Equation = styled.p`
  ${typography.subhead}
  ${numeric}
  margin-top: 0.25rem;
  padding: 0.75rem 0.9rem;
  border-radius: 14px;
  background: ${({ theme }) => theme.colors.fill};
  font-weight: 600;

  small {
    ${typography.footnote}
    display: block;
    margin-top: 0.2rem;
    font-weight: 400;
    color: ${({ theme }) => theme.ink.secondary};
  }
`;

const termLabel: Record<StatementTermKey, string> = {
  previousBalance: "saldo de antes do app",
  charges: "fatura",
  coveredByInitialLimit: "já coberto",
  creditCarriedIn: "crédito anterior",
  payments: "pagamentos",
  laterPayments: "pago depois",
};

const resultLabel = {
  credit: "Crédito para a próxima",
  remaining: "Restante",
  settled: "Quitada",
};

interface Row {
  id: string;
  title: string;
  meta: string;
  cents: number;
  badge?: ReactNode;
}

const InvoiceStatement = ({ data }: { data: InvoiceStatementData }) => {
  const format = useMoney();
  const money = (cents: number) => format(cents / 100);
  const { groups, summary } = data;
  const today = todayISODate();

  const charges: { label: string; totalCents: number; rows: Row[] }[] = [
    {
      label: "Gastos",
      totalCents: groups.spendings.totalCents,
      rows: groups.spendings.items.map((s) => ({
        id: s.id,
        title: s.description,
        meta: joinMeta(s.spentAt && shortDate(s.spentAt), s.category),
        cents: s.amountCents,
      })),
    },
    {
      label: "Assinaturas",
      totalCents: groups.subscriptions.totalCents,
      rows: groups.subscriptions.items.map((s) => ({
        id: `${s.id}-${s.chargeDate}`,
        title: s.description,
        meta: s.automatic
          ? `${s.chargeDate <= today ? "Cobrada" : "Prevista"} em ${shortDate(s.chargeDate)}`
          : "Incluída por você",
        cents: s.amountCents,
      })),
    },
    {
      label: "Contas",
      totalCents: groups.expenses.totalCents,
      rows: groups.expenses.items.map((e) => ({
        id: e.id,
        title: e.description,
        meta: joinMeta(
          e.dueDate && `Vence ${shortDate(e.dueDate)}`,
          e.isShared && "Da casa",
        ),
        cents: e.amountCents,
      })),
    },
    {
      label: "Dívidas",
      totalCents: groups.debts.totalCents,
      rows: groups.debts.items.map((d) => {
        const installment = debtInstallment({ ...d, title: d.description });
        return {
          id: d.id,
          title: installment.name,
          meta: joinMeta(
            !!installment.current &&
              `Parcela ${installment.current}/${installment.total}`,
            d.dueDate && shortDate(d.dueDate),
          ),
          cents: d.amountCents,
        };
      }),
    },
  ].filter((g) => g.rows.length > 0);

  const payments: Row[] = groups.payments.items.map((p) => ({
    id: p.id,
    title: p.paidAt ? shortDate(p.paidAt) : "Sem data",
    meta: joinMeta(
      p.linkedDebt?.creditorName && `De ${p.linkedDebt.creditorName}`,
      p.note,
    ),
    cents: p.amountCents,
    badge: p.source === "borrowed" && <Badge $tone="indigo">Emprestado</Badge>,
  }));

  const line = (
    sign: string,
    label: string,
    cents: number,
    count?: number,
    tone?: string,
  ) => (
    <Line>
      <span className="sign" aria-hidden>
        {sign}
      </span>
      <span className="label">
        {label}
        {count !== undefined && <span className="count">{count}</span>}
      </span>
      <span className={`value ${tone ?? ""}`}>{money(cents)}</span>
    </Line>
  );

  const rows = (items: Row[]) => (
    <Items>
      {items.map((item) => (
        <li key={item.id}>
          <span>
            {item.title}
            {(item.meta || item.badge) && (
              <small>
                {item.meta}
                {item.badge}
              </small>
            )}
          </span>
          <b>{money(item.cents)}</b>
        </li>
      ))}
    </Items>
  );

  const fixed = (sign: string, label: string, cents: number) =>
    cents > 0 && <Fixed>{line(sign, label, cents)}</Fixed>;

  const { result, terms } = summary;

  return (
    <Box>
      {charges.map((group) => (
        <Group
          key={group.label}
          title={line("+", group.label, group.totalCents, group.rows.length)}
        >
          {rows(group.rows)}
        </Group>
      ))}
      {fixed("+", "Compras não registradas", summary.unlistedCents ?? 0)}
      <Total>{line("=", "Total da fatura", summary.totalCents)}</Total>
      {fixed("+", "Saldo de antes do app", summary.previousBalanceCents)}
      {fixed(
        "−",
        "Já coberto pelo saldo antigo",
        summary.coveredByInitialLimitCents,
      )}
      {fixed("−", "Crédito anterior", summary.creditCarriedInCents)}
      {payments.length > 0 && (
        <Group
          title={line(
            "−",
            "Pagamentos",
            groups.payments.totalCents,
            payments.length,
          )}
        >
          {rows(payments)}
        </Group>
      )}
      {fixed("−", "Pago em outras faturas", summary.laterPaymentsCents)}
      <Total $last>
        {line(
          "=",
          resultLabel[result.kind],
          result.cents,
          undefined,
          result.kind === "credit"
            ? "credit"
            : result.kind === "remaining"
              ? "due"
              : undefined,
        )}
      </Total>
      {terms.length > 0 && (
        <Equation>
          {terms
            .map(({ sign, cents }, index) =>
              index === 0 && sign === 1
                ? money(cents)
                : `${sign === 1 ? "+" : "−"} ${money(cents)}`,
            )
            .join(" ")}{" "}
          = {money(result.cents)}
          <small>
            {terms
              .map(({ key, sign }, index) =>
                index === 0 && sign === 1
                  ? termLabel[key]
                  : `${sign === 1 ? "+" : "−"} ${termLabel[key]}`,
              )
              .join(" ")}{" "}
            = {resultLabel[result.kind].toLowerCase()}
          </small>
        </Equation>
      )}
    </Box>
  );
};

export default InvoiceStatement;
