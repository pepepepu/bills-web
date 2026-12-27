import { useEffect, useState } from "react";
import type { HouseMember } from "../interfaces/finance";
import { dataCache } from "../services/cache";
import { listMembers } from "../services/houseServices";

const CACHE_KEY = "members";

const cached = () => dataCache.get<HouseMember[]>(CACHE_KEY)?.value;

/** Membros da casa (para "quem pagou" e "devedor"). */
export function useMembers() {
  const [members, setMembers] = useState<HouseMember[]>(() => cached() ?? []);

  useEffect(() => {
    if (cached()) return;
    listMembers()
      .then((data) => {
        dataCache.set(CACHE_KEY, data);
        setMembers(data);
      })
      .catch(() => setMembers([]));
  }, []);

  return members;
}
