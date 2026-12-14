import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useTheme } from "styled-components";
import { EnvelopeSimple, LockSimple, UserCheck } from "@phosphor-icons/react";
import { useBillsLogo } from "../../hooks/useBillsLogo";
import {
  Container,
  ErrorBanner,
  Form,
  Image,
  Input,
  Muted,
  PillButton,
  Text,
} from "../../components";
import { useAuth } from "../../hooks/useAuth";

const Login = () => {
  const billsLogo = useBillsLogo();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { login, loading, error, clearError } = useAuth();
  const navigate = useNavigate();
  const theme = useTheme();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();

    try {
      await login({ email, password });
      navigate("/home");
    } catch {
      return;
    }
  };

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
        width={104}
        height={36}
        objectFit="contain"
      />

      <Container
        width={"100%"}
        style={{ maxWidth: 420 }}
        display="flex"
        flexDirection="column"
        gap={"30px"}
      >
        <Container display="flex" flexDirection="column" gap={"10px"}>
          <Text
            fontWeight={400}
            fontFamily={theme.fonts.serif}
            letterSpacing={"-0.015em"}
            fontSize={"1.85rem"}
            lineHeight={"110%"}
            fontColor={theme.colors.text.title}
          >
            Bem-vindo de volta
          </Text>
          <Text fontSize={"1rem"} fontColor={theme.colors.text.muted}>
            Entre para ver as contas do mês.
          </Text>
        </Container>

        <Form onSubmit={handleSubmit} disabled={loading}>
          {error && <ErrorBanner>{error}</ErrorBanner>}
          <Input
            type="email"
            placeholder="E-mail"
            autoComplete="email"
            withIcon
            icon={<EnvelopeSimple />}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Input
            mask="password"
            placeholder="Senha"
            autoComplete="current-password"
            withIcon
            icon={<LockSimple />}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <PillButton type="submit" $full disabled={loading}>
            <UserCheck weight="fill" />
            {loading ? "Entrando..." : "Entrar"}
          </PillButton>
          <Muted style={{ textAlign: "center" }}>
            Não tem conta?{" "}
            <Link to="/register" style={{ color: theme.colors.primaryHover }}>
              Criar conta
            </Link>
          </Muted>
        </Form>
      </Container>
    </Container>
  );
};

export default Login;
