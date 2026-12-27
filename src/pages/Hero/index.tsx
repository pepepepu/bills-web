import { useState } from "react";
import { useNavigate } from "react-router-dom";
import styled, { keyframes } from "styled-components";
import { Eye, UserCheck, UserPlus } from "@phosphor-icons/react";
import { Onboarding, PillButton } from "../../components";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import { hasSeenOnboarding } from "../../utils/onboarding";
import { brand } from "../../styles/tokens";
import { media } from "../../styles/medias";

const rise = keyframes`
  from { opacity: 0; transform: translateY(10px); }
  to   { opacity: 1; transform: none; }
`;

const markIn = keyframes`
  from { opacity: 0; transform: translateX(-4%); }
  to   { opacity: 1; transform: none; }
`;

const Page = styled.main`
  position: relative;
  height: 100dvh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  padding: 40px 30px calc(40px + env(safe-area-inset-bottom));
`;

const Mark = styled.svg`
  position: absolute;
  top: calc(8dvh + env(safe-area-inset-top));
  left: -1.5vw;
  height: min(116vw, calc(92dvh - 392px));
  width: auto;
  color: ${({ theme }) => theme.ink.primary};
  pointer-events: none;
  animation: ${markIn} 0.7s cubic-bezier(0.22, 1, 0.36, 1) both;

  ${media.tabletAndUp} {
    top: 6dvh;
    left: 0;
    height: min(56dvh, 560px, calc(94dvh - 362px));
    translate: -6% 0;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const Content = styled.div`
  position: relative;
  width: 100%;
  max-width: 420px;
  display: flex;
  flex-direction: column;
  gap: 30px;
`;

const Step = styled.div<{ $i: number }>`
  display: flex;
  flex-direction: column;
  gap: 10px;
  animation: ${rise} 0.42s cubic-bezier(0.22, 1, 0.36, 1) both;
  animation-delay: ${({ $i }) => 120 + $i * 60}ms;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const Title = styled.h1`
  font-family: ${({ theme }) => theme.fonts.serif};
  font-weight: 400;
  font-size: 1.85rem;
  line-height: 1.2;
  letter-spacing: -0.015em;
  color: ${({ theme }) => theme.colors.text.title};
`;

const Accent = styled.span`
  color: ${({ theme }) => theme.colors.primary};
`;

const Slogan = styled.p`
  font-size: 1rem;
  color: ${({ theme }) => theme.colors.text.muted};
`;

const Hero = () => {
  const navigate = useNavigate();
  const { startDemo } = useAuth();
  const toast = useToast();
  const [intro, setIntro] = useState(() => !hasSeenOnboarding());

  const openDemo = () => {
    startDemo();
    toast.info("Casa e dados fictícios. Nada do que você fizer é salvo.");
    navigate("/home");
  };

  if (intro) {
    return <Onboarding onDone={() => setIntro(false)} />;
  }

  return (
    <Page>
      <Mark viewBox="0 0 110 108" role="img" aria-label="bills.">
        <path
          fill="currentColor"
          d="M9.07 34.5Q9.07 31.05 8.62 27.85Q8.18 24.66 6.64 22.42Q5.11 20.19 1.53 19.8Q0 19.68 0 18.14V13.8Q0 13.03 0.45 12.71Q0.89 12.39 1.79 12.14Q12.01 8.82 17.63 5.49Q23.25 2.17 25.81 0.26Q26.19 0 26.45 0H26.57Q26.83 0 26.83 0.26V42.93Q28.62 40.37 32.77 38.52Q36.92 36.67 42.29 36.67Q47.53 36.67 52.96 38.46Q58.39 40.25 62.99 44.21Q67.59 48.17 70.46 54.62Q73.34 61.07 73.34 70.4Q73.34 80.11 69.31 87.71Q65.29 95.31 57.75 99.59Q50.21 103.87 39.86 103.87Q31.43 103.87 24.4 101Q17.38 98.12 13.22 91.67Q9.07 85.22 9.07 74.74ZM26.83 77.43Q26.83 83.69 28.87 87.65Q30.92 91.61 34.24 93.52Q37.56 95.44 41.14 95.44Q47.4 95.44 50.79 92.44Q54.17 89.43 55.51 84.58Q56.86 79.72 56.86 74.49Q56.86 62.22 51.68 55.07Q46.51 47.91 36.67 47.91Q31.3 47.91 26.83 51.23Z"
        />
        <rect
          x="-9.87"
          y="-9.87"
          width="19.73"
          height="19.73"
          rx="3.5"
          fill={brand.pink}
          transform="translate(96.5 93) rotate(45)"
        />
      </Mark>

      <Content>
        <Step $i={0}>
          <Title>
            Organize suas contas com <Accent>facilidade</Accent>
          </Title>
          <Slogan>As contas? Deixa com o Bills.</Slogan>
        </Step>

        <Step $i={1}>
          <PillButton type="button" $full onClick={() => navigate("/login")}>
            <UserCheck weight="fill" />
            Entrar
          </PillButton>
          <PillButton
            type="button"
            $full
            $variant="outline"
            onClick={() => navigate("/register")}
          >
            <UserPlus weight="fill" />
            Criar conta
          </PillButton>
          <PillButton type="button" $full $variant="ghost" onClick={openDemo}>
            <Eye weight="fill" />
            Ver demonstração
          </PillButton>
        </Step>
      </Content>
    </Page>
  );
};

export default Hero;
