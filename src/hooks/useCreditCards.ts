import { listCreditCards } from "../services/creditCards";
import { useAsync } from "./useAsync";
import { useMonth } from "./useMonth";

export function useCreditCards() {
  const { month } = useMonth();
  const { data, loading, error, reload } = useAsync(
    () => listCreditCards(month),
    [month],
    "credit-cards",
  );
  return { cards: data ?? [], loading, failed: !!error, reload };
}
