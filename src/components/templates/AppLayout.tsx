import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import styled, { keyframes } from "styled-components";
import { glassControl } from "../../styles/glass";
import { typography } from "../../styles/typography";
import { ArrowDown, CaretLeft, SignOut } from "@phosphor-icons/react";
import { useBillsLogo } from "../../hooks/useBillsLogo";
import UtilityPill from "../molecules/UtilityPill";
import { useAuth } from "../../hooks/useAuth";
import { useMonth } from "../../hooks/useMonth";
import {
  PULL_TRIGGER,
  usePullToRefresh,
} from "../../hooks/usePullToRefresh";
import { appear } from "../../styles/animations";
import { Image } from "../atoms";
import { useDevice } from "../../hooks/useDevice";
import { media } from "../../styles/medias";
import {
  BottomNav,
  MonthSwitcher,
  Spinner,
} from "../molecules";

/** Altura travada em 100dvh: só o conteúdo do meio rola. */
const Page = styled.div`
  height: 100dvh;
  width: 100%;

  ${media.desktop} {
    height: 100%;
  }

  display: flex;
  flex-direction: column;
  background: transparent;
  overflow: hidden;
`;

/** Coluna do conteúdo (no desktop a navegação lateral fica nas rotas). */
const Main = styled.div`
  position: relative;
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
`;

const DeskHead = styled.div`
  flex-shrink: 0;
  background: transparent;
`;

const pageWidth = `
  width: 100%;
  max-width: var(--content-max-width);
`;

const Header = styled.header`
  flex-shrink: 0;
  position: relative;
  z-index: 10;
  background: ${({ theme }) => theme.bg.canvas};
`;

const HeaderInner = styled.div`
  ${pageWidth}
  margin: 0 auto;
  /*
   * Celular: folga extra no topo. No iOS o Safari desfoca a faixa de cima da
   * tela (barra de status), e sem essa folga o logo e os botões ficam
   * embaçados.
   */
  padding: calc(1.75rem + env(safe-area-inset-top)) 1.25rem 0.75rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;

  ${media.desktop} {
    padding-top: calc(0.9rem + env(safe-area-inset-top));
  }
`;

const TopRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;

  ${media.desktop} {
    display: none;
  }
`;

/** Subtelas abertas pelo Início: ganham o botão de voltar. */
const SUBSCREENS = [
  "/contas",
  "/dividas",
  "/assinaturas",
  "/cartoes",
  "/entradas",
  "/compras",
  "/receber",
  "/configuracoes",
];

const TopActions = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
`;

const LogoutBubble = styled.button`
  box-sizing: border-box;
  width: 42px;
  height: 42px;
  border-radius: 9999px;
  display: inline-grid;
  place-items: center;
  flex-shrink: 0;
  color: ${({ theme }) => theme.ink.secondary};
  background: ${({ theme }) => theme.colors.fill};
  border: 0.5px solid var(--glass-border);
  -webkit-tap-highlight-color: transparent;
  transition:
    background-color 0.2s ease,
    color 0.2s ease,
    transform ${({ theme }) => theme.motion.duration.tap} ${({ theme }) => theme.motion.tap};

  svg {
    font-size: 18px;
  }

  &:hover {
    background: ${({ theme }) => theme.colors.dangerLight};
    color: ${({ theme }) => theme.colors.danger};
  }

  &:active {
    transform: scale(0.92);
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.accent.line};
    outline-offset: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    &:active {
      transform: none;
    }
  }
`;

const MonthRow = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;

  ${media.tabletAndUp} {
    width: 100%;
    max-width: 440px;
  }
`;

const backIn = keyframes`
  from { opacity: 0; transform: translateX(-8px) scale(0.85); }
  to   { opacity: 1; transform: none; }
`;

const BackButton = styled.button`
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 0.15rem;
  min-height: 44px;
  margin-left: -0.4rem;
  padding: 0 0.4rem;
  color: ${({ theme }) => theme.accent.ink};
  font-size: 1.0625rem;
  font-weight: 500;
  animation: ${backIn} ${({ theme }) => theme.motion.duration.spring}
    ${({ theme }) => theme.motion.spring} both;
  transition: opacity ${({ theme }) => theme.motion.duration.quick} ease;

  svg {
    font-size: 1.25rem;
  }

  &:active {
    opacity: 0.5;
  }
`;

const Scroll = styled.main`
  margin-top: -1px;
  flex: 1;
  min-height: 0;
  width: 100%;
  overflow-x: hidden;
  overflow-y: auto;
  scrollbar-gutter: stable;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
`;

/** Área que desce junto com o dedo no "puxar para atualizar". */
const Pullable = styled.div<{ $dragging: boolean }>`
  position: relative;
  min-height: 100%;
  display: flex;
  flex-direction: column;
  transition: ${({ $dragging, theme }) =>
    $dragging ? "none" : `transform 0.45s ${theme.motion.spring}`};
`;

const PullIndicator = styled.div<{ $ready: boolean }>`
  position: absolute;
  left: 50%;
  top: 0;
  width: 36px;
  height: 36px;
  margin-left: -18px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 9999px;
  ${glassControl}
  color: ${({ theme, $ready }) =>
    $ready ? theme.accent.base : theme.ink.secondary};

  svg {
    font-size: 1.1rem;
    transition: transform 0.25s ${({ theme }) => theme.motion.spring};
    transform: rotate(${({ $ready }) => ($ready ? 180 : 0)}deg);
  }
`;

const Content = styled.div`
  ${pageWidth}
  flex: 1 0 auto;
  margin: 0 auto;
  padding: 0.5rem 1.25rem 2rem;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;

  ${media.tabletAndUp} {
    gap: 1.75rem;
  }

  ${media.desktop} {
    padding: 1.25rem 2rem 7.5rem;
  }

  & > * {
    ${appear}
  }
  ${Array.from(
    { length: 8 },
    (_, i) => `& > *:nth-child(${i + 1}) { animation-delay: ${i * 30}ms; }`,
  ).join("\n")}
`;

const DeskTitleRow = styled.div`
  ${pageWidth}
  position: relative;
  margin: 0 auto;
  padding: 2.25rem 2rem 1rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  ${appear}

  &::after {
    content: "";
    position: absolute;
    left: 2rem;
    right: 2rem;
    bottom: 0;
    height: 1px;
    background: ${({ theme }) => theme.colors.separator};
    opacity: 0;
    transition: opacity ${({ theme }) => theme.motion.duration.quick} ease;
  }

  div:has(+ main[data-scrolled="true"]) > &::after {
    opacity: 1;
  }
`;

const TitleRow = styled.div`
  position: sticky;
  top: 0;
  z-index: 5;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin: -1rem -1.25rem;
  padding: 1rem 1.25rem;
  background: ${({ theme }) => theme.bg.canvas};

  &::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 1px;
    background: ${({ theme }) => theme.colors.separator};
    opacity: 0;
    transition: opacity ${({ theme }) => theme.motion.duration.quick} ease;
  }

  main[data-scrolled="true"] &::after {
    opacity: 1;
  }
`;

const TitleText = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  min-width: 0;
`;

const Subtitle = styled.p`
  ${typography.subhead}
  color: ${({ theme }) => theme.ink.secondary};
`;

const Title = styled.h1`
  ${typography.title1}
  color: ${({ theme }) => theme.ink.primary};
`;

const RefreshContext = createContext<
  (onRefresh?: () => Promise<unknown> | unknown) => void
>(() => {});

const HeadSlotContext = createContext<HTMLDivElement | null>(null);

const MONTHLESS = ["/configuracoes"];

/** Moldura das telas logadas: montada uma vez, só o <Outlet /> troca. */
export const AppShell = () => {
  const billsLogo = useBillsLogo();
  const { isDesktop } = useDevice();
  const { logout } = useAuth();
  const { month } = useMonth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const showBack = SUBSCREENS.some((p) => pathname.startsWith(p));
  const showMonth = !MONTHLESS.some((p) => pathname.startsWith(p));
  const scrollRef = useRef<HTMLElement>(null);
  const refreshRef = useRef<(() => Promise<unknown> | unknown) | undefined>(
    undefined,
  );
  const [canRefresh, setCanRefresh] = useState(false);
  const [headSlot, setHeadSlot] = useState<HTMLDivElement | null>(null);
  const [headHeight, setHeadHeight] = useState(0);

  useEffect(() => {
    if (!headSlot) return;
    const observer = new ResizeObserver(() => setHeadHeight(headSlot.offsetHeight));
    observer.observe(headSlot);
    return () => observer.disconnect();
  }, [headSlot]);
  const register = useCallback((fn?: () => Promise<unknown> | unknown) => {
    refreshRef.current = fn;
    setCanRefresh(!!fn);
  }, []);
  const { pull, refreshing, dragging } = usePullToRefresh(
    scrollRef,
    canRefresh ? () => refreshRef.current?.() : undefined,
  );

  const goBack = () => {
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (idx > 0) navigate(-1);
    else navigate("/home");
  };

  useEffect(() => {
    window.addEventListener("bills:unauthorized", logout);
    return () => window.removeEventListener("bills:unauthorized", logout);
  }, [logout]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [pathname, month]);

  return (
    <RefreshContext.Provider value={register}>
      <HeadSlotContext.Provider value={headSlot}>
      <Page style={{ "--page-head-h": `${headHeight}px` } as React.CSSProperties}>
        <Main>
          {!isDesktop && (
            <Header>
              <HeaderInner>
                <TopRow>
                  {showBack ? (
                    <BackButton type="button" aria-label="Voltar" onClick={goBack}>
                      <CaretLeft weight="bold" />
                      <span>Voltar</span>
                    </BackButton>
                  ) : (
                    <Image
                      src={billsLogo}
                      alt="Bills"
                      width={64}
                      height={22}
                      objectFit="contain"
                    />
                  )}
                  <TopActions>
                    <UtilityPill />
                    <LogoutBubble type="button" aria-label="Sair" onClick={logout}>
                      <SignOut weight="bold" />
                    </LogoutBubble>
                  </TopActions>
                </TopRow>
                {showMonth && (
                  <MonthRow>
                    <MonthSwitcher />
                  </MonthRow>
                )}
              </HeaderInner>
            </Header>
          )}

          {isDesktop && (
            <DeskHead ref={setHeadSlot} />
          )}

          <Scroll
            ref={scrollRef}
            onScroll={(e) => {
              const scrolled = String(e.currentTarget.scrollTop > 4);
              if (e.currentTarget.dataset.scrolled === scrolled) return;
              e.currentTarget.dataset.scrolled = scrolled;
            }}
          >
            <Pullable
              $dragging={dragging}
              style={{ transform: pull ? `translateY(${pull}px)` : undefined }}
            >
              {(pull > 0 || refreshing) && (
                <PullIndicator
                  $ready={pull >= PULL_TRIGGER}
                  style={{
                    top: -44,
                    opacity: refreshing ? 1 : Math.min(1, pull / PULL_TRIGGER),
                  }}
                  aria-hidden={!refreshing}
                >
                  {refreshing ? (
                    <Spinner size={20} label="Atualizando" />
                  ) : (
                    <ArrowDown weight="bold" />
                  )}
                </PullIndicator>
              )}
              <Outlet />
            </Pullable>
          </Scroll>

          {!isDesktop && <BottomNav />}
        </Main>
      </Page>
      </HeadSlotContext.Provider>
    </RefreshContext.Provider>
  );
};

interface AppLayoutProps {
  title: string;
  subtitle?: React.ReactNode;
  action?: React.ReactNode;
  /** Puxar para baixo no topo da tela chama esta função. */
  onRefresh?: () => Promise<unknown> | unknown;
  children: React.ReactNode;
}

/** Conteúdo de uma tela dentro do AppShell: título, ação e corpo. */
const AppLayout = ({ title, subtitle, action, onRefresh, children }: AppLayoutProps) => {
  const { month } = useMonth();
  const register = useContext(RefreshContext);
  const latest = useRef(onRefresh);
  const hasRefresh = !!onRefresh;
  const headSlot = useContext(HeadSlotContext);

  useEffect(() => {
    latest.current = onRefresh;
  });

  useEffect(() => {
    register(hasRefresh ? () => latest.current?.() : undefined);
    return () => register(undefined);
  }, [register, hasRefresh]);

  const heading = (
    <TitleText>
      <Title>{title}</Title>
      {subtitle && <Subtitle>{subtitle}</Subtitle>}
    </TitleText>
  );

  return (
    <Content key={month}>
      {headSlot ? (
        createPortal(
          <DeskTitleRow key={month}>
            {heading}
            {action}
          </DeskTitleRow>,
          headSlot,
        )
      ) : (
        <TitleRow>
          {heading}
          {action}
        </TitleRow>
      )}
      {children}
    </Content>
  );
};

export default AppLayout;
