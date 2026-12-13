import { loadAgenda } from "../pages/Agenda";
import { cashSuppliesTotal, sumIncomes } from "../utils/cashflow";
import { listIncomes } from "./incomeServices";
import { listSupplies } from "./supplyServices";

/**
 * Entradas e saídas de um mês para o usuário (Home, Previsões e Compras usam
 * a mesma conta, para os números baterem).
 * - Entradas: só as pessoais (as "Da casa" ficam de fora).
 * - Saídas: contas + dívidas + assinaturas + compras feitas em dinheiro.
 *   Compras no vale nunca entram.
 */
export async function loadMonthFlow(month: string) {
  const [agenda, incomes, supplies] = await Promise.all([
    loadAgenda(month),
    listIncomes(month, "mine"),
    listSupplies(month),
  ]);
  const totals = sumIncomes(incomes);
  const bills = agenda.reduce((acc, e) => acc + e.amount, 0);
  const cashSupplies = cashSuppliesTotal(supplies);
  const outflow = bills + cashSupplies;
  return {
    agenda,
    incomes: totals,
    supplies,
    /** Contas + dívidas + assinaturas. */
    bills,
    cashSupplies,
    outflow,
    /** Entradas líquidas − saídas. */
    remaining: totals.net - outflow,
    /** Só contas, dívidas e assinaturas em aberto (compras não entram). */
    toPay: agenda.filter((e) => !e.paid).reduce((acc, e) => acc + e.amount, 0),
  };
}

export type MonthFlow = Awaited<ReturnType<typeof loadMonthFlow>>;
