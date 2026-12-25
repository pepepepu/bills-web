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

export const toNumber = (value: number | string | null | undefined) =>
  Number(value ?? 0) || 0;

export const formatBRL = (value: number | string | null | undefined) =>
  toNumber(value).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

export const MASKED_BRL = "R$ ****";

export const parseMoney = (masked: string) => {
  const digits = masked.replace(/\D/g, "");
  return digits ? Number(digits) / 100 : 0;
};

export const parseMoneyText = (text: string) => {
  const value = text.replace(/[^\d.,-]/g, "");
  if (!/\d/.test(value) || value.includes("-")) return null;
  const separator = Math.max(value.lastIndexOf(","), value.lastIndexOf("."));
  const thousands = /^\d{1,3}(\.\d{3})+$/.test(value);
  if (separator < 0 || thousands) return Number(value.replace(/\D/g, ""));
  const units = value.slice(0, separator).replace(/\D/g, "");
  const cents = value.slice(separator + 1).padEnd(2, "0").slice(0, 2);
  return Number(`${units || "0"}.${cents}`);
};

let cycleStartDay = 1;

export const getCycleStartDay = () => cycleStartDay;

export const setCycleStartDay = (day: number | null | undefined) => {
  const n = Math.trunc(Number(day));
  cycleStartDay = n >= 1 && n <= 28 ? n : 1;
};

export const currentMonth = () => {
  const now = new Date();
  const shift = cycleStartDay > 1 && now.getDate() >= cycleStartDay ? 1 : 0;
  const d = new Date(now.getFullYear(), now.getMonth() + shift, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

export const shiftMonth = (month: string, delta: number) => {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

export const nextMonthDate = (iso: string | null) => {
  if (!iso) return null;
  const [year, month, day] = iso.slice(0, 10).split("-").map(Number);
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const next = new Date(
    Date.UTC(year, month, Math.min(day, lastDay)),
  ).toISOString();
  return dateInputToISO(next.slice(0, 10));
};

export const previousDay = (day: string) => {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10);
};

export const sumMoney = (values: unknown[]) =>
  values.reduce<number>(
    (cents, value) => cents + Math.round(Number(value ?? 0) * 100),
    0,
  ) / 100;

export const monthOfDay = (day: string) =>
  cycleStartDay > 1 && Number(day.slice(8, 10)) >= cycleStartDay
    ? shiftMonth(day.slice(0, 7), 1)
    : day.slice(0, 7);

export const dayInMonth = (month: string, day: number) => {
  const calendar =
    cycleStartDay > 1 && day >= cycleStartDay ? shiftMonth(month, -1) : month;
  const [y, m] = calendar.split("-").map(Number);
  const last = new Date(y, m, 0).getDate();
  return `${calendar}-${String(Math.min(day, last)).padStart(2, "0")}`;
};

export const monthLabel = (month: string) => {
  const [y, m] = month.split("-").map(Number);
  return `${MONTHS[m - 1]} ${y}`;
};

export const dateInputToISO = (value: string) =>
  value ? `${value}T12:00:00.000Z` : null;

export const isoToDateInput = (iso: string | null | undefined) =>
  iso ? iso.slice(0, 10) : "";

export const joinMeta = (...parts: (string | false | null | undefined)[]) =>
  parts.filter(Boolean).join(" · ");

export const formatDate = (iso: string | null | undefined) => {
  if (!iso) return "";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
};

export const shortDate = (iso: string | null | undefined) =>
  formatDate(iso).slice(0, 5);

export const periodLabel = (
  start: string | null | undefined,
  end: string | null | undefined,
) => (start && end ? `${shortDate(start)} a ${shortDate(end)}` : "");

export const localDay = (iso: string) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));

export const todayISODate = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};

const INSTALLMENT_RE = /\s*\[(\d+)\/(\d+)\]/;

export const splitInstallment = (title: string) => {
  const match = title.match(INSTALLMENT_RE);
  if (!match) return { name: title, current: null, total: null };
  return {
    name: title.replace(INSTALLMENT_RE, "").trim(),
    current: Number(match[1]),
    total: Number(match[2]),
  };
};

export const joinInstallment = (
  name: string,
  current?: number | null,
  total?: number | null,
) => (current && total ? `${name.trim()} [${current}/${total}]` : name.trim());

export const debtInstallment = (d: {
  title: string;
  installmentNumber?: number | null;
  installmentTotal?: number | null;
}) => {
  if (d.installmentNumber && d.installmentTotal)
    return {
      name: d.title,
      current: d.installmentNumber,
      total: d.installmentTotal,
      legacy: false,
    };
  return { ...splitInstallment(d.title), legacy: true };
};

export const shortMonthLabel = (month: string) => {
  const [y, m] = month.split("-").map(Number);
  return `${MONTHS[m - 1].slice(0, 3)}/${String(y).slice(2)}`;
};

const pad = (n: number) => String(n).padStart(2, "0");

export const cycleRange = (month: string, startDay = cycleStartDay) => {
  const [y, m] = month.split("-").map(Number);
  if (startDay <= 1) {
    const last = new Date(y, m, 0).getDate();
    return {
      start: `${y}-${pad(m)}-01`,
      end: `${y}-${pad(m)}-${pad(last)}`,
    };
  }
  const s = new Date(y, m - 2, startDay);
  const e = new Date(y, m - 1, startDay - 1);
  return {
    start: `${s.getFullYear()}-${pad(s.getMonth() + 1)}-${pad(s.getDate())}`,
    end: `${e.getFullYear()}-${pad(e.getMonth() + 1)}-${pad(e.getDate())}`,
  };
};

export const cycleRangeLabel = (month: string, startDay = cycleStartDay) => {
  const { start, end } = cycleRange(month, startDay);
  return `${formatDate(start).slice(0, 5)} – ${formatDate(end).slice(0, 5)}`;
};
