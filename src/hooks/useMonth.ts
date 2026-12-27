import { useContext } from "react";
import { MonthContext } from "../contexts/month";

export function useMonth() {
  return useContext(MonthContext);
}
