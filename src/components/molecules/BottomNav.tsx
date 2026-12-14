import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { NavLink, useLocation } from "react-router-dom";
import styled, { css } from "styled-components";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CalendarBlank, House, SquaresFour, X } from "@phosphor-icons/react";
import { pop } from "../../styles/animations";
import { glassBar } from "../../styles/glass";
import { media } from "../../styles/medias";
import { typography } from "../../styles/typography";
import { MODULE_SHORTCUTS } from "./moduleShortcuts";
import { IconTile } from "./ui";

const ITEM_W = 76;
const ITEM_H = 54;
const FAB = 56;
const EASE = [0.22, 1, 0.36, 1] as const;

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

  @media (prefers-reduced-motion: reduce) {
    transition: opacity 0.15s ease;
  }
`;

const Item = styled(NavLink)<{ $active: boolean; $dimmed: boolean }>`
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
  font-size: 0.6875rem;
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  color: ${({ theme, $active }) => ($active ? theme.accent.ink : theme.ink.secondary)};
  opacity: ${({ $dimmed }) => ($dimmed ? 0.42 : 1)};
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  transition:
    color ${({ theme }) => theme.motion.duration.quick} ease,
    opacity ${({ theme }) => theme.motion.duration.quick} ease,
    transform ${({ theme }) => theme.motion.duration.tap} ${({ theme }) => theme.motion.tap};

  svg {
    font-size: 1.45rem;
    color: ${({ theme, $active }) => ($active ? theme.accent.base : "currentColor")};
    animation: ${({ $active }) => ($active ? pop : "none")} 0.45s ${({ theme }) => theme.motion.bounce};
  }

  &:active {
    transform: scale(0.94);
  }
`;

const FabSlot = styled.div`
  position: relative;
  z-index: 2;
  display: flex;
  justify-content: center;
`;

const Fab = styled.button<{ $open: boolean; $inModule: boolean }>`
  position: relative;
  width: ${FAB}px;
  height: ${FAB}px;
  border-radius: 9999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 1.5rem;
  background: ${({ theme, $open }) => ($open ? theme.ink.primary : theme.accent.fill)};
  color: ${({ theme, $open }) =>
    $open && theme.mode === "dark" ? theme.bg.canvas : theme.ink.onAccent};
  box-shadow: ${({ theme, $open, $inModule }) =>
    $open
      ? theme.shadows.e2
      : $inModule
        ? `0 0 0 3px ${theme.accent.soft}, ${theme.shadows.button}`
        : theme.shadows.button};
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  cursor: pointer;
  transition:
    transform ${({ theme }) => theme.motion.duration.tap} ${({ theme }) => theme.motion.tap},
    background-color ${({ theme }) => theme.motion.duration.quick} ease,
    color ${({ theme }) => theme.motion.duration.quick} ease,
    box-shadow ${({ theme }) => theme.motion.duration.quick} ease;

  &:active {
    transform: scale(0.94);
  }
`;

const FabIcon = styled(motion.span)`
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
`;

const Backdrop = styled(motion.div)`
  position: fixed;
  inset: 0;
  z-index: 45;
  background: var(--scrim);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  touch-action: none;
  -webkit-tap-highlight-color: transparent;
`;

const Panel = styled(motion.div)`
  position: fixed;
  left: 16px;
  right: 16px;
  bottom: calc(env(safe-area-inset-bottom) + 0.75rem + ${ITEM_H + 12}px + 12px);
  z-index: 55;
  max-width: 420px;
  margin: 0 auto;
  padding: 20px 8px 18px;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1rem 0.25rem;
  background: ${({ theme }) => theme.bg.grouped};
  border: 0.5px solid ${({ theme }) => theme.colors.separator};
  border-radius: 28px;
  box-shadow: ${({ theme }) => theme.shadows.e3};
  transform-origin: bottom center;
  outline: none;

  ${media.tabletAndUp} {
    max-width: 460px;
  }
`;

const Shortcut = styled(motion.create(NavLink))<{ $current: boolean }>`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.45rem;
  min-height: 48px;
  padding: 0.25rem 0;
  ${typography.footnote}
  font-weight: ${({ $current }) => ($current ? 600 : 500)};
  color: ${({ theme, $current }) => ($current ? theme.accent.ink : theme.ink.primary)};
  text-align: center;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;

  ${({ $current, theme }) =>
    $current &&
    css`
      > span:first-child {
        outline: 2px solid ${theme.accent.base};
        outline-offset: 2px;
      }
    `}
`;

const TileFrame = styled.span`
  display: inline-flex;
  border-radius: 16px;
`;

const BottomNav = () => {
  const { pathname } = useLocation();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const fabRef = useRef<HTMLButtonElement>(null);
  const inModule = MODULE_SHORTCUTS.some((m) => pathname.startsWith(m.to));
  const index = open
    ? -1
    : pathname.startsWith("/home")
      ? 0
      : pathname.startsWith("/agenda")
        ? 2
        : -1;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setOpen(false);
      fabRef.current?.focus({ preventScroll: true });
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open]);

  const close = () => setOpen(false);

  return (
    <Nav aria-label="Navegação principal">
      {createPortal(
        <AnimatePresence>
          {open && (
            <Backdrop
              key="backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={close}
            />
          )}
          {open && (
            <Panel
              key="panel"
              id="bottom-nav-menu"
              role="dialog"
              aria-label="Menu"
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.94 }}
              animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: reduce ? 0.15 : 0.3, ease: EASE }}
            >
              {MODULE_SHORTCUTS.map((s, i) => {
                const current = pathname.startsWith(s.to);
                return (
                  <Shortcut
                    key={s.to}
                    to={s.to}
                    $current={current}
                    aria-current={current ? "page" : undefined}
                    initial={reduce ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.28, ease: EASE, delay: reduce ? 0 : 0.04 + i * 0.025 }}
                    whileTap={reduce ? undefined : { scale: 0.94 }}
                    onClick={close}
                  >
                    <TileFrame>
                      <IconTile $tone={s.tone} $size={48}>
                        {s.icon}
                      </IconTile>
                    </TileFrame>
                    {s.label}
                  </Shortcut>
                );
              })}
            </Panel>
          )}
        </AnimatePresence>,
        document.body,
      )}
      <Bar>
        <Indicator $index={index} />
        <Item
          to="/home"
          $active={index === 0}
          $dimmed={open}
          aria-current={index === 0 ? "page" : undefined}
          onClick={close}
        >
          <House weight={index === 0 ? "fill" : "regular"} />
          Início
        </Item>
        <FabSlot>
          <Fab
            ref={fabRef}
            type="button"
            $open={open}
            $inModule={inModule}
            aria-label={open ? "Fechar menu" : "Menu"}
            aria-expanded={open}
            aria-haspopup="dialog"
            aria-controls={open ? "bottom-nav-menu" : undefined}
            onClick={() => setOpen(!open)}
          >
            <AnimatePresence initial={false}>
              <FabIcon
                key={open ? "close" : "menu"}
                initial={reduce ? { opacity: 0 } : { opacity: 0, rotate: open ? -90 : 90, scale: 0.6 }}
                animate={{ opacity: 1, rotate: 0, scale: 1 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, rotate: open ? 90 : -90, scale: 0.6 }}
                transition={{ duration: 0.22, ease: EASE }}
              >
                {open ? <X weight="bold" /> : <SquaresFour weight="fill" />}
              </FabIcon>
            </AnimatePresence>
          </Fab>
        </FabSlot>
        <Item
          to="/agenda"
          $active={index === 2}
          $dimmed={open}
          aria-current={index === 2 ? "page" : undefined}
          onClick={close}
        >
          <CalendarBlank weight={index === 2 ? "fill" : "regular"} />
          Agenda
        </Item>
      </Bar>
    </Nav>
  );
};

export default BottomNav;
