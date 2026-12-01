import styled, { keyframes } from "styled-components";
import MonthSwitcher from "./MonthSwitcher";

const dockIn = keyframes`
  0%   { opacity: 0; transform: translate(-50%, 140%) scale(0.92); filter: blur(6px); }
  60%  { opacity: 1; filter: blur(0); }
  100% { opacity: 1; transform: translate(-50%, 0) scale(1); }
`;

/** Desktop: seletor de mês flutuando no rodapé, por cima do conteúdo. */
const Dock = styled.div`
  position: absolute;
  left: 50%;
  bottom: 1.5rem;
  z-index: 20;
  width: min(400px, calc(100% - 3rem));
  display: flex;
  align-items: center;
  padding: 6px;
  border-radius: 9999px;
  background: ${({ theme }) => theme.colors.glassStrong};
  backdrop-filter: ${({ theme }) => theme.blur.bar};
  -webkit-backdrop-filter: ${({ theme }) => theme.blur.bar};
  border: 0.5px solid ${({ theme }) => theme.colors.glassEdge};
  box-shadow:
    inset 0 1px 0 ${({ theme }) => theme.colors.glassHighlight},
    0 18px 50px rgba(60, 40, 120, 0.18),
    0 4px 12px rgba(0, 0, 0, 0.06);
  transform: translateX(-50%);
  animation: ${dockIn} 0.7s ${({ theme }) => theme.motion.spring} backwards;

  /* o vidro já é do dock: os filhos ficam "chapados" */
  & > div {
    background: transparent;
    box-shadow: none;
    border: none;
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
  }
`;

/**
 * Seletor de mês do desktop: fica fixo no rodapé, fora das telas, para não
 * ser recriado (nem reanimado) ao navegar entre elas.
 */
const MonthDock = () => (
  <Dock>
    <MonthSwitcher />
  </Dock>
);

export default MonthDock;
