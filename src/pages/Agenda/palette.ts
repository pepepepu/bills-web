/** Status de um dia na agenda e as cores de cada um (lista e calendário). */
export type DayStatus = "paid" | "late" | "postponed" | "today" | "upcoming" | "nodate";

/** Gradiente do "tile" da data e cor da linha de cada status. */
export const palette: Record<
  DayStatus,
  { gradient: string; color: string; soft: string; label: string }
> = {
  paid: {
    gradient: "linear-gradient(145deg, #5BE07F 0%, #28B04E 100%)",
    color: "#28B04E",
    soft: "rgba(52, 199, 89, 0.1)",
    label: "Pago",
  },
  late: {
    gradient: "linear-gradient(145deg, #FF6B61 0%, #E5281D 100%)",
    color: "#E5281D",
    soft: "rgba(255, 59, 48, 0.09)",
    label: "Atrasado",
  },
  postponed: {
    gradient: "linear-gradient(145deg, #FFC24D 0%, #FF8A00 100%)",
    color: "#FF8A00",
    soft: "rgba(255, 149, 0, 0.1)",
    label: "Adiado",
  },
  today: {
    gradient: "linear-gradient(145deg, #FF6FB1 0%, #D9468E 100%)",
    color: "#F2559F",
    soft: "rgba(242, 85, 159, 0.1)",
    label: "Hoje",
  },
  upcoming: {
    gradient: "linear-gradient(145deg, #6E8BFF 0%, #5856D6 100%)",
    color: "#5856D6",
    soft: "rgba(88, 86, 214, 0.08)",
    label: "A pagar",
  },
  nodate: {
    gradient: "linear-gradient(145deg, #AEAEB2 0%, #8E8E93 100%)",
    color: "#8E8E93",
    soft: "rgba(118, 118, 128, 0.08)",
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
