import { listCreditCards } from "../services/creditCards";
import { useAsync } from "./useAsync";
import { useMonth } from "./useMonth";

export function useCreditCards() {
  const { month } = useMonth();
  const { data, reload } = useAsync(
    () => listCreditCards(month).catch(() => []),
    [month],
    "credit-cards",
  );
  return { cards: data ?? [], reload };
}
