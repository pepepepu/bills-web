import { useCallback, useMemo, useState, type ReactNode } from "react";
import { HIDE_VALUES_STORAGE_KEY, HideValuesContext } from "./hideValues";

const readStored = () => {
  try {
    return localStorage.getItem(HIDE_VALUES_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
};

const store = (hidden: boolean) => {
  try {
    localStorage.setItem(HIDE_VALUES_STORAGE_KEY, hidden ? "1" : "0");
  } catch {
    return;
  }
};

export function HideValuesProvider({ children }: { children: ReactNode }) {
  const [hidden, setHidden] = useState(readStored);

  const toggle = useCallback(() => {
    store(!hidden);
    setHidden(!hidden);
  }, [hidden]);

  const value = useMemo(() => ({ hidden, toggle }), [hidden, toggle]);

  return (
    <HideValuesContext.Provider value={value}>{children}</HideValuesContext.Provider>
  );
}
