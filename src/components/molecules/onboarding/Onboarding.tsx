import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import styled, { css, keyframes } from "styled-components";
import { animate, motion, useMotionValue, useReducedMotion, type PanInfo } from "motion/react";
import { useBillsLogo } from "../../../hooks/useBillsLogo";
import { media } from "../../../styles/medias";
import { typography } from "../../../styles/typography";
import { PillButton } from "../uiStyles";
import { markOnboardingSeen } from "../../../utils/onboarding";
import { AgendaVisual, CardVisual, MonthVisual, VoucherVisual } from "./OnboardingVisuals";

const EXIT_MS = 260;
const SETTLE = { duration: 0.42, ease: [0.22, 1, 0.36, 1] as const };

interface Slide {
  title: string;
  text: string;
  visual: ReactNode;
}

const SLIDES: Slide[] = [
  {
    title: "Seu mês em um olhar",
    text: "Veja o que entrou, o que falta pagar e quanto sobra de verdade, sem precisar de planilhas.",
    visual: <MonthVisual />,
  },
  {
    title: "Dinheiro e vale no lugar certo",
    text: "Gastos no vale-alimentação ou refeição ficam separados para não confundir o seu saldo real.",
    visual: <VoucherVisual />,
  },
  {
    title: "Cartões sem dados sensíveis",
    text: "Informe só o banco, o limite e as datas. Ao pagar um valor, o limite volta na hora e nada conta duas vezes.",
    visual: <CardVisual />,
  },
  {
    title: "Agenda e contas da casa em dia",
    text: "Acompanhe vencimentos, dívidas parceladas, valores a receber e divida despesas da casa de forma justa.",
    visual: <AgendaVisual />,
  },
];

const enter = keyframes`
  from { opacity: 0; }
  to   { opacity: 1; }
`;

const Overlay = styled.div<{ $leaving: boolean; $modal: boolean }>`
  position: ${({ $modal }) => ($modal ? "fixed" : "relative")};
  inset: 0;
  z-index: ${({ $modal }) => ($modal ? 90 : "auto")};
  height: 100dvh;
  width: 100%;
  background: ${({ theme }) => theme.bg.canvas};
  display: flex;
  justify-content: center;
  overflow: hidden;
  animation: ${enter} 0.32s ease both;
  transition:
    opacity ${EXIT_MS}ms ease,
    transform ${EXIT_MS}ms ease;

  ${({ $leaving }) =>
    $leaving &&
    css`
      opacity: 0;
      transform: scale(0.985);
      pointer-events: none;
    `}

  @media (prefers-reduced-motion: reduce) {
    animation: none;
    transition: opacity ${EXIT_MS}ms ease;
    transform: none;
  }
`;

const Column = styled.div`
  width: 100%;
  max-width: 460px;
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: calc(16px + env(safe-area-inset-top)) 0 calc(20px + env(safe-area-inset-bottom));

  ${media.tabletAndUp} {
    padding-top: 32px;
    padding-bottom: 40px;
  }
`;

const Top = styled.div`
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 44px;
  padding: 0 24px;
`;

const Logo = styled.img`
  width: 64px;
  height: 22px;
  object-fit: contain;
  object-position: left center;
`;

const TextButton = styled.button<{ $hidden: boolean }>`
  min-height: 44px;
  padding: 0 4px;
  font-size: 1rem;
  font-weight: 500;
  color: ${({ theme }) => theme.ink.secondary};
  transition:
    opacity 0.2s ease,
    color 0.2s ease;
  opacity: ${({ $hidden }) => ($hidden ? 0 : 1)};
  visibility: ${({ $hidden }) => ($hidden ? "hidden" : "visible")};

  &:hover {
    color: ${({ theme }) => theme.ink.primary};
  }

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.accent.line};
    outline-offset: 2px;
    border-radius: 8px;
  }
`;

const Viewport = styled.div`
  flex: 1;
  min-height: 0;
  overflow: hidden;
  overflow: clip;
  outline: none;
`;

const Track = styled(motion.div)`
  display: flex;
  height: 100%;
  touch-action: pan-y;
  cursor: grab;

  &:active {
    cursor: grabbing;
  }
`;

const SlideBox = styled.section`
  flex: 0 0 100%;
  min-width: 0;
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 0 24px;
`;

const Visual = styled.div`
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px 0 20px;

  @media (max-height: 680px) {
    padding: 4px 0 12px;

    & > * {
      transform: scale(0.86);
    }
  }
`;

const Copy = styled.div`
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-height: 128px;
`;

const Title = styled.h2`
  ${typography.title1}
  font-size: clamp(1.6rem, 1.2rem + 1.6vw, 1.9rem);
  color: ${({ theme }) => theme.ink.primary};
`;

const Text = styled.p`
  ${typography.body}
  font-size: 1rem;
  line-height: 1.45;
  color: ${({ theme }) => theme.ink.secondary};
`;

const Base = styled.div`
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  padding: 16px 24px 0;
`;

const Dots = styled.div`
  display: flex;
  align-items: center;
  gap: 2px;
`;

const DotButton = styled.button`
  height: 24px;
  padding: 0 4px;
  display: inline-flex;
  align-items: center;

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.accent.line};
    outline-offset: 1px;
    border-radius: 9999px;
  }
`;

const Dot = styled.span<{ $active: boolean }>`
  display: block;
  height: 6px;
  width: ${({ $active }) => ($active ? 22 : 6)}px;
  border-radius: 9999px;
  background: ${({ theme, $active }) => ($active ? theme.accent.fill : theme.colors.fillStrong)};
  transition:
    width 0.35s ${({ theme }) => theme.motion.spring},
    background-color 0.25s ease;

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

interface OnboardingProps {
  mode?: "first" | "replay";
  onDone: () => void;
}

const Onboarding = ({ mode = "first", onDone }: OnboardingProps) => {
  const logo = useBillsLogo();
  const reduced = useReducedMotion();
  const viewportRef = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const replay = mode === "replay";
  const last = index === SLIDES.length - 1;

  useLayoutEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const measure = () => setWidth(el.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    animate(x, -index * width, reduced ? { duration: 0 } : SETTLE);
  }, [index, width, reduced, x]);

  const finish = useCallback(() => {
    if (leaving) return;
    if (!replay) markOnboardingSeen();
    setLeaving(true);
    window.setTimeout(onDone, EXIT_MS);
  }, [leaving, onDone, replay]);

  const go = useCallback(
    (next: number) => setIndex(Math.max(0, Math.min(SLIDES.length - 1, next))),
    [],
  );

  const advance = useCallback(() => {
    if (last) finish();
    else go(index + 1);
  }, [last, finish, go, index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(index + 1);
      else if (e.key === "ArrowLeft") go(index - 1);
      else if (e.key === "Escape" && replay) finish();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, index, replay, finish]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    const swipe = info.offset.x + info.velocity.x * 0.2;
    const limit = width * 0.18;
    if (swipe < -limit) go(index + 1);
    else if (swipe > limit) go(index - 1);
    else animate(x, -index * width, reduced ? { duration: 0 } : SETTLE);
  };

  const cta = last ? (replay ? "Fechar" : "Começar") : "Continuar";

  const content = (
    <Overlay
      $leaving={leaving}
      $modal={replay}
      role={replay ? "dialog" : undefined}
      aria-modal={replay ? true : undefined}
      aria-label="Apresentação do Bills"
    >
      <Column>
        <Top>
          <Logo src={logo} alt="bills." />
          <TextButton type="button" $hidden={last && !replay} onClick={finish}>
            {replay ? "Fechar" : "Pular"}
          </TextButton>
        </Top>

        <Viewport ref={viewportRef}>
          <Track
            style={{ x }}
            drag="x"
            dragConstraints={{ left: -(SLIDES.length - 1) * width, right: 0 }}
            dragElastic={0.18}
            dragMomentum={false}
            onDragEnd={onDragEnd}
          >
            {SLIDES.map((slide, i) => (
              <SlideBox
                key={slide.title}
                aria-roledescription="slide"
                aria-label={`${i + 1} de ${SLIDES.length}`}
                aria-hidden={i !== index}
              >
                <Visual>{slide.visual}</Visual>
                <Copy>
                  <Title>{slide.title}</Title>
                  <Text>{slide.text}</Text>
                </Copy>
              </SlideBox>
            ))}
          </Track>
        </Viewport>

        <Base>
          <Dots role="tablist" aria-label="Etapas da apresentação">
            {SLIDES.map((slide, i) => (
              <DotButton
                key={slide.title}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`Ir para ${slide.title}`}
                onClick={() => go(i)}
              >
                <Dot $active={i === index} />
              </DotButton>
            ))}
          </Dots>
          <PillButton type="button" $full onClick={advance}>
            {cta}
          </PillButton>
        </Base>
      </Column>
    </Overlay>
  );

  return replay ? createPortal(content, document.body) : content;
};

export default Onboarding;
