import { useEffect, useState } from "react";
import styled, { useTheme } from "styled-components";
import { CalendarCheck, CaretRight, Clock, Wallet } from "@phosphor-icons/react";
import { useNavigate } from "react-router-dom";
import { getBank, type BankSlug } from "../../config/banks";
import { loadCreditCardsSummary } from "../../services/creditCards";
import type { CreditCardsSummary } from "../../interfaces/creditCard";
import type {
  Debt,
  Expense,
  MonthSubscription,
} from "../../interfaces/finance";
import { isoDay, linkedChecker } from "../../utils/creditCards";
import {
  AppLayout,
  Card,
  CardAction,
  CardTitle,
  EmptyState,
  ErrorBanner,
  CardSkeleton,
  Field,
  InsetGroup,
  InsetRow,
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
import { appear } from "../../styles/animations";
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
import AgendaCalendar, { MiniCalendar, entryMeta, kindInfo } from "./Calendar";
import { dayStatus, palette, type DayStatus } from "./palette";
import { useMoney } from "../../hooks/useMoney";

export interface AgendaEntry {
  id: string;
  kind: "expense" | "debt" | "subscription" | "card";
  title: string;
  amount: number;
  day: string | null;
  paid: boolean;
  postponed: boolean;
  paidAmount?: number;
  bank?: BankSlug;
  creditCardId?: string;
  itemCount?: number;
}

export const openAmount = (e: AgendaEntry) =>
  e.paid ? 0 : Math.max(0, e.amount - (e.paidAmount ?? 0));

export async function loadAgendaData(month: string) {
  const [expenses, debts, subscriptions, cards] = await Promise.all([
    listExpenses(month),
    listDebts(month),
    listSubscriptions(month),
    loadCreditCardsSummary(month),
  ]);
  return buildAgendaData(expenses, debts, subscriptions, cards);
}

/** Junta os dados já buscados (por mês ou pelo /month-flow) na agenda. */
export function buildAgendaData(
  expenses: Expense[],
  debts: Debt[],
  subscriptions: MonthSubscription[],
  cards: CreditCardsSummary | null,
) {
  const linked = linkedChecker(cards);
  const entries: AgendaEntry[] = [
    ...expenses
      .filter((e) => !linked("expense", e))
      .map((e) => ({
        id: e.id,
        kind: "expense" as const,
        title: e.title,
        amount: toNumber(e.amount),
        day: e.dueDate ? e.dueDate.slice(0, 10) : null,
        paid: isExpensePaid(e),
        postponed: false,
      })),
    ...debts
      .filter((d) => isDebtActive(d) && !linked("debt", d))
      .map((d) => ({
        id: d.id,
        kind: "debt" as const,
        title: debtInstallment(d).name,
        amount: toNumber(d.amount),
        day: d.dueDate ? d.dueDate.slice(0, 10) : null,
        paid: isDebtPaid(d),
        postponed: d.status === "postponed",
      })),
    ...subscriptions
      .filter((s) => !linked("subscription", s))
      .map((s) => ({
        id: s.id,
        kind: "subscription" as const,
        title: s.title,
        amount: toNumber(s.amount),
        day: s.dueDate.slice(0, 10),
        paid: s.paid,
        postponed: false,
      })),
    ...(cards?.agenda ?? []).map((c) => {
      const amount = Math.max(toNumber(c.invoice), toNumber(c.paid));
      return {
        id: `card-${c.creditCardId}`,
        kind: "card" as const,
        title: `Fatura ${getBank(c.bank).name}`,
        amount,
        paidAmount: Math.min(amount, toNumber(c.paid)),
        day: isoDay(c.date),
        paid: toNumber(c.remaining) <= 0,
        postponed: false,
        bank: c.bank,
        creditCardId: c.creditCardId,
        itemCount: c.items.length,
      };
    }),
  ];
  return { entries, cards };
}

export const loadAgenda = async (month: string): Promise<AgendaEntry[]> =>
  (await loadAgendaData(month)).entries;

export const entryPath = (e: AgendaEntry) =>
  e.kind === "card" && e.creditCardId
    ? `/cartoes?cartao=${e.creditCardId}`
    : kindInfo[e.kind].to;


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
  width: 100%;
  border-radius: 9999px;
  background: var(--positive-fill);
  transform: scaleX(${({ $pct }) => $pct / 100});
  transform-origin: left center;
  transition: transform 0.8s ${({ theme }) => theme.motion.spring};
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
  ${appear}
  animation-delay: ${({ $i }) => Math.min($i, 12) * 40}ms;
  opacity: ${({ $paid }) => ($paid ? 0.6 : 1)};
`;

const DayHead = styled.div<{ $status: DayStatus }>`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0 var(--card-pad, 20px) 8px;

  .date {
    ${typography.footnote}
    display: inline-flex;
    align-items: baseline;
    gap: 6px;
    white-space: nowrap;
    color: ${({ theme }) => theme.ink.secondary};
    text-transform: uppercase;
    letter-spacing: 0.04em;
    font-weight: 500;
  }

  .date strong {
    ${numeric}
    font-size: 1.0625rem;
    font-weight: 600;
    letter-spacing: -0.01em;
    color: ${({ theme }) => theme.ink.primary};
  }

  .status {
    color: ${({ $status }) => palette[$status].color};
    font-weight: 600;
  }

  .sum {
    ${typography.subhead}
    ${numeric}
    font-weight: 600;
    white-space: nowrap;
    color: ${({ theme }) => theme.ink.primary};
  }
`;

const EntryRow = styled(InsetRow)<{ $paid: boolean }>`
  min-height: 56px;
  padding-inline: var(--card-pad, 20px);
  cursor: pointer;
  transition: background-color 0.2s ease;

  &:active {
    background: ${({ theme }) => theme.colors.fill};
  }

  & + &::before {
    left: calc(var(--card-pad, 20px) + 42px);
  }

  .icon {
    width: 30px;
    height: 30px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    font-size: 0.95rem;
  }

  .text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 1px;
  }

  .title {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-weight: 500;
    text-decoration: ${({ $paid }) => ($paid ? "line-through" : "none")};
    opacity: ${({ $paid }) => ($paid ? 0.55 : 1)};
  }

  .meta {
    ${typography.footnote}
    color: ${({ theme }) => theme.ink.secondary};
  }

  .value {
    ${numeric}
    font-weight: 600;
    white-space: nowrap;
    color: ${({ theme }) => theme.ink.primary};
  }

  > svg {
    font-size: 0.85rem;
    color: ${({ theme }) => theme.ink.tertiary};
  }
`;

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
  const money = useMoney();
  const theme = useTheme();
  const { month } = useMonth();
  const { isDesktop } = useDevice();
  const navigate = useNavigate();
  const [pick, setPick] = useState<{ month: string; day: string | null }>();
  const selected = pick?.month === month ? pick.day : null;
  const setSelected = (day: string | null) => setPick({ month, day });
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
  const toPay = entries.reduce((acc, e) => acc + openAmount(e), 0);
  const paidValue = total - toPay;
  const pct = total > 0 ? Math.round((paidValue / total) * 100) : 0;
  const haveValue = parseMoney(have);
  const missing = toPay - haveValue;
  const today = todayISODate();

  const statusOf = (day: string, list: AgendaEntry[]) =>
    dayStatus(day, list, today);
  const visibleDays = selected ? days.filter((d) => d === selected) : days;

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
              <strong>{money(toPay)}</strong>
            </Stat>
            <Stat $highlight>
              <small>
                <Wallet weight="fill" /> {missing > 0 ? "Vai faltar" : "Vai sobrar"}
              </small>
              <strong>{money(Math.abs(missing))}</strong>
            </Stat>
          </TotalsGrid>
        )}

        <Card>
          <CardTitle>Progresso do mês</CardTitle>
          <ProgressHead>
            <span>
              Pago <strong>{money(paidValue)}</strong> de {money(total)}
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
        <CardSkeleton rows={4} />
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
      ) : (
        <>
          <Card>
            <CardTitle
              action={
                selected && (
                  <CardAction type="button" onClick={() => setSelected(null)}>
                    Ver mês inteiro
                  </CardAction>
                )
              }
            >
              Calendário
            </CardTitle>
            <MiniCalendar
              month={month}
              entries={entries}
              today={today}
              selected={selected}
              onSelect={setSelected}
            />
          </Card>
          {visibleDays.length === 0 ? (
            <EmptyState
              key={selected ?? "all"}
              icon={<CalendarCheck />}
              title={selected ? "Nada vence neste dia" : "Nada para pagar neste mês"}
            >
              {selected
                ? "Escolha outro dia no calendário ou toque em Ver mês inteiro."
                : "Contas, dívidas e assinaturas com vencimento aparecem aqui, organizadas por dia."}
            </EmptyState>
          ) : (
            <Days key={selected ?? "all"}>
              {visibleDays.map((day, i) => {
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
                            <strong>{day.slice(8, 10)}</strong>· {weekday(day)}
                          </>
                        )}
                        {flagged && <span className="status">· {palette[status].label}</span>}
                      </span>
                      <span className="sum">{money(sum)}</span>
                    </DayHead>
                    <InsetGroup>
                      {list.map((e) => {
                        const kind = kindInfo[e.kind];
                        return (
                          <EntryRow
                            key={e.id}
                            as="button"
                            $paid={e.paid}
                            onClick={() => navigate(entryPath(e))}
                          >
                            <span
                              className="icon"
                              style={{
                                color: kind.color,
                                background: `color-mix(in srgb, ${kind.color} 14%, transparent)`,
                              }}
                            >
                              {kind.icon}
                            </span>
                            <span className="text">
                              <span className="title">{e.title}</span>
                              <span className="meta">
                                {kind.label}
                                {entryMeta(e, money) ? ` · ${entryMeta(e, money)}` : ""}
                                {e.paid ? " · Pago" : e.postponed ? " · Adiada" : ""}
                              </span>
                            </span>
                            <span className="value">
                              {money(e.paid ? e.amount : openAmount(e))}
                            </span>
                            <CaretRight weight="bold" />
                          </EntryRow>
                        );
                      })}
                    </InsetGroup>
                  </DaySection>
                );
              })}
            </Days>
          )}
        </>
      )}
    </AppLayout>
  );
};

export default Agenda;
