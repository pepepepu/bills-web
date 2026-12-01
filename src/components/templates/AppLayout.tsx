import React, { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import styled, { keyframes } from "styled-components";
import { ArrowDown, CaretLeft, GearSix, SignOut } from "@phosphor-icons/react";
import { useBillsLogo } from "../../hooks/useBillsLogo";
import ThemeToggle from "../molecules/ThemeToggle";
import { useAuth } from "../../hooks/useAuth";
import { useMonth } from "../../hooks/useMonth";
import {
  PULL_TRIGGER,
  usePullToRefresh,
} from "../../hooks/usePullToRefresh";
import { fadeUp } from "../../styles/animations";
import { Image } from "../atoms";
import { useDevice } from "../../hooks/useDevice";
import { media } from "../../styles/medias";
import {
  BottomNav,
  IconButton,
  MonthSwitcher,
  Spinner,
} from "../molecules";

/** Altura travada em 100dvh: só o conteúdo do meio rola. */
const Page = styled.div`
  height: 100dvh;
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
`;

/** Mesma largura em todas as telas: 560px no celular, 1120px no tablet/desktop. */
const pageWidth = `
  width: 100%;
  max-width: 560px;
  ${media.tabletAndUp} { max-width: 1120px; }
`;

const Header = styled.header<{ $scrolled: boolean }>`
  flex-shrink: 0;
  position: relative;
  z-index: 10;
  background: ${({ theme, $scrolled }) =>
    $scrolled ? theme.colors.glass : "transparent"};
  backdrop-filter: ${({ theme, $scrolled }) =>
    $scrolled ? theme.blur.bar : "none"};
  -webkit-backdrop-filter: ${({ theme, $scrolled }) =>
    $scrolled ? theme.blur.bar : "none"};
  box-shadow: ${({ $scrolled, theme }) =>
    $scrolled ? `0 0.5px 0 ${theme.colors.separator}` : "none"};
  transition:
    background 0.3s ease,
    box-shadow 0.3s ease;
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
  "/entradas",
  "/compras",
  "/configuracoes",
];

const TopActions = styled.div`
  display: flex;
  align-items: center;
  gap: 0.4rem;
`;

const spinIn = keyframes`
  from { transform: rotate(-90deg); }
  to   { transform: none; }
`;

/* engrenagem gira ao passar o mouse / tocar */
const GearButton = styled(IconButton)`
  svg {
    transition: transform 0.6s ${({ theme }) => theme.motion.spring};
  }

  &:hover svg,
  &:active svg {
    transform: rotate(90deg);
  }

  &[aria-current="page"] svg {
    animation: ${spinIn} 0.6s ${({ theme }) => theme.motion.spring};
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
  width: 40px;
  height: 40px;
  flex-shrink: 0;
  border-radius: 9999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: ${({ theme }) => theme.colors.primary};
  font-size: 1.15rem;
  background: ${({ theme }) => theme.colors.glassCard};
  backdrop-filter: ${({ theme }) => theme.blur.card};
  -webkit-backdrop-filter: ${({ theme }) => theme.blur.card};
  border: 0.5px solid ${({ theme }) => theme.colors.glassEdge};
  box-shadow: ${({ theme }) => theme.shadows.glass};
  animation: ${backIn} 0.4s ${({ theme }) => theme.motion.spring} both;
  transition:
    transform 0.25s ${({ theme }) => theme.motion.spring},
    background 0.2s ease;

  svg {
    transition: transform 0.25s ${({ theme }) => theme.motion.spring};
  }

  &:hover {
    background: ${({ theme }) => theme.colors.surface};

    svg {
      transform: translateX(-2px);
    }
  }

  &:active {
    transform: scale(0.88);
  }
`;

const Scroll = styled.main`
  margin-top: -1px;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;

  ${media.desktop} {
    padding: 1.75rem 0 6.5rem;
  }
`;

/** Área que desce junto com o dedo no "puxar para atualizar". */
const Pullable = styled.div<{ $dragging: boolean }>`
  position: relative;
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
  background: ${({ theme }) => theme.colors.glassStrong};
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.08);
  color: ${({ theme, $ready }) =>
    $ready ? theme.colors.primary : theme.colors.text.secondary};

  svg {
    font-size: 1.1rem;
    transition: transform 0.25s ${({ theme }) => theme.motion.spring};
    transform: rotate(${({ $ready }) => ($ready ? 180 : 0)}deg);
  }
`;

const Content = styled.div`
  ${pageWidth}
  margin: 0 auto;
  padding: 0.5rem 1.25rem 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;

  /* cards entram em cascata */
  & > * {
    animation: ${fadeUp} 0.55s ${({ theme }) => theme.motion.spring} both;
  }
  ${Array.from(
    { length: 10 },
    (_, i) => `& > *:nth-child(${i + 1}) { animation-delay: ${i * 55}ms; }`,
  ).join("\n")}
`;

const TitleRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding-top: 0.25rem;
`;

const TitleText = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  min-width: 0;
`;

const Subtitle = styled.p`
  font-size: ${({ theme }) => theme.fontSizes.sm};
  color: ${({ theme }) => theme.colors.text.muted};
  line-height: 1.45;
`;

const Title = styled.h1`
  font-size: 2rem;
  font-weight: 800;
  letter-spacing: -0.035em;
  line-height: 1.1;
`;

interface AppLayoutProps {
  title: string;
  /** Linha logo abaixo do título. */
  subtitle?: React.ReactNode;
  action?: React.ReactNode;
  /** Puxar para baixo no topo da tela chama esta função. */
  onRefresh?: () => Promise<unknown> | unknown;
  children: React.ReactNode;
}

const AppLayout = ({
  title,
  subtitle,
  action,
  onRefresh,
  children,
}: AppLayoutProps) => {
  const billsLogo = useBillsLogo();
  const { isDesktop } = useDevice();
  const { logout } = useAuth();
  const { month } = useMonth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const showBack = SUBSCREENS.some((p) => pathname.startsWith(p));
  const scrollRef = useRef<HTMLElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const { pull, refreshing, dragging } = usePullToRefresh(scrollRef, onRefresh);

  // Volta para a tela anterior; aberta direto pelo link, vai para o Início.
  const goBack = () => {
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (idx > 0) navigate(-1);
    else navigate("/home");
  };

  const backButton = showBack && (
    <BackButton type="button" aria-label="Voltar" onClick={goBack}>
      <CaretLeft weight="bold" />
    </BackButton>
  );

  // Token vencido (API respondeu 401): volta para o login.
  useEffect(() => {
    window.addEventListener("bills:unauthorized", logout);
    return () => window.removeEventListener("bills:unauthorized", logout);
  }, [logout]);

  // Volta ao topo ao trocar de tela ou de mês.
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [pathname, month]);

  return (
    <Page>
      <Main>
        {!isDesktop && (
          <Header $scrolled={scrolled}>
            <HeaderInner>
              <TopRow>
                <Image
                  src={billsLogo}
                  alt="Bills"
                  width={52}
                  height={28}
                  objectFit="contain"
                />
                <TopActions>
                  <ThemeToggle />
                  <GearButton
                    type="button"
                    aria-label="Configurações"
                    aria-current={
                      pathname === "/configuracoes" ? "page" : undefined
                    }
                    onClick={() => navigate("/configuracoes")}
                  >
                    <GearSix weight="bold" />
                  </GearButton>
                  <IconButton type="button" aria-label="Sair" onClick={logout}>
                    <SignOut weight="bold" />
                  </IconButton>
                </TopActions>
              </TopRow>
              <MonthRow>
                {backButton}
                <MonthSwitcher />
              </MonthRow>
            </HeaderInner>
          </Header>
        )}

        <Scroll
          ref={scrollRef}
          onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 4)}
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
            <Content key={`${pathname}-${month}`}>
              <TitleRow>
                <TitleText>
                  <Title>{title}</Title>
                  {subtitle && <Subtitle>{subtitle}</Subtitle>}
                </TitleText>
                {action}
              </TitleRow>
              {children}
            </Content>
          </Pullable>
        </Scroll>

        {/* no desktop o seletor de mês fica fixo nas rotas (MonthDock) */}
        {!isDesktop && <BottomNav />}
      </Main>
    </Page>
  );
};

export default AppLayout;
