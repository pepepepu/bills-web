import { formatBRL, MASKED_BRL } from "../utils/format";
import { useHideValues } from "./useHideValues";

const masked: typeof formatBRL = () => MASKED_BRL;

export const useMoney = () => (useHideValues().hidden ? masked : formatBRL);
