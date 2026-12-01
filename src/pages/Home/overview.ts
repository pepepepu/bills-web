import { listIncomes } from "../../services/incomeServices";
import { currentMonth, shiftMonth, toNumber } from "../../utils/format";
import { loadAgenda } from "../Agenda";
import { sumIncomes } from "../Incomes";

/** Resumo de um mês para o gráfico e as previsões (só endpoints que já existem). */
export interface MonthOverview {
  month: string;
  /** Entradas líquidas lançadas (ou o salário, em meses futuros sem nada lançado). */
  income: number;
  /** Contas + dívidas + assinaturas do mês. */
  outflow: number;
  /** Salário do usuário no mês (lançado ou o do cadastro). */
  salary: number;
  /** O que sobrou do mês anterior e passa para este. */
  carry: number;
  /** Do mês atual em diante: salário + sobra do mês anterior. Antes: as entradas. */
  available: number;
  /** available - outflow: o que sobra no fim do mês. */
  free: number;
  /** Mês que ainda não chegou. */
  future: boolean;
  /** Salário não lançado: usa o do cadastro. */
  estimatedIncome: boolean;
  /** Contas ainda não lançadas: repete as contas do mês atual. */
  estimatedBills: boolean;
}

/**
 * Busca `before` meses antes e `after` meses depois do mês atual.
 *
 * Previsão (do mês atual em diante): salário + o que sobrou do mês anterior
 * - saídas do mês. A sobra de um mês vira o "anterior" do próximo.
 * Meses futuros sem contas lançadas repetem as contas do mês atual, porque
 * elas costumam ser lançadas mês a mês.
 */
export async function loadOverview(
  before: number,
  after: number,
  baseSalary: number,
): Promise<MonthOverview[]> {
  const now = currentMonth();
  // um mês a mais no começo: a sobra dele entra no primeiro mês mostrado
  const months = Array.from({ length: before + after + 2 }, (_, i) =>
    shiftMonth(now, i - before - 1),
  );

  const raw = await Promise.all(
    months.map(async (month) => {
      const [agenda, incomes] = await Promise.all([
        loadAgenda(month),
        listIncomes(month, true),
      ]);
      const sum = (kind: string) =>
        agenda
          .filter((e) => e.kind === kind)
          .reduce((acc, e) => acc + e.amount, 0);
      return {
        month,
        net: sumIncomes(incomes).net,
        salary: incomes
          .filter((i) => i.kind === "salary")
          .reduce((acc, i) => acc + toNumber(i.amount), 0),
        bills: sum("expense"),
        rest: sum("debt") + sum("subscription"),
      };
    }),
  );

  const currentBills = raw.find((r) => r.month === now)?.bills ?? 0;
  let carry = 0;

  const all = raw.map((r) => {
    const future = r.month > now;
    const forecast = r.month >= now;
    const estimatedIncome = r.salary === 0 && forecast;
    const salary = r.salary || baseSalary;
    const estimatedBills = future && r.bills === 0 && currentBills > 0;
    const outflow = (estimatedBills ? currentBills : r.bills) + r.rest;
    const income = future && r.net === 0 ? salary : r.net;
    const available = forecast ? salary + carry : r.net;
    const free = available - outflow;
    const item: MonthOverview = {
      month: r.month,
      income,
      outflow,
      salary,
      carry: forecast ? carry : 0,
      available,
      free,
      future,
      estimatedIncome,
      estimatedBills,
    };
    carry = free;
    return item;
  });

  return all.slice(1);
}

export type FitState = "best" | "safe" | "tight" | "no";

/**
 * Melhor mês para uma compra: o primeiro em que ela cabe sem deixar nenhum
 * mês seguinte no vermelho (a compra sai da sobra, que passa para frente).
 * - safe: cabe e os meses seguintes continuam positivos
 * - tight: cabe no mês, mas falta dinheiro mais pra frente
 * - no: não cabe no mês
 */
export function bestMonthFor(months: MonthOverview[], value: number) {
  const now = currentMonth();
  const candidates = months.filter((m) => m.month >= now);
  const states: FitState[] = candidates.map((m, i) => {
    if (m.free < value) return "no";
    const worstAfter = Math.min(...candidates.slice(i).map((n) => n.free));
    return worstAfter >= value ? "safe" : "tight";
  });
  const bestIndex = value > 0 ? states.indexOf("safe") : -1;
  if (bestIndex >= 0) states[bestIndex] = "best";
  const best = bestIndex >= 0 ? candidates[bestIndex] : null;
  const roomiest = candidates.reduce<MonthOverview | null>(
    (acc, m) => (!acc || m.free > acc.free ? m : acc),
    null,
  );
  return { candidates, states, best, roomiest };
}
