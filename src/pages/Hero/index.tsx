import { useNavigate } from "react-router-dom";
import styled, { keyframes, useTheme } from "styled-components";
import { UserCheck, UserPlus } from "@phosphor-icons/react";
import { useBillsLogo } from "../../hooks/useBillsLogo";
import { Container, Image, PillButton, Text } from "../../components";

/** Entrada discreta, igual às outras telas: fade curto subindo poucos pixels. */
const rise = keyframes`
  from { opacity: 0; transform: translateY(10px); }
  to   { opacity: 1; transform: none; }
`;

const Step = styled.div<{ $i: number }>`
  animation: ${rise} 0.42s cubic-bezier(0.22, 1, 0.36, 1) both;
  animation-delay: ${({ $i }) => $i * 60}ms;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const Accent = styled.span`
  color: ${({ theme }) => theme.colors.primary};
`;

const Hero = () => {
  const billsLogo = useBillsLogo();
  const theme = useTheme();
  const navigate = useNavigate();

  return (
    <Container
      height="100dvh"
      width={"100%"}
      flexDirection="column"
      display="flex"
      alignItems="center"
      justifyContent="space-between"
      padding="40px 30px"
      backgroundColor="transparent"
    >
      <Step $i={0}>
        <Image
          src={billsLogo}
          alt="Bills Logo"
          width={104}
          height={36}
          objectFit="contain"
        />
      </Step>

      <Container
        width={"100%"}
        style={{ maxWidth: 420 }}
        display="flex"
        flexDirection="column"
        gap={"30px"}
      >
        <Step $i={1}>
          <Container display="flex" flexDirection="column" gap={"10px"}>
            <Text
              fontWeight={400}
              fontFamily={theme.fonts.serif}
              letterSpacing={"-0.015em"}
              fontSize={"1.85rem"}
              lineHeight={"120%"}
              fontColor={theme.colors.text.title}
            >
              Organize suas contas com <Accent>facilidade</Accent>
            </Text>
            <Text fontSize={"1rem"} fontColor={theme.colors.text.muted}>
              Porque boleto bom é boleto pago.
            </Text>
          </Container>
        </Step>

        <Step $i={2}>
          <Container display="flex" flexDirection="column" gap={"10px"}>
            <PillButton type="button" $full onClick={() => navigate("/login")}>
              <UserCheck weight="fill" />
              Entrar
            </PillButton>
            <PillButton
              type="button"
              $full
              $variant="ghost"
              onClick={() => navigate("/register")}
            >
              <UserPlus weight="fill" />
              Criar conta
            </PillButton>
          </Container>
        </Step>
      </Container>
    </Container>
  );
};

export default Hero;
