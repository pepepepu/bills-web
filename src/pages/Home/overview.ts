import { cashAmount, loadMonthFlows } from "../../services/monthFlow";
import type { AgendaEntry } from "../Agenda";
import { currentMonth, shiftMonth } from "../../utils/format";

/** Resumo de um mês para o gráfico e as previsões. */
export interface MonthOverview {
  month: string;
  /** Entradas líquidas (pessoais + da casa); sem pessoais lançadas num mês futuro, usa o salário do cadastro. */
  income: number;
  /** Contas + dívidas + assinaturas + compras em dinheiro + faturas (o que já foi pago; em mês futuro, a fatura inteira). */
  outflow: number;
  /** income - outflow: o que sobra no fim do mês. */
  free: number;
  /** Mês que ainda não chegou. */
  future: boolean;
  /** Nenhuma entrada pessoal num mês futuro: usa o salário do cadastro. */
  estimatedIncome: boolean;
  /** Contas ainda não lançadas: repete as contas do mês atual. */
  estimatedBills: boolean;
}

/**
 * Busca `before` meses antes e `after` meses depois do mês atual.
 *
 * Sobra = entradas − saídas do próprio mês (nada passa de um mês para o outro).
 * Meses futuros sem entradas pessoais usam o salário do cadastro (somado às
 * entradas da casa); sem contas lançadas,
 * repetem as contas do mês atual, porque elas costumam ser lançadas mês a mês.
 */
export async function loadOverview(
  before: number,
  after: number,
  baseSalary: number,
): Promise<MonthOverview[]> {
  const now = currentMonth();
  const months = Array.from({ length: before + after + 1 }, (_, i) =>
    shiftMonth(now, i - before),
  );

  // Uma requisição só para todos os meses.
  const flows = await loadMonthFlows(months);
  const raw = months.map((month, i) => {
    const flow = flows[i];
    const amountOf = month > now ? (e: AgendaEntry) => e.amount : cashAmount;
    const sum = (kind: string) =>
      flow.agenda
        .filter((e) => e.kind === kind)
        .reduce((acc, e) => acc + amountOf(e), 0);
    return {
      month,
      personalNet: flow.incomes.net - flow.houseNet,
      houseNet: flow.houseNet,
      bills: sum("expense"),
      rest: sum("debt") + sum("subscription") + sum("card") + flow.cashSupplies,
    };
  });

  const currentBills = raw.find((r) => r.month === now)?.bills ?? 0;

  return raw.map((r) => {
    const future = r.month > now;
    const estimatedIncome = future && r.personalNet === 0 && baseSalary > 0;
    const estimatedBills = future && r.bills === 0 && currentBills > 0;
    const income = (estimatedIncome ? baseSalary : r.personalNet) + r.houseNet;
    const outflow = (estimatedBills ? currentBills : r.bills) + r.rest;
    return {
      month: r.month,
      income,
      outflow,
      free: income - outflow,
      future,
      estimatedIncome,
      estimatedBills,
    };
  });
}
