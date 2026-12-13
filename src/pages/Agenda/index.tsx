import { useEffect, useState } from "react";
import styled, { useTheme } from "styled-components";
import { CalendarCheck, Clock, Wallet } from "@phosphor-icons/react";
import {
  AppLayout,
  Card,
  CardTitle,
  EmptyState,
  ErrorBanner,
  Field,
  InsetGroup,
  InsetRow,
  Loading,
  MoneyInput,
  Stat,
  TotalsGrid,
  TotalsSkeleton,
} from "../../components";
import { useAsync } from "../../hooks/useAsync";
import { useDevice } from "../../hooks/useDevice";
import { useMonth } from "../../hooks/useMonth";
import { listDebts } from "../../services/debtServices";
import { listExpenses } from "../../services/expenseServices";
import { listSubscriptions } from "../../services/subscriptionServices";
import { fadeUp } from "../../styles/animations";
import { numeric, typography } from "../../styles/typography";
import {
  debtInstallment,
  formatBRL,
  parseMoney,
  todayISODate,
  toNumber,
} from "../../utils/format";
import { isDebtActive, isDebtPaid, isExpensePaid } from "../../utils/status";
import { media } from "../../styles/medias";
import AgendaCalendar from "./Calendar";
import { dayStatus, palette, type DayStatus } from "./palette";

export interface AgendaEntry {
  id: string;
  kind: "expense" | "debt" | "subscription";
  title: string;
  amount: number;
  day: string | null; // "2026-11-10"
  paid: boolean;
  postponed: boolean;
}

/** Junta contas, dívidas e assinaturas do mês num formato só, para agrupar por dia. */
export async function loadAgenda(month: string): Promise<AgendaEntry[]> {
  const [expenses, debts, subscriptions] = await Promise.all([
    listExpenses(month),
    listDebts(month),
    listSubscriptions(month),
  ]);
  return [
    ...expenses.map((e) => ({
      id: e.id,
      kind: "expense" as const,
      title: e.title,
      amount: toNumber(e.amount),
      day: e.dueDate ? e.dueDate.slice(0, 10) : null,
      paid: isExpensePaid(e),
      postponed: false,
    })),
    ...debts.filter(isDebtActive).map((d) => ({
      id: d.id,
      kind: "debt" as const,
      title: debtInstallment(d).name,
      amount: toNumber(d.amount),
      day: d.dueDate ? d.dueDate.slice(0, 10) : null,
      paid: isDebtPaid(d),
      postponed: d.status === "postponed",
    })),
    ...subscriptions.map((s) => ({
      id: s.id,
      kind: "subscription" as const,
      title: s.title,
      amount: toNumber(s.amount),
      day: s.dueDate.slice(0, 10),
      paid: s.paid,
      postponed: false,
    })),
  ];
}


const Progress = styled.div`
  position: relative;
  height: 6px;
  border-radius: 9999px;
  background: ${({ theme }) => theme.colors.fill};
  overflow: hidden;
`;

const ProgressFill = styled.span<{ $pct: number }>`
  position: absolute;
  inset: 0 auto 0 0;
  width: ${({ $pct }) => $pct}%;
  border-radius: 9999px;
  background: var(--positive-fill);
  transition: width 0.8s ${({ theme }) => theme.motion.spring};
`;

const ProgressHead = styled.div`
  ${typography.subhead}
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.75rem;
  color: ${({ theme }) => theme.ink.secondary};

  strong {
    ${numeric}
    color: ${({ theme }) => theme.ink.primary};
    font-weight: 600;
  }
`;

const Legend = styled.div`
  ${typography.caption}
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem 0.9rem;
  color: ${({ theme }) => theme.ink.secondary};

  span {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
  }

  i {
    width: 7px;
    height: 7px;
    border-radius: 9999px;
  }
`;

const Days = styled.ol`
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
`;

const DaySection = styled.li<{ $i: number; $paid: boolean }>`
  animation: ${fadeUp} 0.5s ${({ theme }) => theme.motion.spring} both;
  animation-delay: ${({ $i }) => Math.min($i, 12) * 40}ms;
  opacity: ${({ $paid }) => ($paid ? 0.6 : 1)};
`;

const DayHead = styled.div<{ $status: DayStatus }>`
  ${typography.footnote}
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0 1rem 0.4rem;
  color: ${({ theme }) => theme.ink.secondary};
  text-transform: uppercase;
  letter-spacing: 0.04em;

  .date {
    display: inline-flex;
    align-items: baseline;
    gap: 0.4rem;
    white-space: nowrap;
  }

  .date strong {
    font-weight: 600;
    color: ${({ theme }) => theme.ink.primary};
  }

  .status {
    color: ${({ $status }) => palette[$status].color};
    font-weight: 600;
  }

  .sum {
    ${numeric}
    text-transform: none;
    letter-spacing: 0;
    white-space: nowrap;
  }
`;

const EntryRow = styled(InsetRow)<{ $paid: boolean }>`
  min-height: 46px;

  .title {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    text-decoration: ${({ $paid }) => ($paid ? "line-through" : "none")};
  }

  .kind {
    width: 8px;
    height: 8px;
    border-radius: 9999px;
    flex-shrink: 0;
  }

  .value {
    ${numeric}
    color: ${({ theme }) => theme.ink.secondary};
    white-space: nowrap;
  }
`;

const kindColor: Record<AgendaEntry["kind"], string> = {
  expense: "var(--cat-expense)",
  subscription: "var(--cat-subscription)",
  debt: "var(--cat-debt)",
};

/** Desktop: totais e progresso lado a lado. */
const Top = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1rem;

  ${media.desktop} {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
    align-items: stretch;

    /* totais um em cima do outro, ocupando a mesma altura do progresso */
    & > :first-child {
      grid-template-columns: 1fr;
      grid-auto-rows: 1fr;
    }

    & > :first-child > * {
      justify-content: center;
    }
  }
`;

const HAVE_KEY = "@Bills:agenda-have";

const weekday = (day: string) =>
  new Date(`${day}T12:00:00`)
    .toLocaleDateString("pt-BR", { weekday: "short" })
    .replace(".", "");

const Agenda = () => {
  const theme = useTheme();
  const { month } = useMonth();
  const { isDesktop } = useDevice();
  const { data, loading, error, reload } = useAsync(
    () => loadAgenda(month),
    [month],
    "agenda",
  );
  const [have, setHave] = useState("");

  useEffect(() => {
    const saved = JSON.parse(localStorage.getItem(HAVE_KEY) || "{}");
    setHave(saved[month] ? formatBRL(saved[month]) : "");
  }, [month]);

  const saveHave = (masked: string) => {
    setHave(masked);
    const saved = JSON.parse(localStorage.getItem(HAVE_KEY) || "{}");
    saved[month] = parseMoney(masked);
    localStorage.setItem(HAVE_KEY, JSON.stringify(saved));
  };

  const entries = data ?? [];
  const groups = new Map<string, AgendaEntry[]>();
  entries.forEach((e) => {
    const key = e.day ?? "sem-data";
    groups.set(key, [...(groups.get(key) ?? []), e]);
  });
  const days = [...groups.keys()].sort((a, b) =>
    a === "sem-data" ? 1 : b === "sem-data" ? -1 : a.localeCompare(b),
  );

  const total = entries.reduce((acc, e) => acc + e.amount, 0);
  const toPay = entries
    .filter((e) => !e.paid)
    .reduce((acc, e) => acc + e.amount, 0);
  const paidValue = total - toPay;
  const pct = total > 0 ? Math.round((paidValue / total) * 100) : 0;
  const haveValue = parseMoney(have);
  const missing = toPay - haveValue;
  const today = todayISODate();

  const statusOf = (day: string, list: AgendaEntry[]) =>
    dayStatus(day, list, today);

  return (
    <AppLayout title="Agenda" onRefresh={reload}>
      <Top>
        {loading && !data ? (
          <TotalsSkeleton count={2} />
        ) : (
          <TotalsGrid>
            <Stat>
              <small>
                <Clock weight="fill" color={theme.colors.indigo} /> Falta pagar
              </small>
              <strong>{formatBRL(toPay)}</strong>
            </Stat>
            <Stat $highlight>
              <small>
                <Wallet weight="fill" /> {missing > 0 ? "Vai faltar" : "Vai sobrar"}
              </small>
              <strong>{formatBRL(Math.abs(missing))}</strong>
            </Stat>
          </TotalsGrid>
        )}

        <Card>
          <CardTitle>Progresso do mês</CardTitle>
          <ProgressHead>
            <span>
              Pago <strong>{formatBRL(paidValue)}</strong> de {formatBRL(total)}
            </span>
            <strong>{pct}%</strong>
          </ProgressHead>
          <Progress aria-label={`${pct}% pago`}>
            <ProgressFill $pct={pct} />
          </Progress>
          <Field>
            O que eu tenho agora
            <MoneyInput value={have} onChange={saveHave} />
          </Field>
        </Card>
      </Top>

      {error && <ErrorBanner>{error}</ErrorBanner>}

      {loading && !data ? (
        <Loading />
      ) : isDesktop ? (
        <Card>
          <CardTitle>Calendário</CardTitle>
          <Legend>
            {(["late", "today", "upcoming", "paid"] as DayStatus[]).map((s) => (
              <span key={s}>
                <i style={{ background: palette[s].color }} />
                {palette[s].label}
              </span>
            ))}
          </Legend>
          <AgendaCalendar month={month} entries={entries} today={today} />
        </Card>
      ) : days.length === 0 ? (
        <EmptyState
          icon={<CalendarCheck weight="duotone" />}
          tone="indigo"
          title="Nada para pagar neste mês"
        />
      ) : (
        <Days>
          {days.map((day, i) => {
            const list = groups.get(day) ?? [];
            const sum = list.reduce((acc, e) => acc + e.amount, 0);
            const status = statusOf(day, list);
            const flagged = status === "late" || status === "today" || status === "postponed";
            return (
              <DaySection key={day} $i={i} $paid={status === "paid"}>
                <DayHead $status={status}>
                  <span className="date">
                    {day === "sem-data" ? (
                      <strong>Sem data</strong>
                    ) : (
                      <>
                        <strong>{day.slice(8, 10)}</strong>
                        {weekday(day)}
                      </>
                    )}
                    {flagged && <span className="status">· {palette[status].label}</span>}
                  </span>
                  <span className="sum">{formatBRL(sum)}</span>
                </DayHead>
                <InsetGroup>
                  {list.map((e) => (
                    <EntryRow key={e.id} $paid={e.paid}>
                      <span className="kind" style={{ background: kindColor[e.kind] }} />
                      <span className="title">{e.title}</span>
                      <span className="value">{formatBRL(e.amount)}</span>
                    </EntryRow>
                  ))}
                </InsetGroup>
              </DaySection>
            );
          })}
        </Days>
      )}
    </AppLayout>
  );
};

export default Agenda;
