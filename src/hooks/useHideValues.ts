import { useContext } from "react";
import { HideValuesContext } from "../contexts/hideValues";

export const useHideValues = () => useContext(HideValuesContext);
