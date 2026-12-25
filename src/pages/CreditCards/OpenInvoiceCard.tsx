import styled from "styled-components";
import { Bank, Receipt, Repeat, ShoppingBag } from "@phosphor-icons/react";
import {
  Amount,
  Badge,
  Card,
  IconTile,
  ItemMain,
  ItemMeta,
  ItemTitle,
  List,
  ListItem,
  Metric,
  MetricRow,
} from "../../components";
import { useMoney } from "../../hooks/useMoney";
import type { OpenInvoice } from "../../interfaces/creditCard";
import { typography } from "../../styles/typography";
import {
  joinMeta,
  periodLabel,
  shortDate,
  todayISODate,
} from "../../utils/format";
import { invoiceStatusInfo } from "../../utils/invoice";

const Head = styled.header`
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 3px 0.75rem;

  h2 {
    ${typography.headline}
    font-size: 1.125rem;
    letter-spacing: -0.02em;
  }

  p {
    ${typography.subhead}
    grid-column: 1 / -1;
    color: ${({ theme }) => theme.ink.secondary};
  }
`;

const Empty = styled.p`
  ${typography.subhead}
  color: ${({ theme }) => theme.ink.secondary};
`;

const OpenInvoiceCard = ({ invoice }: { invoice: OpenInvoice }) => {
  const money = useMoney();
  const status = invoiceStatusInfo(invoice.status);
  const today = todayISODate();
  const { supplies, subscriptions, expenses, debts } = invoice.items;
  const rows = [
    ...supplies.map((s) => ({
      id: s.id,
      title: s.title,
      amount: s.amount,
      day: s.spentAt,
      meta: joinMeta(s.spentAt && shortDate(s.spentAt), s.spendingCategory),
      tone: "warning" as const,
      icon: <ShoppingBag weight="fill" />,
    })),
    ...subscriptions.map((s) => {
      const day = s.chargeDate?.slice(0, 10) ?? null;
      return {
        id: `${s.id}-${s.billingMonth}`,
        title: s.title,
        amount: s.amount,
        day,
        meta: joinMeta(
          day && shortDate(day),
          day && day > today ? "Assinatura prevista" : "Assinatura",
        ),
        tone: "teal" as const,
        icon: <Repeat weight="fill" />,
      };
    }),
    ...expenses.map((e) => ({
      id: e.id,
      title: e.title,
      amount: e.amount,
      day: e.dueDate?.slice(0, 10) ?? null,
      meta: joinMeta(e.dueDate && shortDate(e.dueDate), "Conta"),
      tone: "neutral" as const,
      icon: <Receipt weight="fill" />,
    })),
    ...debts.map((d) => ({
      id: d.id,
      title: d.title,
      amount: d.amount,
      day: d.dueDate?.slice(0, 10) ?? null,
      meta: joinMeta(
        d.dueDate && shortDate(d.dueDate),
        d.installmentNumber && d.installmentTotal
          ? `Parcela ${d.installmentNumber}/${d.installmentTotal}`
          : "Dívida",
      ),
      tone: "danger" as const,
      icon: <Bank weight="fill" />,
    })),
  ].sort((a, b) => (b.day ?? "").localeCompare(a.day ?? ""));

  return (
    <Card>
      <Head>
        <h2>Fatura em aberto</h2>
        {status && <Badge $tone={status.tone}>{status.label}</Badge>}
        <p>
          {joinMeta(
            periodLabel(invoice.cycleStart, invoice.cycleEnd),
            `vence ${shortDate(invoice.dueDate)}`,
          )}
        </p>
      </Head>
      <MetricRow>
        <Metric label="Total" value={money(invoice.total)} />
        <Metric label="Restante" value={money(invoice.remaining)} />
      </MetricRow>
      {rows.length === 0 ? (
        <Empty>Nenhum lançamento neste ciclo.</Empty>
      ) : (
        <List>
          {rows.map((row) => (
            <ListItem key={row.id}>
              <IconTile $tone={row.tone} $size={30}>
                {row.icon}
              </IconTile>
              <ItemMain as="div">
                <ItemTitle>{row.title}</ItemTitle>
                <ItemMeta>
                  <span>{row.meta}</span>
                </ItemMeta>
              </ItemMain>
              <Amount>{money(row.amount)}</Amount>
            </ListItem>
          ))}
        </List>
      )}
    </Card>
  );
};

export default OpenInvoiceCard;
