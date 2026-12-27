import { useState } from "react";
import styled, { useTheme } from "styled-components";
import { CalendarCheck, CaretRight, Clock, Wallet } from "@phosphor-icons/react";
import { useNavigate } from "react-router-dom";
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
  InvoiceStatementSheet,
  MoneyInput,
  PillButton,
  RetryBanner,
  Stat,
  TotalsGrid,
  TotalsSkeleton,
} from "../../components";
import { localKey } from "../../demo/session";
import { useAsync } from "../../hooks/useAsync";
import { useDevice } from "../../hooks/useDevice";
import { useMonth } from "../../hooks/useMonth";
import { useSheetState } from "../../hooks/useSheetState";
import { appear } from "../../styles/animations";
import { numeric, typography } from "../../styles/typography";
import {
  formatBRL,
  parseMoney,
  todayISODate,
} from "../../utils/format";
import { media } from "../../styles/medias";
import AgendaCalendar, { EntryAmount, MiniCalendar } from "./Calendar";
import {
  entryMeta,
  entryPath,
  loadAgendaData,
  openAmount,
  type AgendaEntry,
} from "./data";
import { kindInfo } from "./kinds";
import {
  dayAmount,
  dayLabel,
  dayStatus,
  entryStatus,
  palette,
  type DayStatus,
} from "./palette";
import { useMoney } from "../../hooks/useMoney";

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

const DaySection = styled.li<{ $i: number }>`
  ${appear}
  animation-delay: ${({ $i }) => Math.min($i, 12) * 40}ms;
`;

const DayHead = styled.div<{ $color: string }>`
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
    color: ${({ $color }) => $color};
    font-weight: 600;
  }

  .sum {
    ${typography.subhead}
    ${numeric}
    font-weight: 600;
    white-space: nowrap;
    color: ${({ theme }) => theme.ink.primary};
  }

  @media (max-width: 359px) {
    --card-pad: 14px;
    gap: 0.4rem;

    .date {
      gap: 4px;
      letter-spacing: 0;
    }
  }
`;

const EntryRow = styled(InsetRow)<{ $paid: boolean }>`
  min-height: 56px;
  gap: 0.6rem;
  padding-inline: var(--card-pad, 20px);
  cursor: pointer;
  transition: background-color 0.2s ease;

  &:active {
    background: ${({ theme }) => theme.colors.fill};
  }

  &:focus-visible {
    outline-offset: -3px;
  }

  & + &::before {
    left: calc(var(--card-pad, 20px) + 40px);
  }

  @media (max-width: 359px) {
    --card-pad: 14px;
    gap: 0.5rem;

    > svg {
      display: none;
    }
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
    color: ${({ theme, $paid }) => ($paid ? theme.ink.secondary : theme.ink.primary)};
  }

  .meta {
    ${typography.footnote}
    ${numeric}
    display: flex;
    flex-wrap: wrap;
    max-height: 1.38em;
    overflow: hidden;
    color: ${({ theme }) => theme.ink.secondary};
  }

  .meta span {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .meta .danger {
    color: ${({ theme }) => theme.semantic.negative};
    font-weight: 600;
  }

  .meta .warning {
    color: ${({ theme }) => theme.semantic.warning};
    font-weight: 600;
  }

  > svg {
    font-size: 0.85rem;
    color: ${({ theme }) => theme.ink.tertiary};
  }
`;

const Top = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1rem;

  ${media.desktop} {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
    align-items: stretch;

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

const readHave = (month: string) => {
  const saved = JSON.parse(localStorage.getItem(localKey(HAVE_KEY)) || "{}");
  return saved[month] ? formatBRL(saved[month]) : "";
};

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
    () => loadAgendaData(month),
    [month],
    "agenda",
  );
  const [typed, setTyped] = useState<{ month: string; value: string }>();
  const have = typed?.month === month ? typed.value : readHave(month);
  const [invoice, setInvoice, invoiceClosing] = useSheetState<AgendaEntry>();

  const openEntry = (e: AgendaEntry) =>
    e.kind === "card" ? setInvoice(e) : navigate(entryPath(e));

  const saveHave = (masked: string) => {
    setTyped({ month, value: masked });
    const saved = JSON.parse(localStorage.getItem(localKey(HAVE_KEY)) || "{}");
    saved[month] = parseMoney(masked);
    localStorage.setItem(localKey(HAVE_KEY), JSON.stringify(saved));
  };

  const entries = data?.entries ?? [];
  const cardsMissing = !!data && data.cards === null;
  const groups = new Map<string, AgendaEntry[]>();
  entries.forEach((e) => {
    const key = e.day ?? "sem-data";
    groups.set(key, [...(groups.get(key) ?? []), e]);
  });
  const days = [...groups.keys()].sort((a, b) =>
    a === "sem-data" ? 1 : b === "sem-data" ? -1 : a.localeCompare(b),
  );

  const total = entries.reduce((acc, e) => acc + (e.onCard ? 0 : e.amount), 0);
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

      {cardsMissing && (
        <RetryBanner busy={loading} onRetry={reload}>
          As faturas dos cartões não carregaram e não estão nestes totais.
        </RetryBanner>
      )}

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
          <AgendaCalendar
            month={month}
            entries={entries}
            today={today}
            onOpenInvoice={setInvoice}
          />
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
                const sum = dayAmount(list);
                const status = statusOf(day, list);
                const onCard = list.every((e) => e.onCard);
                const flagged = status !== "upcoming" && status !== "nodate";
                return (
                  <DaySection key={day} $i={i}>
                    <DayHead $color={onCard ? palette.nodate.color : palette[status].color}>
                      <span className="date">
                        {day === "sem-data" ? (
                          <strong>Sem data</strong>
                        ) : (
                          <>
                            <strong>{day.slice(8, 10)}</strong>· {weekday(day)}
                          </>
                        )}
                        {flagged && <span className="status">· {dayLabel(status, list)}</span>}
                      </span>
                      <span className="sum">{money(sum)}</span>
                    </DayHead>
                    <InsetGroup>
                      {list.map((e) => {
                        const kind = kindInfo[e.kind];
                        const status = entryStatus(e);
                        return (
                          <EntryRow
                            key={e.id}
                            as="button"
                            $paid={e.paid && !e.onCard}
                            onClick={() => openEntry(e)}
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
                                <span className={status?.tone}>
                                  {e.kind === "card" && status ? status.label : kind.label}
                                </span>
                                {e.kind !== "card" && status && (
                                  <span>&nbsp;· {status.label}</span>
                                )}
                                {entryMeta(e).map((part) => (
                                  <span key={part}>&nbsp;· {part}</span>
                                ))}
                              </span>
                            </span>
                            <EntryAmount entry={e} />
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

      {invoice?.creditCardId && invoice.bank && (
        <InvoiceStatementSheet
          cardId={invoice.creditCardId}
          bank={invoice.bank}
          month={month}
          closing={invoiceClosing}
          onClose={() => setInvoice(null)}
          footer={
            <PillButton
              type="button"
              $full
              onClick={() => navigate(entryPath(invoice))}
            >
              Abrir cartão
            </PillButton>
          }
        />
      )}
    </AppLayout>
  );
};

export default Agenda;
