import { invoiceStatusInfo } from "../../utils/invoice";
import { openAmount, type AgendaEntry } from "./index";

export type DayStatus = "paid" | "late" | "postponed" | "today" | "upcoming" | "nodate";

export const palette: Record<
  DayStatus,
  { fill: string; color: string; soft: string; label: string }
> = {
  paid: {
    fill: "var(--badge-income)",
    color: "var(--positive)",
    soft: "var(--positive-soft)",
    label: "Pago",
  },
  late: {
    fill: "var(--action-delete)",
    color: "var(--negative)",
    soft: "var(--negative-soft)",
    label: "Atrasado",
  },
  postponed: {
    fill: "var(--badge-supply)",
    color: "var(--warning)",
    soft: "var(--warning-soft)",
    label: "Adiado",
  },
  today: {
    fill: "var(--accent-fill)",
    color: "var(--accent-ink)",
    soft: "var(--accent-soft)",
    label: "Hoje",
  },
  upcoming: {
    fill: "var(--indigo)",
    color: "var(--indigo)",
    soft: "var(--indigo-soft)",
    label: "A pagar",
  },
  nodate: {
    fill: "var(--action-edit)",
    color: "var(--ink-secondary)",
    soft: "var(--fill-subtle)",
    label: "Sem data",
  },
};

export const badgeTone = {
  paid: "success",
  late: "danger",
  postponed: "warning",
  today: "primary",
  upcoming: "indigo",
  nodate: "neutral",
} as const;

export const dayStatus = (
  day: string,
  list: { paid: boolean; postponed: boolean }[],
  today: string,
): DayStatus => {
  if (list.every((e) => e.paid)) return "paid";
  if (day === "sem-data") return "nodate";
  if (list.some((e) => e.postponed && !e.paid)) return "postponed";
  if (day < today) return "late";
  if (day === today) return "today";
  return "upcoming";
};

export const entryStatus = (e: AgendaEntry) => {
  if (e.onCard) return { label: "No cartão", tone: "neutral" as const };
  if (e.kind === "card")
    return (
      invoiceStatusInfo(e.status) ??
      (e.paid ? { label: "Paga", tone: "success" as const } : null)
    );
  if (e.paid) return { label: "Pago", tone: "success" as const };
  if (e.postponed) return { label: "Adiada", tone: "warning" as const };
  return null;
};

export const dayLabel = (status: DayStatus, list: AgendaEntry[]) =>
  list.length > 0 && list.every((e) => e.onCard)
    ? "No cartão"
    : palette[status].label;

export const dayAmount = (list: AgendaEntry[]) =>
  list.reduce((acc, e) => acc + openAmount(e), 0) ||
  list.reduce((acc, e) => acc + e.amount, 0);
