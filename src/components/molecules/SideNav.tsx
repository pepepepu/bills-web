import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import styled, { css, keyframes } from "styled-components";
import {
  ArrowCircleDown,
  Calculator,
  CalendarDots,
  CaretDown,
  CreditCard,
  GearSix,
  HandArrowDown,
  HandCoins,
  House,
  Plus,
  Receipt,
  Repeat,
  ShoppingCart,
  SignOut,
} from "@phosphor-icons/react";
import { useBillsLogo } from "../../hooks/useBillsLogo";
import { glassBar, glassSheet } from "../../styles/glass";
import { squircle } from "../../styles/squircle";
import { pop } from "../../styles/animations";
import CreateGrid from "./CreateGrid";
import ThemeToggle from "./ThemeToggle";

/** Navegação lateral do desktop (no lugar da barra de baixo). */
const asideIn = keyframes`
  from { opacity: 0; transform: translateX(-24px); }
  to   { opacity: 1; transform: none; }
`;

const Aside = styled.aside`
  ${glassBar}
  position: relative;
  z-index: 30;
  width: 248px;
  flex-shrink: 0;
  height: calc(100dvh - 2rem);
  margin: 1rem 0 1rem 1rem;
  padding: 1.25rem 0.85rem 0.9rem;
  ${squircle(32)}
  display: flex;
  flex-direction: column;
  gap: 1rem;
  overflow: hidden;

  @media (max-height: 820px) {
    padding: 1rem 0.75rem 0.7rem;
    gap: 0.75rem;
  }

  animation: ${asideIn} 0.6s ${({ theme }) => theme.motion.spring} both;
`;

const LogoRow = styled.div`
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 0 0.25rem 0.25rem 0.5rem;
`;

const Logo = styled.img`
  width: 76px;
  height: 26px;
  object-fit: contain;
`;

const LogoActions = styled.div`
  display: flex;
  align-items: center;
  gap: 0.3rem;
`;

/** Atalho para Configurações, no canto direito da linha do logo. */
const SettingsLink = styled(NavLink)`
  width: 34px;
  height: 34px;
  border-radius: 9999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 1.15rem;
  color: ${({ theme }) => theme.colors.text.secondary};
  transition:
    background 0.25s ease,
    color 0.25s ease,
    transform 0.3s ${({ theme }) => theme.motion.spring};

  svg {
    transition: transform 0.6s ${({ theme }) => theme.motion.spring};
  }

  &:hover {
    background: ${({ theme }) => theme.colors.fill};
    color: ${({ theme }) => theme.colors.text.body};
  }

  &:hover svg {
    transform: rotate(90deg);
  }

  &:active {
    transform: scale(0.88);
  }

  &.active {
    color: ${({ theme }) => theme.colors.primary};
    background: ${({ theme }) => theme.colors.primaryLight};
  }

  &.active svg {
    transform: rotate(180deg);
  }
`;

/* ---------- Botão "Novo" + menu suspenso ---------- */

const NewWrap = styled.div`
  position: relative;
  flex-shrink: 0;
`;

const shine = keyframes`
  from { transform: translateX(-120%) skewX(-20deg); }
  to   { transform: translateX(220%) skewX(-20deg); }
`;

const NewButton = styled.button<{ $open: boolean }>`
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  gap: 0.55rem;
  width: 100%;
  padding: 0.75rem 0.9rem;
  border-radius: 9999px;
  min-height: 44px;
  color: ${({ theme }) => theme.ink.onAccent};
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  background: ${({ theme }) => theme.accent.gradient};
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.2),
    ${({ theme }) => theme.shadows.button};
  transition: transform 0.3s ${({ theme }) => theme.motion.spring};

  /* brilho que passa pelo botão no hover */
  &::after {
    content: "";
    position: absolute;
    inset: 0 auto 0 0;
    width: 40%;
    background: linear-gradient(
      90deg,
      transparent,
      rgba(255, 255, 255, 0.35),
      transparent
    );
    transform: translateX(-120%) skewX(-20deg);
    pointer-events: none;
  }

  &:hover {
    transform: translateY(-1px);
    filter: brightness(1.05);

    &::after {
      animation: ${shine} 0.8s ease;
    }
  }

  &:active {
    transform: scale(0.97);
  }

  .plus {
    transition: transform 0.45s ${({ theme }) => theme.motion.bounce};
    transform: rotate(${({ $open }) => ($open ? 135 : 0)}deg);
  }

  .caret {
    margin-left: auto;
    transition: transform 0.4s ${({ theme }) => theme.motion.spring};
    transform: rotate(${({ $open }) => ($open ? -180 : 0)}deg);
  }
`;

const Menu = styled.div<{ $open: boolean }>`
  ${glassSheet}
  position: fixed;
  z-index: 70;
  width: 320px;
  padding: 10px;
  border-radius: ${({ theme }) => theme.radius.xl};
  transform-origin: top left;
  transition:
    opacity ${({ theme }) => theme.motion.duration.quick} ease,
    transform ${({ theme }) => theme.motion.duration.spring} ${({ theme }) => theme.motion.spring},
    visibility 0s linear ${({ $open }) => ($open ? "0s" : "0.22s")};

  ${({ $open }) =>
    $open
      ? css`
          opacity: 1;
          transform: none;
          visibility: visible;
        `
      : css`
          opacity: 0;
          transform: translateY(-6px) scale(0.96);
          visibility: hidden;
          pointer-events: none;
        `}
`;

/* ---------- Links com a bolha que desliza até o ativo ---------- */

const NavScroll = styled.div`
  flex: 1;
  min-height: 0;
  margin: 0 -0.35rem;
  padding: 0 0.35rem;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: ${({ theme }) => theme.colors.fillStrong} transparent;

  &::-webkit-scrollbar {
    width: 0;
    height: 0;
  }
`;

const Nav = styled.nav`
  position: relative;
  display: grid;
  gap: 0.15rem;
`;

const Indicator = styled.span`
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  border-radius: 9999px;
  background: ${({ theme }) => theme.accent.soft};
  transition:
    transform ${({ theme }) => theme.motion.duration.spring} ${({ theme }) => theme.motion.spring},
    opacity 0.3s ease;
  pointer-events: none;
`;

const Section = styled.span`
  padding: 0.85rem 0.75rem 0.35rem;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: ${({ theme }) => theme.ink.tertiary};

  @media (max-height: 820px) {
    padding: 0.6rem 0.75rem 0.25rem;
  }
`;

const Link = styled(NavLink)`
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 0.7rem;
  padding: 0.65rem 0.75rem;
  border-radius: 9999px;
  color: ${({ theme }) => theme.ink.secondary};
  font-weight: 500;
  font-size: ${({ theme }) => theme.fontSizes.sm};
  transition:
    background 0.2s ease,
    color 0.25s ease;

  @media (max-height: 820px) {
    padding-block: 0.5rem;
  }

  svg {
    font-size: 1.3rem;
    transition: transform 0.3s ${({ theme }) => theme.motion.spring};
  }

  &:hover:not(.active) {
    background: ${({ theme }) => theme.colors.fill};

    svg {
      transform: translateX(2px);
    }
  }

  &.active {
    color: ${({ theme }) => theme.accent.ink};
    font-weight: 600;

    svg {
      color: ${({ theme }) => theme.accent.base};
      animation: ${pop} 0.45s ${({ theme }) => theme.motion.bounce};
    }
  }
`;

const Foot = styled.div`
  flex-shrink: 0;
  padding-top: 0.6rem;
  border-top: 0.5px solid ${({ theme }) => theme.colors.separator};

  @media (max-height: 820px) {
    padding-top: 0.45rem;
  }
`;

const Logout = styled.button`
  width: 100%;
  display: flex;
  align-items: center;
  gap: 0.7rem;
  padding: 0.65rem 0.75rem;
  border-radius: 9999px;
  color: ${({ theme }) => theme.ink.secondary};
  font-weight: 500;
  font-size: ${({ theme }) => theme.fontSizes.sm};
  transition:
    background 0.2s ease,
    color 0.2s ease;

  svg {
    font-size: 1.3rem;
    transition: transform 0.3s ${({ theme }) => theme.motion.spring};
  }

  &:hover {
    background: ${({ theme }) => theme.colors.dangerLight};
    color: ${({ theme }) => theme.colors.danger};

    svg {
      transform: translateX(3px);
    }
  }
`;

const main = [
  { to: "/home", label: "Início", icon: House },
  { to: "/agenda", label: "Agenda", icon: CalendarDots },
  { to: "/calculadora", label: "Calculadora", icon: Calculator },
];

const screens = [
  { to: "/entradas", label: "Entradas", icon: ArrowCircleDown },
  { to: "/contas", label: "Contas", icon: Receipt },
  { to: "/dividas", label: "Dívidas", icon: HandCoins },
  { to: "/assinaturas", label: "Assinaturas", icon: Repeat },
  { to: "/cartoes", label: "Cartões", icon: CreditCard },
  { to: "/compras", label: "Compras", icon: ShoppingCart },
  { to: "/receber", label: "A receber", icon: HandArrowDown },
];

type NavItem = (typeof main)[number] | (typeof screens)[number];

const SideNav = ({ onLogout }: { onLogout: () => void }) => {
  const billsLogo = useBillsLogo();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0 });
  const navRef = useRef<HTMLElement>(null);
  const [pill, setPill] = useState({ top: 0, height: 0, visible: false });

  // Fecha o menu clicando fora ou com Esc.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!wrapRef.current?.contains(target) && !menuRef.current?.contains(target)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const box = wrapRef.current?.getBoundingClientRect();
      if (box) setMenuPos({ top: box.bottom + 8, left: box.left });
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [open]);

  // Posiciona a bolha no link ativo (desliza quando troca de tela).
  useLayoutEffect(() => {
    const frame = requestAnimationFrame(() => {
      const nav = navRef.current;
      const active = nav?.querySelector<HTMLElement>("a.active");
      if (!nav || !active) {
        setPill((p) => ({ ...p, visible: false }));
        return;
      }
      const navBox = nav.getBoundingClientRect();
      const box = active.getBoundingClientRect();
      setPill({ top: box.top - navBox.top, height: box.height, visible: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname]);

  const renderLinks = (items: NavItem[]) =>
    items.map((item) => {
      const Icon = item.icon;
      return (
        <Link key={item.to} to={item.to}>
          {({ isActive }) => (
            <>
              <Icon weight={isActive ? "fill" : "regular"} />
              {item.label}
            </>
          )}
        </Link>
      );
    });

  return (
    <Aside>
      <LogoRow>
        <Logo src={billsLogo} alt="Bills" />
        <LogoActions>
          <ThemeToggle />
          <SettingsLink
            to="/configuracoes"
            aria-label="Configurações"
            title="Configurações"
          >
            <GearSix weight="bold" />
          </SettingsLink>
        </LogoActions>
      </LogoRow>

      <NewWrap ref={wrapRef}>
        <NewButton
          type="button"
          $open={open}
          aria-expanded={open}
          aria-haspopup="menu"
          onClick={() => setOpen(!open)}
        >
          <Plus weight="bold" className="plus" /> Novo
          <CaretDown weight="bold" className="caret" />
        </NewButton>
        {createPortal(
          <Menu
            ref={menuRef}
            $open={open}
            aria-hidden={!open}
            style={{ top: menuPos.top, left: menuPos.left }}
          >
            <CreateGrid
              tabbable={open}
              onPick={(to) => {
                setOpen(false);
                navigate(`${to}?novo=1`);
              }}
            />
          </Menu>,
          document.body,
        )}
      </NewWrap>

      <NavScroll>
        <Nav ref={navRef} aria-label="Navegação">
          <Indicator
            style={{
              transform: `translateY(${pill.top}px)`,
              height: pill.height,
              opacity: pill.visible ? 1 : 0,
            }}
          />
          {renderLinks(main)}
          <Section>Lançamentos</Section>
          {renderLinks(screens)}
        </Nav>
      </NavScroll>

      <Foot>
        <Logout type="button" onClick={onLogout}>
          <SignOut /> Sair
        </Logout>
      </Foot>
    </Aside>
  );
};

export default SideNav;
