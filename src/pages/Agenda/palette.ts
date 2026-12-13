/** Status de um dia na agenda e as cores de cada um (lista e calendário). */
export type DayStatus = "paid" | "late" | "postponed" | "today" | "upcoming" | "nodate";

/** Gradiente do "tile" da data e cor da linha de cada status. */
export const palette: Record<
  DayStatus,
  { gradient: string; color: string; soft: string; label: string }
> = {
  paid: {
    gradient: "linear-gradient(150deg, rgba(255, 255, 255, 0.28) 0%, rgba(255, 255, 255, 0) 60%), var(--badge-income)",
    color: "var(--positive)",
    soft: "var(--positive-soft)",
    label: "Pago",
  },
  late: {
    gradient: "linear-gradient(150deg, rgba(255, 255, 255, 0.28) 0%, rgba(255, 255, 255, 0) 60%), var(--action-delete)",
    color: "var(--negative)",
    soft: "var(--negative-soft)",
    label: "Atrasado",
  },
  postponed: {
    gradient: "linear-gradient(150deg, rgba(255, 255, 255, 0.28) 0%, rgba(255, 255, 255, 0) 60%), var(--badge-supply)",
    color: "var(--warning)",
    soft: "var(--warning-soft)",
    label: "Adiado",
  },
  today: {
    gradient: "linear-gradient(150deg, rgba(255, 255, 255, 0.28) 0%, rgba(255, 255, 255, 0) 60%), var(--accent-fill)",
    color: "var(--accent-ink)",
    soft: "var(--accent-soft)",
    label: "Hoje",
  },
  upcoming: {
    gradient: "linear-gradient(150deg, rgba(255, 255, 255, 0.28) 0%, rgba(255, 255, 255, 0) 60%), var(--badge-receivable)",
    color: "var(--indigo)",
    soft: "var(--indigo-soft)",
    label: "A pagar",
  },
  nodate: {
    gradient: "linear-gradient(150deg, rgba(255, 255, 255, 0.28) 0%, rgba(255, 255, 255, 0) 60%), var(--action-edit)",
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

/** Status de um dia a partir dos lançamentos dele. */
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
