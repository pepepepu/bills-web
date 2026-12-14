import { loadAgendaData, openAmount } from "../pages/Agenda";
import { cashSuppliesTotal, sumIncomes } from "../utils/cashflow";
import { listIncomes } from "./incomeServices";
import { listSupplies } from "./supplyServices";

/**
 * Entradas e saídas de um mês para o usuário (Home, Previsões e Compras usam
 * a mesma conta, para os números baterem).
 * - Entradas: as minhas pessoais + as "Da casa" (vales ficam fora do líquido).
 * - Saídas: contas + dívidas + assinaturas + compras feitas em dinheiro.
 *   Compras no vale nunca entram.
 */
export async function loadMonthFlow(month: string) {
  const [{ entries: agenda, cards }, incomes, supplies] = await Promise.all([
    loadAgendaData(month),
    listIncomes(month, "available"),
    listSupplies(month),
  ]);
  const totals = sumIncomes(incomes);
  const houseNet = sumIncomes(incomes.filter((i) => i.isShared)).net;
  const bills = agenda.reduce((acc, e) => acc + e.amount, 0);
  const cashSupplies = cashSuppliesTotal(supplies);
  const outflow = bills + cashSupplies;
  return {
    agenda,
    incomes: totals,
    /** Parte do líquido que veio de entradas "Da casa". */
    houseNet,
    supplies,
    /** Contas + dívidas + assinaturas. */
    bills,
    cashSupplies,
    outflow,
    /** Entradas líquidas − saídas. */
    remaining: totals.net - outflow,
    /** Só contas, dívidas e assinaturas em aberto (compras não entram). */
    toPay: agenda.reduce((acc, e) => acc + openAmount(e), 0),
    cards,
  };
}

export type MonthFlow = Awaited<ReturnType<typeof loadMonthFlow>>;
