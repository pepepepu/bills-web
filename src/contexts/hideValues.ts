import { createContext } from "react";

export interface HideValuesData {
  hidden: boolean;
  toggle: () => void;
}

export const HideValuesContext = createContext<HideValuesData>({
  hidden: false,
  toggle: () => undefined,
});

export const HIDE_VALUES_STORAGE_KEY = "@Bills:hide-values";
