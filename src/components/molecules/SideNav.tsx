import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import styled, { css, keyframes } from "styled-components";
import {
  ArrowCircleDown,
  Calculator,
  CalendarDots,
  CaretDown,
  CrownSimple,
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
import { glassBar } from "../../styles/glass";
import { squircle } from "../../styles/squircle";
import { pop } from "../../styles/animations";
import { createOptions } from "./createOptions";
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
  margin: 1rem 0 1rem 1rem;
  padding: 1.25rem 0.85rem 0.9rem;
  ${squircle(32)}
  display: flex;
  flex-direction: column;
  gap: 1rem;
  animation: ${asideIn} 0.6s ${({ theme }) => theme.motion.spring} both;
`;

const LogoRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 0 0.25rem 0.25rem 0.5rem;
`;

const Logo = styled.img`
  width: 64px;
  height: 34px;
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
  transition:
    transform 0.3s ${({ theme }) => theme.motion.spring},
    box-shadow 0.3s ease;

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
  ${glassBar}
  /* quase opaco: os links de baixo não aparecem através do menu */
  background: ${({ theme }) => theme.colors.menu};
  position: absolute;
  top: calc(100% + 0.5rem);
  left: 0;
  right: 0;
  z-index: 40;
  padding: 0.4rem;
  ${squircle(22)}
  box-shadow:
    var(--glass-ring),
    inset 0 1px 0 var(--glass-highlight),
    ${({ theme }) => theme.shadows.e3};
  display: grid;
  gap: 0.15rem;
  transform-origin: top center;
  transition:
    opacity 0.28s ease,
    transform 0.45s ${({ theme }) => theme.motion.spring},
    filter 0.3s ease,
    visibility 0s linear ${({ $open }) => ($open ? "0s" : "0.3s")};

  ${({ $open }) =>
    $open
      ? css`
          opacity: 1;
          transform: none;
          filter: none;
          visibility: visible;
        `
      : css`
          opacity: 0;
          transform: translateY(-10px) scale(0.94);
          filter: blur(6px);
          visibility: hidden;
          pointer-events: none;
        `}
`;

const MenuItem = styled.button<{ $open: boolean; $i: number }>`
  display: flex;
  align-items: center;
  gap: 0.65rem;
  padding: 0.45rem 0.55rem;
  border-radius: 9999px;
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  color: ${({ theme }) => theme.colors.text.body};
  text-align: left;
  transition:
    background 0.2s ease,
    opacity 0.3s ease ${({ $open, $i }) => ($open ? 60 + $i * 40 : 0)}ms,
    transform 0.5s ${({ theme }) => theme.motion.bounce}
      ${({ $open, $i }) => ($open ? 60 + $i * 40 : 0)}ms;
  opacity: ${({ $open }) => ($open ? 1 : 0)};
  transform: ${({ $open }) => ($open ? "none" : "translateY(-6px)")};

  &:hover {
    background: ${({ theme }) => theme.colors.fill};

    .dot {
      transform: scale(1.1) rotate(-6deg);
    }
  }

  &:active .dot {
    transform: scale(0.92);
  }
`;

const Dot = styled.span<{ $color: string }>`
  width: 30px;
  height: 30px;
  border-radius: 50%;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: ${({ theme }) => theme.ink.onAccent};
  font-size: 1rem;
  background-color: ${({ $color }) => $color};
  background-image: linear-gradient(
    150deg,
    rgba(255, 255, 255, 0.28) 0%,
    rgba(255, 255, 255, 0) 60%
  );
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.3);
  transition: transform 0.35s ${({ theme }) => theme.motion.bounce};
`;

/* ---------- Links com a bolha que desliza até o ativo ---------- */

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
    height 0.3s ease,
    opacity 0.3s ease;
  pointer-events: none;
`;

const Section = styled.span`
  padding: 0.85rem 0.75rem 0.35rem;
  font-size: 0.7rem;
  font-weight: ${({ theme }) => theme.fontWeights.bold};
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: ${({ theme }) => theme.colors.text.muted};
`;

const Link = styled(NavLink)`
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 0.7rem;
  padding: 0.65rem 0.75rem;
  border-radius: 9999px;
  color: ${({ theme }) => theme.colors.text.secondary};
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  transition:
    background 0.2s ease,
    color 0.25s ease;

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

    svg {
      color: ${({ theme }) => theme.accent.base};
      animation: ${pop} 0.45s ${({ theme }) => theme.motion.bounce};
    }
  }
`;

/** Coroa de "função premium" (exclusiva do desktop). */
const Crown = styled.span`
  margin-left: auto;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: ${({ theme }) => theme.ink.onAccent};
  background-color: var(--badge-premium);
  background-image: linear-gradient(
    150deg,
    rgba(255, 255, 255, 0.3) 0%,
    rgba(255, 255, 255, 0) 60%
  );

  && svg {
    font-size: 0.75rem;
    transform: none;
    animation: none;
  }
`;

const Logout = styled.button`
  margin-top: auto;
  display: flex;
  align-items: center;
  gap: 0.7rem;
  padding: 0.65rem 0.75rem;
  border-radius: 9999px;
  color: ${({ theme }) => theme.colors.text.muted};
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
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
  {
    to: "/calculadora",
    label: "Calculadora",
    icon: Calculator,
    premium: true,
  },
];

const screens = [
  { to: "/entradas", label: "Entradas", icon: ArrowCircleDown },
  { to: "/contas", label: "Contas", icon: Receipt },
  { to: "/dividas", label: "Dívidas", icon: HandCoins },
  { to: "/assinaturas", label: "Assinaturas", icon: Repeat },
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
  const navRef = useRef<HTMLElement>(null);
  const [pill, setPill] = useState({ top: 0, height: 0, visible: false });

  // Fecha o menu clicando fora ou com Esc.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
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
              {"premium" in item && item.premium && (
                <Crown title="Exclusivo do desktop" aria-label="Exclusivo do desktop">
                  <CrownSimple weight="fill" />
                </Crown>
              )}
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
        <Menu $open={open} role="menu" aria-hidden={!open}>
          {createOptions.map(({ to, label, icon: Icon, color }, i) => (
            <MenuItem
              key={to}
              type="button"
              role="menuitem"
              tabIndex={open ? 0 : -1}
              $open={open}
              $i={i}
              onClick={() => {
                setOpen(false);
                navigate(`${to}?novo=1`);
              }}
            >
              <Dot className="dot" $color={color}>
                <Icon weight="fill" />
              </Dot>
              {label}
            </MenuItem>
          ))}
        </Menu>
      </NewWrap>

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

      <Logout type="button" onClick={onLogout}>
        <SignOut weight="bold" /> Sair
      </Logout>
    </Aside>
  );
};

export default SideNav;
