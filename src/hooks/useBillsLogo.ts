import { useTheme } from "styled-components";
import billsLogo from "../assets/logos/bills-logo.svg";
import billsLogoDark from "../assets/logos/bills-logo-dark.svg";

/** Logo com o texto claro no modo escuro. */
export const useBillsLogo = () =>
  useTheme().mode === "dark" ? billsLogoDark : billsLogo;
