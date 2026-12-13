import { useEffect, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import styled, { css } from "styled-components";
import { CalendarDots, House, Plus } from "@phosphor-icons/react";
import { useSheetState } from "../../hooks/useSheetState";
import {
  burstIn,
  burstOut,
  fadeIn,
  fadeOut,
  pop,
} from "../../styles/animations";
import { glassBar } from "../../styles/glass";
import { createOptions } from "./createOptions";

const ITEM_W = 76;
const ITEM_H = 54;

/** Posição de cada subopção no leque (mesma ordem de createOptions). */
const fanPositions = [
  { x: -150, y: -74 },
  { x: -107, y: -160 },
  { x: -39, y: -209 },
  { x: 39, y: -209 },
  { x: 107, y: -160 },
  { x: 150, y: -74 },
];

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
    transform ${({ theme }) => theme.motion.duration.tap} ${({ theme }) => theme.motion.tap};

  svg {
    font-size: 1.45rem;
  }

  &:active {
    transform: scale(0.94);
  }

  &.active {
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
  background: var(--glass-bar);
  backdrop-filter: ${({ theme }) => theme.blur.bar};
  -webkit-backdrop-filter: ${({ theme }) => theme.blur.bar};
  animation: ${({ $closing }) => ($closing ? fadeOut : fadeIn)}
    ${({ theme }) => theme.motion.duration.quick} ease both;
`;

const Option = styled.button<{ $closing: boolean; $i: number }>`
  position: absolute;
  left: 50%;
  top: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.35rem;
  width: 76px;
  color: ${({ theme }) => theme.colors.text.body};
  font-size: 0.75rem;
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  transform: translate(calc(-50% + var(--x)), var(--y));

  ${({ $closing, $i, theme }) =>
    $closing
      ? css`
          animation: ${burstOut} ${theme.motion.duration.exit} ${theme.motion.exit} both;
          animation-delay: ${(createOptions.length - 1 - $i) * 25}ms;
        `
      : css`
          animation: ${burstIn} ${theme.motion.duration.spring} ${theme.motion.spring} both;
          animation-delay: ${$i * 30}ms;
        `}

  &:active .bubble {
    transform: scale(0.9);
  }
`;

const Bubble = styled.span<{ $color: string }>`
  width: 56px;
  height: 56px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: ${({ theme }) => theme.ink.onAccent};
  font-size: 1.6rem;
  background-color: ${({ $color }) => $color};
  background-image: linear-gradient(
    150deg,
    rgba(255, 255, 255, 0.28) 0%,
    rgba(255, 255, 255, 0) 60%
  );
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.3),
    ${({ theme }) => theme.shadows.e2};
  transition: transform ${({ theme }) => theme.motion.duration.tap} ${({ theme }) => theme.motion.tap};
`;

const OptionLabel = styled.span`
  padding: 0.2rem 0.6rem;
  border-radius: 9999px;
  background: ${({ theme }) => theme.bg.elevated};
  box-shadow: ${({ theme }) => theme.shadows.e1};
`;

const BottomNav = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [menu, setMenu, closing] = useSheetState<true>();
  const open = !!menu && !closing;
  const index = pathname.startsWith("/home")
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
          <Backdrop $closing={closing} onClick={() => setMenu(null)} />,
          document.body,
        )}
      <Bar>
        <Indicator $index={index} />
        <Item to="/home" aria-label="Início">
          <House weight={index === 0 ? "fill" : "regular"} />
          Início
        </Item>
        <FabSlot>
          {menu && createOptionsList(closing, pick)}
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
        <Item to="/agenda" aria-label="Agenda">
          <CalendarDots weight={index === 2 ? "fill" : "regular"} />
          Agenda
        </Item>
      </Bar>
    </Nav>
  );
};

function createOptionsList(closing: boolean, pick: (to: string) => void) {
  return createOptions.map((o, i) => {
    const Icon = o.icon;
    return (
      <Option
        key={o.to}
        type="button"
        $closing={closing}
        $i={i}
        style={
          {
            "--x": `${fanPositions[i].x}px`,
            "--y": `${fanPositions[i].y}px`,
          } as CSSProperties
        }
        onClick={() => pick(o.to)}
      >
        <Bubble className="bubble" $color={o.color}>
          <Icon weight="fill" />
        </Bubble>
        <OptionLabel>{o.label}</OptionLabel>
      </Option>
    );
  });
}

export default BottomNav;
