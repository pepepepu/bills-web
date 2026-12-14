import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import styled, { css } from "styled-components";
import { CalendarBlank, CaretLeft, CaretRight, X } from "@phosphor-icons/react";
import { fieldFocus, fieldSurface } from "../../styles/field";
import { numeric, typography } from "../../styles/typography";
import { useDevice } from "../../hooks/useDevice";
import { formatDate } from "../../utils/format";
import PickerLayer from "./PickerLayer";
import FieldFrame from "./FieldFrame";

interface DatePickerProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  clearable?: boolean;
  placeholder?: string;
  minDate?: string;
  maxDate?: string;
  error?: string;
  helperText?: ReactNode;
  title?: string;
  "aria-label"?: string;
}

type Mode = "days" | "months" | "years";

const MONTHS = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];
const WEEKDAYS = ["D", "S", "T", "Q", "Q", "S", "S"];
const WEEKDAY_NAMES = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

const pad = (n: number) => String(n).padStart(2, "0");
const toIso = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;
const parts = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return { y, m, d };
};
const isIso = (iso: string) => /^\d{4}-\d{2}-\d{2}$/.test(iso);
const daysIn = (y: number, m: number) => new Date(y, m, 0).getDate();
const weekdayOf = (y: number, m: number, d: number) => new Date(y, m - 1, d).getDay();
const todayIso = () => {
  const now = new Date();
  return toIso(now.getFullYear(), now.getMonth() + 1, now.getDate());
};
const addDays = (iso: string, days: number) => {
  const { y, m, d } = parts(iso);
  const date = new Date(y, m - 1, d + days);
  return toIso(date.getFullYear(), date.getMonth() + 1, date.getDate());
};
const addMonths = (iso: string, months: number) => {
  const { y, m, d } = parts(iso);
  const index = y * 12 + (m - 1) + months;
  const ny = Math.floor(index / 12);
  const nm = (index % 12) + 1;
  return toIso(ny, nm, Math.min(d, daysIn(ny, nm)));
};
const longLabel = (iso: string) => {
  const { y, m, d } = parts(iso);
  return `${WEEKDAY_NAMES[weekdayOf(y, m, d)]}, ${d} de ${MONTHS[m - 1].toLowerCase()} de ${y}`;
};

const tap = css`
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
`;

const Box = styled.div<{ $open: boolean; $error: boolean; $disabled: boolean }>`
  ${fieldSurface}
  flex: 1;
  min-width: 0;
  position: relative;
  display: flex;
  align-items: center;

  &:focus-within {
    ${fieldFocus}
  }

  ${({ $open }) =>
    $open &&
    css`
      ${fieldFocus}
    `}

  ${({ $error, theme }) =>
    $error &&
    css`
      border-color: ${theme.semantic.negative};
    `}

  ${({ $disabled }) =>
    $disabled &&
    css`
      opacity: 0.6;
    `}
`;

const Trigger = styled.button`
  ${tap}
  flex: 1;
  min-width: 0;
  min-height: 48px;
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0 0.95rem;
  font: inherit;
  text-align: left;
  color: inherit;
  cursor: pointer;
  outline: none;

  &:disabled {
    cursor: not-allowed;
  }

  svg {
    flex-shrink: 0;
    font-size: 1.15rem;
    color: ${({ theme }) => theme.ink.muted};
  }
`;

const Value = styled.span<{ $empty: boolean }>`
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  ${numeric}
  color: ${({ theme, $empty }) => ($empty ? theme.ink.muted : theme.ink.primary)};
  -webkit-text-fill-color: currentColor;
`;

const Clear = styled.button`
  ${tap}
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  margin-right: 2px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 9999px;
  color: ${({ theme }) => theme.ink.muted};
  font-size: 1rem;
  cursor: pointer;

  &:active {
    color: ${({ theme }) => theme.ink.primary};
  }
`;

const Calendar = styled.div<{ $mobile: boolean }>`
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: ${({ $mobile }) => ($mobile ? "0 16px 16px" : "12px")};
  overflow-y: auto;
  overscroll-behavior: contain;
`;

const Nav = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
`;

const NavButton = styled.button`
  ${tap}
  width: 44px;
  height: 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 9999px;
  color: ${({ theme }) => theme.ink.primary};
  font-size: 1.05rem;
  cursor: pointer;
  transition: background-color ${({ theme }) => theme.motion.duration.tap} ease;

  &:hover {
    background: ${({ theme }) => theme.colors.fill};
  }

  &:active {
    background: ${({ theme }) => theme.colors.fillStrong};
  }

  &:disabled {
    opacity: 0.3;
    pointer-events: none;
  }
`;

const Heading = styled.button`
  ${tap}
  ${typography.headline}
  ${numeric}
  min-height: 44px;
  padding: 0 14px;
  border-radius: 9999px;
  color: ${({ theme }) => theme.ink.primary};
  cursor: pointer;
  transition: background-color ${({ theme }) => theme.motion.duration.tap} ease;

  &:hover {
    background: ${({ theme }) => theme.colors.fill};
  }

  &:active {
    background: ${({ theme }) => theme.colors.fillStrong};
  }
`;

const Weekdays = styled.div`
  display: grid;
  grid-template-columns: repeat(7, 1fr);

  span {
    ${typography.caption}
    height: 28px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: ${({ theme }) => theme.ink.muted};
  }
`;

const Days = styled.div<{ $mobile: boolean }>`
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  grid-auto-rows: ${({ $mobile }) => ($mobile ? 44 : 40)}px;
  row-gap: 2px;
`;

const Day = styled.button<{ $outside: boolean; $selected: boolean; $today: boolean }>`
  ${tap}
  ${numeric}
  position: relative;
  justify-self: center;
  width: 100%;
  max-width: 44px;
  height: 100%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 9999px;
  font-size: 0.9375rem;
  font-weight: ${({ $today, $selected }) => ($today || $selected ? 600 : 400)};
  color: ${({ theme, $today }) => ($today ? theme.accent.fill : theme.ink.primary)};
  opacity: ${({ $outside }) => ($outside ? 0.35 : 1)};
  cursor: pointer;
  outline: none;
  transition:
    background-color ${({ theme }) => theme.motion.duration.tap} ease,
    transform ${({ theme }) => theme.motion.duration.tap} ${({ theme }) => theme.motion.tap};

  &::after {
    content: "";
    position: absolute;
    bottom: 5px;
    left: 50%;
    width: 4px;
    height: 4px;
    margin-left: -2px;
    border-radius: 9999px;
    background: currentColor;
    opacity: ${({ $today }) => ($today ? 1 : 0)};
  }

  &:hover {
    background: ${({ theme }) => theme.colors.fill};
  }

  &:active {
    transform: scale(0.92);
  }

  &:focus-visible {
    box-shadow: 0 0 0 2px ${({ theme }) => theme.accent.base};
  }

  &:disabled {
    opacity: 0.2;
    cursor: not-allowed;
    background: transparent;
  }

  ${({ $selected, theme }) =>
    $selected &&
    css`
      background: ${theme.accent.fill};
      color: ${theme.ink.onAccent};
      opacity: 1;

      &:hover {
        background: ${theme.accent.fill};
      }
    `}

  @media (prefers-reduced-motion: reduce) {
    transition: none;

    &:active {
      transform: none;
    }
  }
`;

const Grid = styled.div<{ $mobile: boolean }>`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
  min-height: ${({ $mobile }) => ($mobile ? 6 * 46 : 6 * 42)}px;
  align-content: start;
`;

const Cell = styled.button<{ $selected: boolean; $current: boolean }>`
  ${tap}
  ${numeric}
  min-height: 48px;
  border-radius: 14px;
  font-size: 0.9375rem;
  font-weight: ${({ $selected, $current }) => ($selected || $current ? 600 : 500)};
  color: ${({ theme, $current }) => ($current ? theme.accent.fill : theme.ink.primary)};
  background: ${({ theme }) => theme.colors.fill};
  cursor: pointer;
  outline: none;
  transition: transform ${({ theme }) => theme.motion.duration.tap} ${({ theme }) => theme.motion.tap};

  &:active {
    transform: scale(0.96);
  }

  &:focus-visible {
    box-shadow: 0 0 0 2px ${({ theme }) => theme.accent.base};
  }

  &:disabled {
    opacity: 0.3;
    cursor: not-allowed;
  }

  ${({ $selected, theme }) =>
    $selected &&
    css`
      background: ${theme.accent.fill};
      color: ${theme.ink.onAccent};
    `}
`;

const Shortcuts = styled.div`
  display: flex;
  gap: 8px;
  padding-top: 8px;
  border-top: 0.5px solid ${({ theme }) => theme.colors.separator};
`;

const Shortcut = styled.button<{ $muted?: boolean }>`
  ${tap}
  flex: 1;
  min-height: 44px;
  padding: 0 12px;
  border-radius: 9999px;
  font-size: 0.9375rem;
  font-weight: 600;
  color: ${({ theme, $muted }) => ($muted ? theme.ink.secondary : theme.accent.ink)};
  background: ${({ theme, $muted }) => ($muted ? theme.colors.fill : theme.accent.soft)};
  cursor: pointer;
  transition: transform ${({ theme }) => theme.motion.duration.tap} ${({ theme }) => theme.motion.tap};

  &:active {
    transform: scale(0.97);
  }

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
`;

const DatePicker = ({
  label,
  value,
  onChange,
  disabled = false,
  clearable = false,
  placeholder = "dd/mm/aaaa",
  minDate,
  maxDate,
  error,
  helperText,
  title,
  "aria-label": ariaLabel,
}: DatePickerProps) => {
  const uid = useId();
  const ids = { trigger: `${uid}-trigger`, label: `${uid}-label`, help: `${uid}-help` };
  const { isMobile } = useDevice();
  const boxRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const daysRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("days");
  const [focusDay, setFocusDay] = useState(() => (isIso(value) ? value : todayIso()));
  const [moved, setMoved] = useState(false);

  const today = todayIso();
  const valid = isIso(value) ? value : "";
  const { y: viewY, m: viewM } = parts(focusDay);

  const outOfRange = (iso: string) =>
    (!!minDate && iso < minDate) || (!!maxDate && iso > maxDate);
  const clamp = (iso: string) =>
    minDate && iso < minDate ? minDate : maxDate && iso > maxDate ? maxDate : iso;

  const cells = useMemo(() => {
    const offset = weekdayOf(viewY, viewM, 1);
    const start = addDays(toIso(viewY, viewM, 1), -offset);
    return Array.from({ length: 42 }, (_, i) => addDays(start, i));
  }, [viewY, viewM]);

  const show = () => {
    if (disabled) return;
    setFocusDay(clamp(valid || today));
    setMode("days");
    setMoved(!isMobile);
    setOpen(true);
  };

  const close = () => {
    setOpen(false);
    if (!isMobile) triggerRef.current?.focus({ preventScroll: true });
  };

  const commit = (iso: string) => {
    if (outOfRange(iso)) return;
    if (iso !== value) onChange(iso);
    close();
  };

  useEffect(() => {
    if (!open || mode !== "days" || !moved) return;
    const frame = requestAnimationFrame(() =>
      daysRef.current
        ?.querySelector<HTMLButtonElement>(`[data-day="${focusDay}"]`)
        ?.focus({ preventScroll: true }),
    );
    return () => cancelAnimationFrame(frame);
  }, [open, mode, focusDay, moved]);

  const move = (next: string) => {
    setMoved(true);
    setFocusDay(clamp(next));
  };

  const onDaysKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, () => string> = {
      ArrowRight: () => addDays(focusDay, 1),
      ArrowLeft: () => addDays(focusDay, -1),
      ArrowDown: () => addDays(focusDay, 7),
      ArrowUp: () => addDays(focusDay, -7),
      Home: () => addDays(focusDay, -weekdayOf(viewY, viewM, parts(focusDay).d)),
      End: () => addDays(focusDay, 6 - weekdayOf(viewY, viewM, parts(focusDay).d)),
      PageUp: () => addMonths(focusDay, e.shiftKey ? -12 : -1),
      PageDown: () => addMonths(focusDay, e.shiftKey ? 12 : 1),
    };
    const next = keys[e.key];
    if (!next) return;
    e.preventDefault();
    move(next());
  };

  const stepView = (dir: 1 | -1) => {
    if (mode === "days") setFocusDay(addMonths(focusDay, dir));
    else if (mode === "months") setFocusDay(addMonths(focusDay, dir * 12));
    else setFocusDay(addMonths(focusDay, dir * 144));
  };

  const yearStart = viewY - ((viewY % 12) + 12) % 12;
  const minY = minDate ? parts(minDate).y : -Infinity;
  const maxY = maxDate ? parts(maxDate).y : Infinity;
  const monthDisabled = (m: number) =>
    (!!minDate && toIso(viewY, m, daysIn(viewY, m)) < minDate) ||
    (!!maxDate && toIso(viewY, m, 1) > maxDate);

  const prevDisabled =
    mode === "days"
      ? !!minDate && toIso(viewY, viewM, 1) <= minDate
      : mode === "months"
        ? viewY <= minY
        : yearStart <= minY;
  const nextDisabled =
    mode === "days"
      ? !!maxDate && toIso(viewY, viewM, daysIn(viewY, viewM)) >= maxDate
      : mode === "months"
        ? viewY >= maxY
        : yearStart + 11 >= maxY;

  const heading =
    mode === "days"
      ? `${MONTHS[viewM - 1]} ${viewY}`
      : mode === "months"
        ? String(viewY)
        : `${yearStart} – ${yearStart + 11}`;

  const tomorrow = addDays(today, 1);
  const describedBy = error || helperText ? ids.help : undefined;

  return (
    <FieldFrame
      label={label}
      labelId={ids.label}
      htmlFor={ids.trigger}
      helpId={ids.help}
      helperText={helperText}
      error={error}
    >
      <Box ref={boxRef} $open={open} $error={!!error} $disabled={disabled}>
        <Trigger
          ref={triggerRef}
          id={ids.trigger}
          type="button"
          disabled={disabled}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-label={label ? undefined : ariaLabel}
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
          title={valid ? longLabel(valid) : undefined}
          onClick={() => (open ? close() : show())}
        >
          <CalendarBlank weight="bold" aria-hidden />
          <Value $empty={!valid}>{valid ? formatDate(valid) : placeholder}</Value>
        </Trigger>
        {clearable && valid && !disabled && (
          <Clear type="button" aria-label="Limpar data" onClick={() => onChange("")}>
            <X weight="bold" />
          </Clear>
        )}
      </Box>
      <PickerLayer
        open={open}
        mobile={isMobile}
        anchorRef={boxRef}
        title={title ?? label ?? ariaLabel ?? "Escolher data"}
        onClose={close}
        minWidth={312}
        height={440}
      >
        <Calendar $mobile={isMobile}>
          <Nav>
            <NavButton
              type="button"
              aria-label={mode === "days" ? "Mês anterior" : "Anterior"}
              disabled={prevDisabled}
              onClick={() => stepView(-1)}
            >
              <CaretLeft weight="bold" />
            </NavButton>
            <Heading
              type="button"
              aria-live="polite"
              onClick={() => setMode(mode === "days" ? "months" : mode === "months" ? "years" : "days")}
            >
              {heading}
            </Heading>
            <NavButton
              type="button"
              aria-label={mode === "days" ? "Próximo mês" : "Próximo"}
              disabled={nextDisabled}
              onClick={() => stepView(1)}
            >
              <CaretRight weight="bold" />
            </NavButton>
          </Nav>

          {mode === "days" && (
            <>
              <Weekdays aria-hidden>
                {WEEKDAYS.map((w, i) => (
                  <span key={i}>{w}</span>
                ))}
              </Weekdays>
              <Days ref={daysRef} $mobile={isMobile} role="grid" onKeyDown={onDaysKey}>
                {cells.map((iso) => {
                  const { m, d } = parts(iso);
                  const selected = iso === valid;
                  return (
                    <Day
                      key={iso}
                      type="button"
                      data-day={iso}
                      tabIndex={iso === focusDay ? 0 : -1}
                      $outside={m !== viewM}
                      $selected={selected}
                      $today={iso === today}
                      aria-label={longLabel(iso)}
                      aria-pressed={selected}
                      aria-current={iso === today ? "date" : undefined}
                      disabled={outOfRange(iso)}
                      onClick={() => commit(iso)}
                    >
                      {d}
                    </Day>
                  );
                })}
              </Days>
            </>
          )}

          {mode === "months" && (
            <Grid $mobile={isMobile}>
              {MONTHS.map((name, i) => {
                const m = i + 1;
                const selectedMonth = !!valid && parts(valid).y === viewY && parts(valid).m === m;
                return (
                  <Cell
                    key={name}
                    type="button"
                    $selected={selectedMonth}
                    $current={today.startsWith(`${viewY}-${pad(m)}`)}
                    disabled={monthDisabled(m)}
                    onClick={() => {
                      setFocusDay(clamp(toIso(viewY, m, Math.min(parts(focusDay).d, daysIn(viewY, m)))));
                      setMode("days");
                    }}
                  >
                    {name.slice(0, 3)}
                  </Cell>
                );
              })}
            </Grid>
          )}

          {mode === "years" && (
            <Grid $mobile={isMobile}>
              {Array.from({ length: 12 }, (_, i) => yearStart + i).map((y) => (
                <Cell
                  key={y}
                  type="button"
                  $selected={!!valid && parts(valid).y === y}
                  $current={today.startsWith(`${y}-`)}
                  disabled={y < minY || y > maxY}
                  onClick={() => {
                    const { m, d } = parts(focusDay);
                    setFocusDay(clamp(toIso(y, m, Math.min(d, daysIn(y, m)))));
                    setMode("months");
                  }}
                >
                  {y}
                </Cell>
              ))}
            </Grid>
          )}

          <Shortcuts>
            <Shortcut type="button" disabled={outOfRange(today)} onClick={() => commit(today)}>
              Hoje
            </Shortcut>
            <Shortcut type="button" disabled={outOfRange(tomorrow)} onClick={() => commit(tomorrow)}>
              Amanhã
            </Shortcut>
            {clearable && (
              <Shortcut
                type="button"
                $muted
                disabled={!valid}
                onClick={() => {
                  onChange("");
                  close();
                }}
              >
                Limpar
              </Shortcut>
            )}
          </Shortcuts>
        </Calendar>
      </PickerLayer>
    </FieldFrame>
  );
};

export default DatePicker;
