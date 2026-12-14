import { useEffect } from "react";
import { createPortal } from "react-dom";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import styled from "styled-components";
import { CalendarDots, House, Plus } from "@phosphor-icons/react";
import { useSheetState } from "../../hooks/useSheetState";
import {
  fadeIn,
  fadeOut,
  modalIn,
  modalOut,
  pop,
} from "../../styles/animations";
import { glassBar, glassSheet } from "../../styles/glass";
import CreateGrid from "./CreateGrid";

const ITEM_W = 76;
const ITEM_H = 54;

const Nav = styled.nav`
  position: relative;
  z-index: 50;
  flex-shrink: 0;
  display: flex;
  justify-content: center;
  padding: 0.5rem 1rem calc(0.75rem + env(safe-area-inset-bottom));
`;

const Bar = styled.div`
  ${glassBar}
  position: relative;
  display: grid;
  grid-template-columns: ${ITEM_W}px ${ITEM_W}px ${ITEM_W}px;
  align-items: center;
  padding: 6px;
  border-radius: 9999px;
`;

/** Bolha que desliza até o item ativo. */
const Indicator = styled.span<{ $index: number }>`
  position: absolute;
  top: 6px;
  left: 6px;
  width: ${ITEM_W}px;
  height: ${ITEM_H}px;
  border-radius: 9999px;
  background: ${({ theme }) => theme.accent.soft};
  transform: translateX(${({ $index }) => Math.max($index, 0) * ITEM_W}px)
    scale(${({ $index }) => ($index < 0 ? 0.6 : 1)});
  opacity: ${({ $index }) => ($index < 0 ? 0 : 1)};
  transition:
    transform ${({ theme }) => theme.motion.duration.spring} ${({ theme }) => theme.motion.spring},
    opacity ${({ theme }) => theme.motion.duration.quick} ease;
`;

const Item = styled(NavLink)`
  position: relative;
  z-index: 1;
  width: ${ITEM_W}px;
  height: ${ITEM_H}px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  border-radius: 9999px;
  color: ${({ theme }) => theme.ink.secondary};
  font-size: 0.6875rem;
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  transition:
    color ${({ theme }) => theme.motion.duration.quick} ease,
    opacity ${({ theme }) => theme.motion.duration.quick} ease,
    transform ${({ theme }) => theme.motion.duration.tap} ${({ theme }) => theme.motion.tap};

  svg {
    font-size: 1.45rem;
  }

  &:active {
    transform: scale(0.94);
  }

  [data-menu="true"] > & {
    opacity: 0.42;
    pointer-events: none;
  }

  [data-menu="false"] > &.active {
    color: ${({ theme }) => theme.accent.ink};

    svg {
      color: ${({ theme }) => theme.accent.base};
    }

    svg {
      animation: ${pop} 0.45s ${({ theme }) => theme.motion.bounce};
    }
  }
`;

const FabSlot = styled.div`
  position: relative;
  z-index: 2;
  display: flex;
  justify-content: center;
`;

const Fab = styled.button<{ $open: boolean }>`
  width: 54px;
  height: 54px;
  border-radius: 9999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: ${({ theme }) => theme.ink.onAccent};
  font-size: 1.6rem;
  background: ${({ theme, $open }) =>
    $open ? theme.colors.secondary : theme.accent.gradient};
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.2),
    ${({ theme, $open }) => ($open ? theme.shadows.e2 : theme.shadows.button)};
  transition:
    transform ${({ theme }) => theme.motion.duration.tap} ${({ theme }) => theme.motion.tap},
    background ${({ theme }) => theme.motion.duration.quick} ease,
    box-shadow ${({ theme }) => theme.motion.duration.quick} ease;

  svg {
    transition: transform ${({ theme }) => theme.motion.duration.spring} ${({ theme }) => theme.motion.spring};
    transform: rotate(${({ $open }) => ($open ? 135 : 0)}deg);
  }

  &:active {
    transform: scale(0.94);
  }
`;

const Backdrop = styled.div<{ $closing: boolean }>`
  position: fixed;
  inset: 0;
  z-index: 45;
  background: var(--scrim);
  backdrop-filter: ${({ theme }) => theme.blur.backdrop};
  -webkit-backdrop-filter: ${({ theme }) => theme.blur.backdrop};
  animation: ${({ $closing }) => ($closing ? fadeOut : fadeIn)}
    ${({ theme }) => theme.motion.duration.quick} ease both;
`;

const Panel = styled.div<{ $closing: boolean }>`
  ${glassSheet}
  position: fixed;
  left: 16px;
  right: 16px;
  bottom: calc(env(safe-area-inset-bottom) + 96px);
  z-index: 55;
  max-width: 420px;
  margin: 0 auto;
  padding: 12px;
  border-radius: ${({ theme }) => theme.radius.xl};
  transform-origin: bottom center;
  animation: ${({ $closing }) => ($closing ? modalOut : modalIn)}
    ${({ theme, $closing }) =>
      $closing ? theme.motion.duration.exit : theme.motion.duration.spring}
    ${({ theme, $closing }) => ($closing ? theme.motion.exit : theme.motion.spring)}
    both;
`;

const BottomNav = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [menu, setMenu, closing] = useSheetState<true>();
  const open = !!menu && !closing;
  const index = open
    ? -1
    : pathname.startsWith("/home")
    ? 0
    : pathname.startsWith("/agenda")
      ? 2
      : -1;

  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menu, setMenu]);

  const pick = (to: string) => {
    setMenu(null);
    navigate(`${to}?novo=1`);
  };

  return (
    <Nav>
      {menu &&
        createPortal(
          <>
            <Backdrop $closing={closing} onClick={() => setMenu(null)} />
            <Panel $closing={closing} aria-label="Novo">
              <CreateGrid onPick={pick} />
            </Panel>
          </>,
          document.body,
        )}
      <Bar data-menu={open}>
        <Indicator $index={index} />
        <Item to="/home" aria-label="Início" tabIndex={open ? -1 : undefined} aria-disabled={open}>
          <House weight={index === 0 ? "fill" : "regular"} />
          Início
        </Item>
        <FabSlot>
          <Fab
            type="button"
            $open={open}
            aria-label={open ? "Fechar menu Novo" : "Novo"}
            aria-expanded={open}
            onClick={() => setMenu(open ? null : true)}
          >
            <Plus weight="bold" />
          </Fab>
        </FabSlot>
        <Item to="/agenda" aria-label="Agenda" tabIndex={open ? -1 : undefined} aria-disabled={open}>
          <CalendarDots weight={index === 2 ? "fill" : "regular"} />
          Agenda
        </Item>
      </Bar>
    </Nav>
  );
};

export default BottomNav;
