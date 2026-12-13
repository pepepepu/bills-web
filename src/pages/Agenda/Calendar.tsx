import styled, { css, keyframes } from "styled-components";
import {
  CalendarSlash,
  CheckCircle,
  HandCoins,
  Receipt,
  Repeat,
} from "@phosphor-icons/react";
import { Amount, Badge, Muted, Sheet } from "../../components";
import { useAuth } from "../../hooks/useAuth";
import { useSheetState } from "../../hooks/useSheetState";
import { cycleRange, formatBRL, formatDate } from "../../utils/format";
import type { AgendaEntry } from "./index";
import { badgeTone, dayStatus, palette, type DayStatus } from "./palette";

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

const kindInfo = {
  expense: { label: "Conta", icon: <Receipt weight="fill" />, color: "var(--cat-expense)" },
  debt: { label: "Dívida", icon: <HandCoins weight="fill" />, color: "var(--cat-debt)" },
  subscription: { label: "Assinatura", icon: <Repeat weight="fill" />, color: "var(--cat-subscription)" },
} as const;

/* ---------- Grade ---------- */

const cellIn = keyframes`
  from { opacity: 0; transform: translateY(10px) scale(0.96); }
  to   { opacity: 1; transform: none; }
`;

const todayPulse = keyframes`
  0%   { box-shadow: 0 0 0 0 var(--accent-soft); }
  70%  { box-shadow: 0 0 0 8px transparent; }
  100% { box-shadow: 0 0 0 0 transparent; }
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 0.5rem;
`;

const WeekDay = styled.span`
  padding: 0 0.35rem 0.15rem;
  font-size: 0.72rem;
  font-weight: ${({ theme }) => theme.fontWeights.bold};
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: ${({ theme }) => theme.colors.text.muted};
`;

const Cell = styled.button<{
  $status: DayStatus | null;
  $today: boolean;
  $i: number;
  $weekend: boolean;
}>`
  position: relative;
  min-height: 112px;
  padding: 0.5rem 0.55rem;
  border-radius: 16px;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 0.3rem;
  text-align: left;
  border: 1px solid ${({ theme }) => theme.colors.separator};
  background: ${({ $weekend, theme }) =>
    $weekend ? theme.colors.cellWeekend : theme.colors.cell};
  animation: ${cellIn} 0.5s ${({ theme }) => theme.motion.spring} both;
  animation-delay: ${({ $i }) => $i * 14}ms;
  transition:
    transform 0.3s ${({ theme }) => theme.motion.spring},
    box-shadow 0.3s ease,
    border-color 0.2s ease;
  cursor: default;

  ${({ $status }) =>
    $status &&
    css`
      cursor: pointer;
      background: ${palette[$status].soft};
      border-color: ${palette[$status].color}33;

      &::before {
        content: "";
        position: absolute;
        left: 0.55rem;
        right: 0.55rem;
        top: 0;
        height: 3px;
        border-radius: 0 0 3px 3px;
        background: ${palette[$status].gradient};
      }

      &:hover {
        transform: translateY(-3px);
        box-shadow: 0 12px 26px ${palette[$status].color}2e;
        border-color: ${palette[$status].color}66;
      }

      &:active {
        transform: scale(0.97);
      }
    `}

  .head {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    align-self: flex-start;
  }

  /* abreviação do mês no 1º dia da janela e na virada do mês */
  .mon {
    font-size: 10px;
    font-weight: ${({ theme }) => theme.fontWeights.semibold};
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: ${({ theme }) => theme.colors.text.muted};
  }

  .num {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    font-size: 0.85rem;
    font-weight: ${({ theme }) => theme.fontWeights.bold};
    font-variant-numeric: tabular-nums;
    color: ${({ theme, $status }) =>
      $status ? theme.colors.text.body : theme.colors.text.muted};
    ${({ $today, theme }) =>
      $today &&
      css`
        color: var(--ink-on-accent);
        background: ${theme.colors.primaryGradient};
        animation: ${todayPulse} 2.4s ease-out infinite;
      `}
  }

  .total {
    margin-top: auto;
    font-size: 0.8rem;
    font-weight: ${({ theme }) => theme.fontWeights.bold};
    font-variant-numeric: tabular-nums;
    color: ${({ $status }) => ($status ? palette[$status].color : "inherit")};
  }
`;

const Blank = styled.span`
  min-height: 112px;
`;

const Chip = styled.span<{ $color: string; $paid: boolean }>`
  display: flex;
  align-items: center;
  gap: 0.3rem;
  min-width: 0;
  font-size: 0.72rem;
  font-weight: ${({ theme }) => theme.fontWeights.medium};
  color: ${({ theme }) => theme.colors.text.body};
  text-decoration: ${({ $paid }) => ($paid ? "line-through" : "none")};
  opacity: ${({ $paid }) => ($paid ? 0.6 : 1)};

  i {
    width: 7px;
    height: 7px;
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
  font-size: 0.7rem;
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  color: ${({ theme }) => theme.colors.text.muted};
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

/* ---------- Modal do dia ---------- */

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
  opacity: ${({ $paid }) => ($paid ? 0.7 : 1)};

  .text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 0.1rem;
  }

  strong {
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

const DayTotal = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 0.75rem;
  border-top: 1px solid ${({ theme }) => theme.colors.separator};
  font-weight: ${({ theme }) => theme.fontWeights.bold};
`;

/* ---------- Componente ---------- */

const longDate = (day: string) => {
  const label = new Date(`${day}T12:00:00`).toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
  });
  return label.charAt(0).toUpperCase() + label.slice(1);
};

/** "2026-11-25" -> "nov" */
const monthAbbr = (day: string) =>
  new Date(`${day}T12:00:00`)
    .toLocaleDateString("pt-BR", { month: "short" })
    .replace(".", "");

interface CalendarProps {
  /** "2026-12" */
  month: string;
  entries: AgendaEntry[];
  today: string;
}

/** Agenda do desktop: calendário do mês, cada dia com a cor do status. */
const AgendaCalendar = ({ month, entries, today }: CalendarProps) => {
  const [open, setOpen, closing] = useSheetState<string>();

  const byDay = new Map<string, AgendaEntry[]>();
  entries.forEach((e) => {
    const key = e.day ?? "sem-data";
    byDay.set(key, [...(byDay.get(key) ?? []), e]);
  });

  // dias da janela de pagamentos (ex.: 25/11 a 24/12 quando começa no 25)
  const { user } = useAuth();
  const { start, end } = cycleRange(month, user?.cycleStartDay ?? 1);
  const startDate = new Date(`${start}T12:00:00`);
  const firstWeekday = startDate.getDay();
  const days: string[] = [];
  for (
    const d = new Date(startDate);
    d.toISOString().slice(0, 10) <= end;
    d.setDate(d.getDate() + 1)
  ) {
    days.push(d.toISOString().slice(0, 10));
  }
  const undated = byDay.get("sem-data") ?? [];
  // lançamentos com data fora da janela (ex.: dívida adiada) também aparecem
  const outside = [...byDay.keys()].filter(
    (k) => k !== "sem-data" && (k < start || k > end),
  );

  const openList = open ? (byDay.get(open) ?? []) : [];
  const openStatus = open ? dayStatus(open, openList, today) : "upcoming";
  const openTotal = openList.reduce((acc, e) => acc + e.amount, 0);

  return (
    <>
      <Grid>
        {WEEKDAYS.map((d) => (
          <WeekDay key={d}>{d}</WeekDay>
        ))}
        {Array.from({ length: firstWeekday }, (_, i) => (
          <Blank key={`b${i}`} aria-hidden />
        ))}
        {days.map((day, i) => {
          const list = byDay.get(day) ?? [];
          const status = list.length ? dayStatus(day, list, today) : null;
          const total = list.reduce((acc, e) => acc + e.amount, 0);
          const weekday = (firstWeekday + i) % 7;
          return (
            <Cell
              key={day}
              type="button"
              $status={status}
              $today={day === today}
              $i={i}
              $weekend={weekday === 0 || weekday === 6}
              disabled={!status}
              aria-label={
                status
                  ? `${formatDate(day)}: ${list.length} para pagar, ${formatBRL(total)}, ${palette[status].label}`
                  : formatDate(day)
              }
              onClick={() => status && setOpen(day)}
            >
              <span className="head">
                <span className="num">{Number(day.slice(8))}</span>
                {(i === 0 || day.endsWith("-01")) && (
                  <span className="mon">{monthAbbr(day)}</span>
                )}
              </span>
              {list.slice(0, 2).map((e) => (
                <Chip key={e.id} $color={kindInfo[e.kind].color} $paid={e.paid}>
                  <i />
                  <span>{e.title}</span>
                </Chip>
              ))}
              {list.length > 2 && <More>+{list.length - 2} mais</More>}
              {status && <span className="total">{formatBRL(total)}</span>}
            </Cell>
          );
        })}
      </Grid>

      {(undated.length > 0 || outside.length > 0) && (
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          {undated.length > 0 && (
            <NoDateButton type="button" onClick={() => setOpen("sem-data")}>
              <CalendarSlash weight="bold" aria-label="Sem data" />
              {undated.length} sem data · {formatBRL(undated.reduce((a, e) => a + e.amount, 0))}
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
        >
          <DayHead>
            <Badge $tone={badgeTone[openStatus]}>{palette[openStatus].label}</Badge>
            <Muted>
              {openList.length} {openList.length === 1 ? "item" : "itens"}
            </Muted>
          </DayHead>
          <DayList>
            {openList.map((e, i) => (
              <DayRow key={e.id} $i={i} $paid={e.paid}>
                <KindIcon $color={kindInfo[e.kind].color}>
                  {kindInfo[e.kind].icon}
                </KindIcon>
                <span className="text">
                  <strong>{e.title}</strong>
                  <Muted>
                    {kindInfo[e.kind].label}
                    {e.postponed ? " · adiada" : ""}
                  </Muted>
                </span>
                {e.paid && (
                  <Badge $tone="success">
                    <CheckCircle weight="fill" /> Pago
                  </Badge>
                )}
                <Amount>{formatBRL(e.amount)}</Amount>
              </DayRow>
            ))}
          </DayList>
          <DayTotal>
            <span>Total do dia</span>
            <Amount>{formatBRL(openTotal)}</Amount>
          </DayTotal>
        </Sheet>
      )}
    </>
  );
};

export default AgendaCalendar;
