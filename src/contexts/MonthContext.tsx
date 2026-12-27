import React, { useState } from "react";
import { currentMonth } from "../utils/format";
import { MonthContext } from "./month";

export function MonthProvider({ children }: { children: React.ReactNode }) {
  const [month, setMonth] = useState<string>(currentMonth);
  return (
    <MonthContext.Provider value={{ month, setMonth }}>
      {children}
    </MonthContext.Provider>
  );
}
