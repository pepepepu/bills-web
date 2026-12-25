import styled, { css, keyframes } from "styled-components";
import {
  CalendarSlash,
  CreditCard,
  HandCoins,
  Receipt,
  Repeat,
} from "@phosphor-icons/react";
import { Amount, Badge, PillButton, Sheet } from "../../components";
import { useAuth } from "../../hooks/useAuth";
import { useSheetState } from "../../hooks/useSheetState";
import { numeric, typography } from "../../styles/typography";
import { cycleRange, formatDate } from "../../utils/format";
import { openAmount, type AgendaEntry } from "./index";
import {
  badgeTone,
  dayAmount,
  dayLabel,
  dayStatus,
  entryStatus,
  palette,
} from "./palette";
import { useMoney } from "../../hooks/useMoney";

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const WEEK_INITIALS = ["D", "S", "T", "Q", "Q", "S", "S"];

export const kindInfo = {
  expense: { label: "Conta", icon: <Receipt weight="fill" />, color: "var(--cat-expense)", to: "/contas" },
  debt: { label: "Dívida", icon: <HandCoins weight="fill" />, color: "var(--cat-debt)", to: "/dividas" },
  subscription: { label: "Assinatura", icon: <Repeat weight="fill" />, color: "var(--cat-subscription)", to: "/assinaturas" },
  card: { label: "Cartão", icon: <CreditCard weight="fill" />, color: "var(--cat-card)", to: "/cartoes" },
} as const;

const itemsLabel = (count: number) => `${count} ${count === 1 ? "item" : "itens"}`;

export const entryMeta = (e: AgendaEntry) => {
  if (e.kind !== "card") return [];
  return [e.period, e.itemCount ? itemsLabel(e.itemCount) : ""].filter(
    (part): part is string => !!part,
  );
};

const AmountBox = styled.span`
  ${numeric}
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  flex-shrink: 0;
  white-space: nowrap;
  font-weight: 600;
  color: ${({ theme }) => theme.ink.primary};

  small {
    ${typography.caption}
    font-weight: 400;
    color: ${({ theme }) => theme.ink.secondary};
  }
`;

export const EntryAmount = ({ entry }: { entry: AgendaEntry }) => {
  const money = useMoney();
  const open = openAmount(entry);
  if (entry.kind !== "card")
    return <AmountBox>{money(entry.paid ? entry.amount : open)}</AmountBox>;
  return (
    <AmountBox>
      {money(open)}
      {entry.amount !== open && <small>de {money(entry.amount)}</small>}
    </AmountBox>
  );
};

const cellIn = keyframes`
  from { opacity: 0; transform: translateY(6px); }
  to   { opacity: 1; transform: none; }
`;

const WeekRow = styled.div`
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
`;

const WeekDay = styled.span<{ $weekend?: boolean }>`
  padding: 0 0.6rem 0.4rem;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  text-align: right;
  color: ${({ theme, $weekend }) => ($weekend ? theme.ink.secondary : theme.ink.primary)};
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  border-top: 1px solid ${({ theme }) => theme.colors.separator};
  border-left: 1px solid ${({ theme }) => theme.colors.separator};
  border-radius: 14px;
  overflow: hidden;
`;

const cellBox = css`
  min-height: 108px;
  border-right: 1px solid ${({ theme }) => theme.colors.separator};
  border-bottom: 1px solid ${({ theme }) => theme.colors.separator};
`;

const Cell = styled.button<{
  $has: boolean;
  $late: boolean;
  $today: boolean;
  $selected: boolean;
  $muted: boolean;
  $i: number;
}>`
  ${cellBox}
  position: relative;
  padding: 6px 8px 8px;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 3px;
  text-align: left;
  background: ${({ $has, theme }) => ($has ? theme.colors.fill : "transparent")};
  box-shadow: ${({ $selected }) =>
    $selected ? "inset 0 0 0 2px var(--accent-soft)" : "none"};
  animation: ${cellIn} 0.4s ${({ theme }) => theme.motion.spring} both;
  animation-delay: ${({ $i }) => Math.min($i, 34) * 8}ms;
  transition: background-color 0.2s ease;
  cursor: ${({ $has }) => ($has ? "pointer" : "default")};

  &:hover:not(:disabled) {
    background: ${({ theme }) => theme.colors.fillStrong};
  }

  .head {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 4px;
  }

  .mon {
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: ${({ theme }) => theme.ink.secondary};
  }

  .num {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 24px;
    height: 24px;
    padding: 0 4px;
    border-radius: 9999px;
    font-size: 0.8125rem;
    font-weight: ${({ $today }) => ($today ? 600 : 500)};
    font-variant-numeric: tabular-nums;
    color: ${({ theme, $today, $muted }) =>
      $today ? theme.ink.onAccent : $muted ? theme.ink.secondary : theme.ink.primary};
    background: ${({ theme, $today }) => ($today ? theme.accent.fill : "transparent")};
  }

  .total {
    margin-top: auto;
    font-size: 0.75rem;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    text-align: right;
    color: ${({ theme, $late }) => ($late ? theme.semantic.negative : theme.ink.secondary)};
  }
`;

const Blank = styled.span`
  ${cellBox}
`;

const Chip = styled.span<{ $color: string; $paid: boolean }>`
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  font-size: 0.75rem;
  line-height: 1.35;
  color: ${({ theme, $paid }) => ($paid ? theme.ink.secondary : theme.ink.primary)};
  text-decoration: ${({ $paid }) => ($paid ? "line-through" : "none")};

  i {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    flex-shrink: 0;
    background: ${({ $color }) => $color};
  }

  span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

const More = styled.span`
  padding-left: 11px;
  font-size: 0.6875rem;
  color: ${({ theme }) => theme.ink.secondary};
`;

const NoDateButton = styled.button`
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.55rem 0.9rem;
  border-radius: 9999px;
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  color: ${({ theme }) => theme.colors.text.secondary};
  background: ${palette.nodate.soft};
  border: 1px dashed ${palette.nodate.color}66;
  transition: transform 0.3s ${({ theme }) => theme.motion.spring};

  svg {
    font-size: 1.1rem;
  }

  &:hover {
    transform: translateY(-2px);
  }
`;

const rowIn = keyframes`
  from { opacity: 0; transform: translateX(-10px); }
  to   { opacity: 1; transform: none; }
`;

const DayHead = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
`;

const DayList = styled.ul`
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
`;

const DayRow = styled.li<{ $i: number; $paid: boolean }>`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.7rem 0.8rem;
  border-radius: 16px;
  background: ${({ theme }) => theme.colors.glassStrong};
  border: 0.5px solid ${({ theme }) => theme.colors.glassEdge};
  animation: ${rowIn} 0.45s ${({ theme }) => theme.motion.spring} both;
  animation-delay: ${({ $i }) => 120 + $i * 50}ms;

  .text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 0.1rem;
  }

  strong {
    color: ${({ theme, $paid }) => ($paid ? theme.ink.secondary : theme.ink.primary)};
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    text-decoration: ${({ $paid }) => ($paid ? "line-through" : "none")};
  }
`;

const KindIcon = styled.span<{ $color: string }>`
  width: 36px;
  height: 36px;
  border-radius: 50%;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--ink-on-accent);
  font-size: 1.05rem;
  background: ${({ $color }) => $color};
  box-shadow: 0 4px 10px ${({ $color }) => $color}40;
`;

const Detail = styled.span`
  font-size: ${({ theme }) => theme.fontSizes.sm};
  color: ${({ theme }) => theme.ink.secondary};
`;

const DayTotal = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-weight: ${({ theme }) => theme.fontWeights.bold};
`;

const longDate = (day: string) => {
  const label = new Date(`${day}T12:00:00`).toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
  });
  return label.charAt(0).toUpperCase() + label.slice(1);
};

const monthAbbr = (day: string) =>
  new Date(`${day}T12:00:00`)
    .toLocaleDateString("pt-BR", { month: "short" })
    .replace(".", "");

const useCycleDays = (month: string) => {
  const { user } = useAuth();
  const { start, end } = cycleRange(month, user?.cycleStartDay ?? 1);
  const first = new Date(`${start}T12:00:00`);
  const days: string[] = [];
  for (const d = new Date(first); d.toISOString().slice(0, 10) <= end; d.setDate(d.getDate() + 1)) {
    days.push(d.toISOString().slice(0, 10));
  }
  return { start, end, days, firstWeekday: first.getDay() };
};

export const groupByDay = (entries: AgendaEntry[]) => {
  const byDay = new Map<string, AgendaEntry[]>();
  entries.forEach((e) => {
    const key = e.day ?? "sem-data";
    byDay.set(key, [...(byDay.get(key) ?? []), e]);
  });
  return byDay;
};

interface CalendarProps {
  month: string;
  entries: AgendaEntry[];
  today: string;
}

interface AgendaCalendarProps extends CalendarProps {
  onOpenInvoice: (entry: AgendaEntry) => void;
}

const AgendaCalendar = ({
  month,
  entries,
  today,
  onOpenInvoice,
}: AgendaCalendarProps) => {
  const money = useMoney();
  const [open, setOpen, closing] = useSheetState<string>();
  const byDay = groupByDay(entries);
  const { start, end, days, firstWeekday } = useCycleDays(month);
  const trailing = (7 - ((firstWeekday + days.length) % 7)) % 7;
  const undated = byDay.get("sem-data") ?? [];
  const outside = [...byDay.keys()].filter(
    (k) => k !== "sem-data" && (k < start || k > end),
  );

  const openList = open ? (byDay.get(open) ?? []) : [];
  const openStatus = open ? dayStatus(open, openList, today) : "upcoming";
  const openTotal = dayAmount(openList);

  return (
    <>
      <WeekRow>
        {WEEKDAYS.map((d, i) => (
          <WeekDay key={d} $weekend={i === 0 || i === 6}>
            {d}
          </WeekDay>
        ))}
      </WeekRow>
      <Grid>
        {Array.from({ length: firstWeekday }, (_, i) => (
          <Blank key={`b${i}`} aria-hidden />
        ))}
        {days.map((day, i) => {
          const list = byDay.get(day) ?? [];
          const status = list.length ? dayStatus(day, list, today) : null;
          const total = dayAmount(list);
          return (
            <Cell
              key={day}
              type="button"
              $has={!!status}
              $late={status === "late"}
              $today={day === today}
              $selected={open === day}
              $muted={!status}
              $i={i}
              disabled={!status}
              aria-label={
                status
                  ? `${formatDate(day)}: ${itemsLabel(list.length)}, ${money(total)}, ${dayLabel(status, list)}`
                  : formatDate(day)
              }
              onClick={() => status && setOpen(day)}
            >
              <span className="head">
                {(i === 0 || day.endsWith("-01")) && (
                  <span className="mon">{monthAbbr(day)}</span>
                )}
                <span className="num">{Number(day.slice(8))}</span>
              </span>
              {list.slice(0, 3).map((e) => (
                <Chip key={e.id} $color={kindInfo[e.kind].color} $paid={e.paid && !e.onCard}>
                  <i />
                  <span>{e.title}</span>
                </Chip>
              ))}
              {list.length > 3 && <More>+{list.length - 3} mais</More>}
              {status && <span className="total">{money(total)}</span>}
            </Cell>
          );
        })}
        {Array.from({ length: trailing }, (_, i) => (
          <Blank key={`t${i}`} aria-hidden />
        ))}
      </Grid>

      {(undated.length > 0 || outside.length > 0) && (
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          {undated.length > 0 && (
            <NoDateButton type="button" onClick={() => setOpen("sem-data")}>
              <CalendarSlash weight="bold" aria-label="Sem data" />
              {undated.length} sem data · {money(dayAmount(undated))}
            </NoDateButton>
          )}
          {outside.map((day) => (
            <NoDateButton key={day} type="button" onClick={() => setOpen(day)}>
              {formatDate(day)} · {byDay.get(day)?.length} item(ns)
            </NoDateButton>
          ))}
        </div>
      )}

      {open && (
        <Sheet
          title={open === "sem-data" ? "Sem data" : longDate(open)}
          onClose={() => setOpen(null)}
          closing={closing}
          footer={
            <DayTotal>
              <span>Total do dia</span>
              <Amount>{money(openTotal)}</Amount>
            </DayTotal>
          }
        >
          <DayHead>
            <Badge $tone={openList.every((e) => e.onCard) ? "neutral" : badgeTone[openStatus]}>{dayLabel(openStatus, openList)}</Badge>
            <Detail>{itemsLabel(openList.length)}</Detail>
          </DayHead>
          <DayList>
            {openList.map((e, i) => {
              const status = entryStatus(e);
              return (
                <DayRow key={e.id} $i={i} $paid={e.paid && !e.onCard}>
                  <KindIcon $color={kindInfo[e.kind].color}>
                    {kindInfo[e.kind].icon}
                  </KindIcon>
                  <span className="text">
                    <strong>{e.title}</strong>
                    <Detail>
                      {[kindInfo[e.kind].label, ...entryMeta(e)].join(" · ")}
                    </Detail>
                  </span>
                  {status && <Badge $tone={status.tone}>{status.label}</Badge>}
                  <EntryAmount entry={e} />
                  {e.kind === "card" && (
                    <PillButton
                      type="button"
                      $small
                      $variant="ghost"
                      onClick={() => {
                        setOpen(null);
                        onOpenInvoice(e);
                      }}
                    >
                      Extrato
                    </PillButton>
                  )}
                </DayRow>
              );
            })}
          </DayList>
        </Sheet>
      )}
    </>
  );
};

const MiniGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  row-gap: 2px;
`;

const MiniWeekDay = styled.span`
  padding-bottom: 6px;
  font-size: 11px;
  font-weight: 600;
  text-align: center;
  color: ${({ theme }) => theme.ink.secondary};
`;

const MiniDay = styled.button<{ $today: boolean; $selected: boolean }>`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  padding: 2px 0 4px;
  -webkit-tap-highlight-color: transparent;

  .num {
    width: 34px;
    height: 34px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 0.9375rem;
    font-weight: ${({ $today, $selected }) => ($today || $selected ? 600 : 400)};
    font-variant-numeric: tabular-nums;
    color: ${({ theme, $today, $selected }) =>
      $selected ? theme.ink.onAccent : $today ? theme.accent.ink : theme.ink.primary};
    background: ${({ theme, $selected }) => ($selected ? theme.accent.fill : "transparent")};
    transition:
      background-color 0.2s ease,
      color 0.2s ease,
      transform 0.2s ${({ theme }) => theme.motion.spring};
  }

  &:active .num {
    transform: scale(0.9);
  }

  .dots {
    display: flex;
    gap: 3px;
    height: 4px;
  }

  .dots i {
    width: 4px;
    height: 4px;
    border-radius: 50%;
  }
`;

interface MiniCalendarProps extends CalendarProps {
  selected: string | null;
  onSelect: (day: string | null) => void;
}

export const MiniCalendar = ({
  month,
  entries,
  today,
  selected,
  onSelect,
}: MiniCalendarProps) => {
  const byDay = groupByDay(entries);
  const { days, firstWeekday } = useCycleDays(month);

  return (
    <MiniGrid>
      {WEEK_INITIALS.map((d, i) => (
        <MiniWeekDay key={i}>{d}</MiniWeekDay>
      ))}
      {Array.from({ length: firstWeekday }, (_, i) => (
        <span key={`b${i}`} aria-hidden />
      ))}
      {days.map((day) => {
        const list = byDay.get(day) ?? [];
        const kinds = [...new Set(list.map((e) => e.kind))];
        const isSelected = selected === day;
        return (
          <MiniDay
            key={day}
            type="button"
            $today={day === today}
            $selected={isSelected}
            aria-pressed={isSelected}
            aria-label={`${formatDate(day)}${list.length ? `, ${itemsLabel(list.length)}` : ""}`}
            onClick={() => onSelect(isSelected ? null : day)}
          >
            <span className="num">{Number(day.slice(8))}</span>
            <span className="dots">
              {kinds.map((k) => (
                <i key={k} style={{ background: kindInfo[k].color }} />
              ))}
            </span>
          </MiniDay>
        );
      })}
    </MiniGrid>
  );
};

export default AgendaCalendar;
