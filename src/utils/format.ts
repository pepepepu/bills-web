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

/** Converte "R$ 1.234,56" (máscara money do Input) em 1234.56 */
export const parseMoney = (masked: string) => {
  const digits = masked.replace(/\D/g, "");
  return digits ? Number(digits) / 100 : 0;
};

/**
 * Dia em que começa a janela de pagamentos do usuário (1-28).
 * Ex.: 25 => o mês "2026-12" vai de 25/11 a 24/12. 1 = mês do calendário.
 * Fica no módulo para que currentMonth() funcione fora do React.
 */
let cycleStartDay = 1;

export const getCycleStartDay = () => cycleStartDay;

export const setCycleStartDay = (day: number | null | undefined) => {
  const n = Math.trunc(Number(day));
  cycleStartDay = n >= 1 && n <= 28 ? n : 1;
};

/** "2026-11" (mês da janela de pagamentos em que hoje cai) */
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

export const monthLabel = (month: string) => {
  const [y, m] = month.split("-").map(Number);
  return `${MONTHS[m - 1]} ${y}`;
};

/** Converte o valor de <input type="date"> em ISO aceito pela API. */
export const dateInputToISO = (value: string) =>
  value ? `${value}T12:00:00.000Z` : null;

/** Converte ISO da API para o valor de <input type="date">. */
export const isoToDateInput = (iso: string | null | undefined) =>
  iso ? iso.slice(0, 10) : "";

/** "25/11/2026" (lê só a parte da data, sem conversão de fuso) */
export const joinMeta = (...parts: (string | false | null | undefined)[]) =>
  parts.filter(Boolean).join(" · ");

export const formatDate = (iso: string | null | undefined) => {
  if (!iso) return "";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
};

export const shortDate = (iso: string | null | undefined) =>
  formatDate(iso).slice(0, 5);

export const todayISODate = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};

/**
 * Parcelas antigas: antes a API não tinha campo próprio e o número ficava no
 * título ("Empréstimo [2/4]"). Hoje vem em installmentNumber/Total;
 * use debtInstallment() que entende os dois jeitos.
 */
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

/** Parcela de uma dívida: campos da API ou, em dívidas antigas, o título. */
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

/** "2026-11" -> "Nov/26" */
export const shortMonthLabel = (month: string) => {
  const [y, m] = month.split("-").map(Number);
  return `${MONTHS[m - 1].slice(0, 3)}/${String(y).slice(2)}`;
};

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Datas da janela de pagamentos do mês ("YYYY-MM-DD", fim inclusivo).
 * startDay 25 e "2026-12" => 2026-11-25 a 2026-12-24.
 */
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

/** "25/11 – 24/12" */
export const cycleRangeLabel = (month: string, startDay = cycleStartDay) => {
  const { start, end } = cycleRange(month, startDay);
  return `${formatDate(start).slice(0, 5)} – ${formatDate(end).slice(0, 5)}`;
};
