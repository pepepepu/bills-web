import { useNavigate } from "react-router-dom";
import { useTheme } from "styled-components";
import { useBillsLogo } from "../../hooks/useBillsLogo";
import { Button, Container, Image, Text } from "../../components";
import { UserCheck, UserPlus } from "@phosphor-icons/react";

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
      <Image
        src={billsLogo}
        alt="Bills Logo"
        width={60}
        height={60}
        objectFit="contain"
      />

      <Container
        width={"100%"}
        display="flex"
        flexDirection="column"
        gap={"40px"}
      >
        <Container
          width={"100%"}
          display="flex"
          flexDirection="column"
          gap={"15px"}
        >
          <Text
            fontWeight={550}
            fontFamily={theme.fonts.body}
            letterSpacing={"-0.5px"}
            fontSize={"1.4rem"}
            lineHeight={"100%"}
            fontColor={theme.colors.text.title}
          >
            Organize suas contas com facilidade
          </Text>
          <Text
            fontWeight={400}
            fontFamily={theme.fonts.body}
            letterSpacing={"-0.5px"}
            fontSize={"1rem"}
            lineHeight={"100%"}
            fontColor={theme.colors.text.title}
          >
            Por que boleto bom, é boleto pago.
          </Text>
        </Container>

        <Container
          width={"100%"}
          display="flex"
          flexDirection="column"
          gap={"10px"}
        >
          <Button
            width={"100%"}
            padding={"15px 0"}
            backgroundColor={theme.colors.secondary}
            borderRadius={"99px"}
            border={`1px solid transparent`}
            display="flex"
            flexDirection="row"
            alignItems="center"
            justifyContent="center"
            gap={"10px"}
            color={theme.colors.background}
            onClick={() => navigate("/login")}
          >
            <UserCheck weight="fill" size={20} />
            <Text>Entrar</Text>
          </Button>
          <Button
            width={"100%"}
            padding={"15px 0"}
            backgroundColor={"transparent"}
            border={`1px solid ${theme.colors.secondary}`}
            borderRadius={"99px"}
            display="flex"
            flexDirection="row"
            alignItems="center"
            justifyContent="center"
            gap={"10px"}
            color={theme.colors.secondary}
            onClick={() => navigate("/register")}
          >
            <UserPlus weight="fill" size={20} />
            <Text>Criar conta</Text>
          </Button>
        </Container>
      </Container>
    </Container>
  );
};

export default Hero;
