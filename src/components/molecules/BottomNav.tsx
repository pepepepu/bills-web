import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import styled, { css } from "styled-components";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowCircleDown,
  CalendarBlank,
  CaretRight,
  CreditCard,
  HandArrowDown,
  HandCoins,
  House,
  Plus,
  Receipt,
  Repeat,
  ShoppingCart,
  SquaresFour,
  type Icon,
} from "@phosphor-icons/react";
import { pop } from "../../styles/animations";
import { typography } from "../../styles/typography";

interface CreateItem {
  to: string;
  title: string;
  description: string;
  icon: Icon;
  color: string;
}

const CREATE_ITEMS: CreateItem[] = [
  {
    to: "/entradas",
    title: "Nova entrada",
    description: "Salário, freela ou ganho extra",
    icon: ArrowCircleDown,
    color: "var(--tile-income)",
  },
  {
    to: "/contas",
    title: "Nova conta",
    description: "Despesa fixa ou conta da casa",
    icon: Receipt,
    color: "var(--tile-expense)",
  },
  {
    to: "/dividas",
    title: "Nova dívida",
    description: "Parcela, empréstimo ou pendência",
    icon: HandCoins,
    color: "var(--tile-debt)",
  },
  {
    to: "/assinaturas",
    title: "Nova assinatura",
    description: "Serviço ou plano recorrente",
    icon: Repeat,
    color: "var(--tile-subscription)",
  },
  {
    to: "/compras",
    title: "Nova compra",
    description: "Mercado, vale ou gasto do dia a dia",
    icon: ShoppingCart,
    color: "var(--tile-supply)",
  },
];

interface ModuleItem {
  to: string;
  label: string;
  icon: Icon;
  color: string;
}

const MODULES: ModuleItem[] = [
  { to: "/entradas", label: "Entradas", icon: ArrowCircleDown, color: "var(--tile-income)" },
  { to: "/contas", label: "Contas", icon: Receipt, color: "var(--tile-expense)" },
  { to: "/dividas", label: "Dívidas", icon: HandCoins, color: "var(--tile-debt)" },
  { to: "/compras", label: "Compras", icon: ShoppingCart, color: "var(--tile-supply)" },
  { to: "/assinaturas", label: "Assinaturas", icon: Repeat, color: "var(--tile-subscription)" },
  { to: "/cartoes", label: "Cartões", icon: CreditCard, color: "var(--tile-card)" },
  { to: "/receber", label: "A receber", icon: HandArrowDown, color: "var(--tile-receivable)" },
];

const EASE = [0.22, 1, 0.36, 1] as const;
const BAR_H = 60;
const TAB_W = 76;
const OVERLAY_BOTTOM = `calc(env(safe-area-inset-bottom) + 0.75rem + ${BAR_H}px + 12px)`;

const Nav = styled.nav`
  position: relative;
  z-index: 50;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 0.5rem 1rem calc(0.75rem + env(safe-area-inset-bottom));
`;

const Pill = styled.div`
  position: relative;
  display: grid;
  grid-template-columns: repeat(3, ${TAB_W}px);
  height: ${BAR_H}px;
  padding: 5px;
  border-radius: 9999px;
  background: ${({ theme }) => theme.bg.elevated};
  border: 0.5px solid ${({ theme }) => theme.colors.borderLight};
  box-shadow: ${({ theme }) => theme.shadows.e2};
`;

const Indicator = styled.span<{ $index: number }>`
  position: absolute;
  top: 5px;
  left: 5px;
  width: ${TAB_W}px;
  height: ${BAR_H - 11}px;
  border-radius: 9999px;
  background: ${({ theme }) => theme.accent.soft};
  transform: translateX(${({ $index }) => Math.max($index, 0) * TAB_W}px)
    scale(${({ $index }) => ($index < 0 ? 0.6 : 1)});
  opacity: ${({ $index }) => ($index < 0 ? 0 : 1)};
  transition:
    transform ${({ theme }) => theme.motion.duration.spring} ${({ theme }) => theme.motion.spring},
    opacity ${({ theme }) => theme.motion.duration.quick} ease;

  @media (prefers-reduced-motion: reduce) {
    transition: opacity 0.15s ease;
  }
`;

const tabStyles = `
  position: relative;
  z-index: 1;
  width: ${TAB_W}px;
  height: ${BAR_H - 11}px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  border-radius: 9999px;
  font-size: 0.6875rem;
  font-weight: 600;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  cursor: pointer;
`;

const tabState = css<{ $active: boolean }>`
  ${tabStyles}

  color: ${({ theme, $active }) => ($active ? theme.accent.ink : theme.ink.secondary)};
  transition:
    color ${({ theme }) => theme.motion.duration.quick} ease,
    transform ${({ theme }) => theme.motion.duration.tap} ${({ theme }) => theme.motion.tap};

  svg {
    font-size: 1.4rem;
    color: ${({ theme, $active }) => ($active ? theme.accent.base : "currentColor")};
    animation: ${({ $active }) => ($active ? pop : "none")} 0.45s ${({ theme }) => theme.motion.bounce};
  }

  &:active {
    transform: scale(0.94);
  }
`;

const Tab = styled(NavLink)<{ $active: boolean }>`
  ${tabState}
`;

const TabButton = styled.button<{ $active: boolean }>`
  ${tabState}
`;

const Fab = styled.button<{ $open: boolean }>`
  flex-shrink: 0;
  width: ${BAR_H}px;
  height: ${BAR_H}px;
  border-radius: 9999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 1.6rem;
  color: ${({ theme, $open }) => ($open ? theme.bg.canvas : theme.ink.onAccent)};
  background: ${({ theme, $open }) => ($open ? theme.ink.primary : theme.accent.fill)};
  box-shadow: ${({ theme, $open }) => ($open ? theme.shadows.e2 : theme.shadows.button)};
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  cursor: pointer;
  transition:
    transform ${({ theme }) => theme.motion.duration.tap} ${({ theme }) => theme.motion.tap},
    background-color ${({ theme }) => theme.motion.duration.quick} ease,
    color ${({ theme }) => theme.motion.duration.quick} ease,
    box-shadow ${({ theme }) => theme.motion.duration.quick} ease;

  svg {
    transition: transform ${({ theme }) => theme.motion.duration.spring} ${({ theme }) => theme.motion.spring};
    transform: rotate(${({ $open }) => ($open ? 45 : 0)}deg);
  }

  &:active {
    transform: scale(0.94);
  }

  @media (prefers-reduced-motion: reduce) {
    svg {
      transition: none;
    }
  }
`;

const Backdrop = styled(motion.div)`
  position: fixed;
  inset: 0;
  z-index: 45;
  background: var(--scrim);
  backdrop-filter: ${({ theme }) => theme.blur.backdrop};
  -webkit-backdrop-filter: ${({ theme }) => theme.blur.backdrop};
  touch-action: none;
  -webkit-tap-highlight-color: transparent;
`;

const Menu = styled.div`
  position: fixed;
  top: calc(env(safe-area-inset-top) + 16px);
  bottom: ${OVERLAY_BOTTOM};
  left: 16px;
  right: 16px;
  z-index: 55;
  max-width: 520px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 10px;
  pointer-events: none;
`;

const ModulesSheet = styled(motion.div)`
  position: fixed;
  left: 16px;
  right: 16px;
  bottom: ${OVERLAY_BOTTOM};
  z-index: 55;
  max-width: 520px;
  max-height: calc(100dvh - env(safe-area-inset-top) - ${BAR_H}px - 64px);
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  padding: 0 8px 8px;
  overflow-y: auto;
  overscroll-behavior: contain;
  background: ${({ theme }) => theme.bg.elevated};
  border: 0.5px solid ${({ theme }) => theme.colors.borderLight};
  border-radius: 24px;
  box-shadow: ${({ theme }) => theme.shadows.e3};
  transform-origin: bottom center;
  outline: none;
`;

const Handle = styled.span`
  flex-shrink: 0;
  align-self: center;
  width: 36px;
  height: 5px;
  margin: 8px 0 6px;
  border-radius: 9999px;
  background: ${({ theme }) => theme.colors.fillStrong};
`;

const SheetTitle = styled.h2`
  ${typography.footnote}
  padding: 2px 12px 6px;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: ${({ theme }) => theme.ink.secondary};
`;

const ModuleLink = styled(NavLink)`
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 52px;
  padding: 0 12px 0 9px;
  border-radius: 14px;
  ${typography.callout}
  color: ${({ theme }) => theme.ink.primary};
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  transition:
    background-color ${({ theme }) => theme.motion.duration.tap} ease,
    transform ${({ theme }) => theme.motion.duration.tap} ${({ theme }) => theme.motion.tap};

  > span:nth-child(2) {
    flex: 1;
    min-width: 0;
  }

  > svg {
    flex-shrink: 0;
    font-size: 1rem;
    color: ${({ theme }) => theme.ink.muted};
  }

  &:active {
    transform: scale(0.98);
    background: ${({ theme }) => theme.colors.fill};
  }

  &.active {
    font-weight: 600;
    background: ${({ theme }) => theme.colors.fillStrong};
  }
`;

const ModuleTile = styled.span`
  flex-shrink: 0;
  width: 34px;
  height: 34px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  font-size: 1.15rem;
  color: ${({ theme }) => theme.ink.onAccent};
`;

const MenuItem = styled(motion.button)`
  flex: 1;
  min-height: 64px;
  max-height: 120px;
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 0 16px 0 14px;
  text-align: left;
  background: ${({ theme }) => theme.bg.elevated};
  border: 0.5px solid ${({ theme }) => theme.colors.separator};
  border-radius: 20px;
  pointer-events: auto;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;

  > svg {
    flex-shrink: 0;
    font-size: 1.1rem;
    color: ${({ theme }) => theme.ink.muted};
  }
`;

const MenuIcon = styled.span`
  flex-shrink: 0;
  width: 52px;
  height: 52px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 16px;
  color: ${({ theme }) => theme.ink.onAccent};
  font-size: 1.6rem;
`;

const MenuText = styled.span`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;

  strong {
    ${typography.headline}
    color: ${({ theme }) => theme.ink.primary};
  }

  small {
    ${typography.subhead}
    color: ${({ theme }) => theme.ink.secondary};
  }
`;

type Overlay = "plus" | "modules" | null;

const BottomNav = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const [overlay, setOverlay] = useState<Overlay>(null);
  const fabRef = useRef<HTMLButtonElement>(null);
  const menuTabRef = useRef<HTMLButtonElement>(null);
  const plusOpen = overlay === "plus";
  const modulesOpen = overlay === "modules";
  const inModule = MODULES.some((m) => pathname.startsWith(m.to));
  const index = plusOpen
    ? -1
    : modulesOpen || inModule
      ? 2
      : pathname.startsWith("/home")
        ? 0
        : pathname.startsWith("/agenda")
          ? 1
          : -1;

  useEffect(() => {
    if (!overlay) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setOverlay(null);
      (overlay === "plus" ? fabRef : menuTabRef).current?.focus({ preventScroll: true });
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [overlay]);

  const toggle = (next: Exclude<Overlay, null>) => setOverlay((o) => (o === next ? null : next));

  const create = (to: string) => {
    setOverlay(null);
    navigate(`${to}?novo=1`);
  };

  const count = CREATE_ITEMS.length;

  return (
    <Nav aria-label="Navegação principal">
      {createPortal(
        <AnimatePresence>
          {overlay && (
            <Backdrop
              key="backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setOverlay(null)}
            />
          )}
          {plusOpen && (
            <Menu key="menu" role="menu" aria-label="Novo">
              {CREATE_ITEMS.map(({ to, title, description, icon: Glyph, color }, i) => (
                <MenuItem
                  key={to}
                  type="button"
                  role="menuitem"
                  initial={reduce ? { opacity: 0 } : { opacity: 0, y: 28, scale: 0.96 }}
                  animate={
                    reduce
                      ? { opacity: 1, transition: { duration: 0.15 } }
                      : {
                          opacity: 1,
                          y: 0,
                          scale: 1,
                          transition: { duration: 0.42, ease: EASE, delay: (count - 1 - i) * 0.045 },
                        }
                  }
                  exit={
                    reduce
                      ? { opacity: 0, transition: { duration: 0.12 } }
                      : {
                          opacity: 0,
                          y: 16,
                          scale: 0.97,
                          transition: { duration: 0.18, ease: [0.4, 0, 1, 1], delay: i * 0.02 },
                        }
                  }
                  whileTap={reduce ? undefined : { scale: 0.98 }}
                  onClick={() => create(to)}
                >
                  <MenuIcon style={{ background: color }} aria-hidden>
                    <Glyph weight="bold" />
                  </MenuIcon>
                  <MenuText>
                    <strong>{title}</strong>
                    <small>{description}</small>
                  </MenuText>
                  <CaretRight weight="bold" aria-hidden />
                </MenuItem>
              ))}
            </Menu>
          )}
          {modulesOpen && (
            <ModulesSheet
              key="modules"
              role="dialog"
              aria-label="Menu"
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.98 }}
              animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
              transition={{ duration: reduce ? 0.15 : 0.28, ease: EASE }}
            >
              <Handle aria-hidden />
              <SheetTitle>Menu</SheetTitle>
              {MODULES.map(({ to, label, icon: Glyph, color }) => (
                <ModuleLink key={to} to={to} onClick={() => setOverlay(null)}>
                  <ModuleTile style={{ background: color }} aria-hidden>
                    <Glyph weight="bold" />
                  </ModuleTile>
                  <span>{label}</span>
                  <CaretRight weight="bold" aria-hidden />
                </ModuleLink>
              ))}
            </ModulesSheet>
          )}
        </AnimatePresence>,
        document.body,
      )}
      <Pill>
        <Indicator $index={index} />
        <Tab
          to="/home"
          $active={index === 0}
          aria-current={index === 0 ? "page" : undefined}
          onClick={() => setOverlay(null)}
        >
          <House weight={index === 0 ? "fill" : "regular"} />
          Início
        </Tab>
        <Tab
          to="/agenda"
          $active={index === 1}
          aria-current={index === 1 ? "page" : undefined}
          onClick={() => setOverlay(null)}
        >
          <CalendarBlank weight={index === 1 ? "fill" : "regular"} />
          Agenda
        </Tab>
        <TabButton
          ref={menuTabRef}
          type="button"
          $active={index === 2}
          aria-expanded={modulesOpen}
          aria-haspopup="dialog"
          onClick={() => toggle("modules")}
        >
          <SquaresFour weight={index === 2 ? "fill" : "regular"} />
          Menu
        </TabButton>
      </Pill>
      <Fab
        ref={fabRef}
        type="button"
        $open={plusOpen}
        aria-label={plusOpen ? "Fechar menu Novo" : "Novo"}
        aria-expanded={plusOpen}
        aria-haspopup="menu"
        onClick={() => toggle("plus")}
      >
        <Plus weight="bold" />
      </Fab>
    </Nav>
  );
};

export default BottomNav;
