import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import styled, { css, keyframes } from "styled-components";
import {
  ArrowRight,
  CaretLeft,
  EnvelopeSimple,
  HouseLine,
  Key,
  LockSimple,
  User,
  UserPlus,
  WarningCircle,
} from "@phosphor-icons/react";
import { useBillsLogo } from "../../hooks/useBillsLogo";
import {
  ErrorBanner,
  Field,
  IconButton,
  Image,
  Input,
  MoneyInput,
  Muted,
  PillButton,
  Segmented,
  SegmentButton,
} from "../../components";
import { useAuth } from "../../hooks/useAuth";
import { parseMoney } from "../../utils/format";

const STEPS = [
  {
    title: "Vamos começar?",
    subtitle: "Só o básico para deixar tudo do seu jeito.",
  },
  {
    title: "Agora, sua renda",
    subtitle: "Com ela, o Bills divide as contas da casa de um jeito justo.",
  },
  {
    title: "Hora de montar a casa",
    subtitle: "Crie uma casa nova ou entre em uma que já existe.",
  },
];

const EASE = "cubic-bezier(0.2, 0.8, 0.2, 1)";

const slideOut = (dir: number) => keyframes`
  to { opacity: 0; transform: translateX(${dir * -24}px); }
`;

const slideIn = (dir: number) => keyframes`
  from { opacity: 0; transform: translateX(${dir * 24}px); }
  to   { opacity: 1; transform: none; }
`;

const fadeIn = keyframes`
  from { opacity: 0; transform: translateY(6px); }
  to   { opacity: 1; transform: none; }
`;

const Page = styled.form`
  height: 100dvh;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 40px 30px;
`;

const Column = css`
  width: 100%;
  max-width: 420px;
`;

const Top = styled.header`
  ${Column}
  position: relative;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 28px;
`;

const Back = styled(IconButton)<{ $visible: boolean }>`
  position: absolute;
  top: 0;
  left: 0;
  opacity: ${({ $visible }) => ($visible ? 1 : 0)};
  transform: translateX(${({ $visible }) => ($visible ? 0 : -8)}px);
  visibility: ${({ $visible }) => ($visible ? "visible" : "hidden")};
  transition:
    opacity 220ms ${EASE},
    transform 220ms ${EASE},
    visibility 0s linear ${({ $visible }) => ($visible ? "0s" : "220ms")};

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const Progress = styled.div`
  width: 100%;
  display: flex;
  gap: 6px;
`;

const Segment = styled.span<{ $done: boolean }>`
  flex: 1;
  height: 4px;
  border-radius: 999px;
  background: ${({ theme }) => theme.colors.fill};
  overflow: hidden;

  &::after {
    content: "";
    display: block;
    height: 100%;
    background: ${({ theme }) => theme.accent.base};
    transform: scaleX(${({ $done }) => ($done ? 1 : 0)});
    transform-origin: left;
    transition: transform 360ms ${EASE};
  }
`;

const Body = styled.div`
  width: calc(100% + 12px);
  max-width: 432px;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  display: flex;
  flex-direction: column;
  padding: 28px 6px 1rem;
`;

const Stage = styled.fieldset<{ $phase: "in" | "out"; $dir: number }>`
  margin-top: auto;
  display: grid;
  gap: 1rem;
  min-width: 0;
  padding: 0;
  border: 0;
  animation: ${({ $phase, $dir }) =>
      $phase === "out" ? slideOut($dir) : slideIn($dir)}
    ${({ $phase }) => ($phase === "out" ? "120ms" : "200ms")} ${EASE} both;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const Heading = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 14px;

  h1 {
    font-family: ${({ theme }) => theme.fonts.serif};
    font-weight: 400;
    font-size: 1.85rem;
    line-height: 1.1;
    letter-spacing: -0.015em;
    color: ${({ theme }) => theme.colors.text.title};
  }
`;

const Swap = styled.div`
  display: grid;
  animation: ${fadeIn} 220ms ${EASE} both;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const Footer = styled.footer`
  ${Column}
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 1rem;
`;

const SignIn = styled(Link)`
  color: ${({ theme }) => theme.accent.line};
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
`;

const reducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const Register = () => {
  const billsLogo = useBillsLogo();
  const [step, setStep] = useState(0);
  const [shown, setShown] = useState(0);
  const [dir, setDir] = useState(1);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [monthlyIncome, setMonthlyIncome] = useState("");
  const [pixKey, setPixKey] = useState("");
  const [houseOption, setHouseOption] = useState<"new" | "existing">("new");
  const [houseName, setHouseName] = useState("");
  const [houseId, setHouseId] = useState("");
  const [stepError, setStepError] = useState<string | null>(null);

  const { register, loading, error, clearError } = useAuth();
  const navigate = useNavigate();
  const last = STEPS.length - 1;
  const phase = step === shown ? "in" : "out";

  const goTo = (next: number) => {
    setDir(next > step ? 1 : -1);
    setStep(next);
    if (reducedMotion()) setShown(next);
  };

  const validate = () => {
    if (step === 0 && name.trim().length < 2) return "Informe seu nome.";
    if (step === 0 && password.length < 8)
      return "A senha deve ter pelo menos 8 caracteres.";
    if (step === 2 && houseOption === "new" && houseName.trim().length < 2)
      return "Dê um nome para a casa.";
    return null;
  };

  const back = () => {
    clearError();
    setStepError(null);
    if (step > 0) goTo(step - 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (phase === "out") return;
    clearError();
    const problem = validate();
    setStepError(problem);
    if (problem) return;

    if (step < last) {
      goTo(step + 1);
      return;
    }

    try {
      await register({
        name,
        email,
        password,
        monthlyIncome: parseMoney(monthlyIncome),
        pixKey: pixKey.trim() ? pixKey : undefined,
        houseName: houseOption === "new" ? houseName : undefined,
        houseId: houseOption === "existing" ? houseId.trim() : undefined,
      });

      navigate("/home");
    } catch {
      return;
    }
  };

  return (
    <Page onSubmit={handleSubmit} aria-busy={loading || undefined}>
      <Top>
        <Image
          src={billsLogo}
          alt="Bills"
          width={84}
          height={29}
          objectFit="contain"
        />
        <Back
          type="button"
          onClick={back}
          aria-label="Voltar"
          $visible={step > 0}
        >
          <CaretLeft weight="bold" />
        </Back>
        <Progress
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={STEPS.length}
          aria-valuenow={step + 1}
          aria-label={`Etapa ${step + 1} de ${STEPS.length}`}
        >
          {STEPS.map((s, i) => (
            <Segment key={s.title} $done={i <= step} />
          ))}
        </Progress>
      </Top>

      <Body>
        <Stage
          key={shown}
          $phase={phase}
          $dir={dir}
          disabled={loading}
          onAnimationEnd={() => phase === "out" && setShown(step)}
        >
          <Heading>
            <h1>{STEPS[shown].title}</h1>
            <Muted>{STEPS[shown].subtitle}</Muted>
          </Heading>

          {(stepError || error) && (
            <ErrorBanner style={{ display: "flex", gap: "0.5rem" }}>
              <WarningCircle weight="fill" size={18} />
              <span>{stepError || error}</span>
            </ErrorBanner>
          )}

          {shown === 0 && (
            <>
              <Field>
                Seu nome
                <Input
                  placeholder="Seu nome"
                  autoComplete="name"
                  withIcon
                  icon={<User />}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </Field>
              <Field>
                E-mail
                <Input
                  type="email"
                  placeholder="seu@email.com"
                  autoComplete="email"
                  withIcon
                  icon={<EnvelopeSimple />}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </Field>
              <Field>
                Senha
                <Input
                  mask="password"
                  placeholder="Mínimo 8 caracteres"
                  autoComplete="new-password"
                  withIcon
                  icon={<LockSimple />}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </Field>
            </>
          )}

          {shown === 1 && (
            <>
              <Field>
                Renda fixa mensal
                <MoneyInput
                  autoFocus
                  required
                  value={monthlyIncome}
                  onChange={setMonthlyIncome}
                />
              </Field>
              <Field>
                Chave Pix (opcional)
                <Input
                  placeholder="CPF, e-mail, telefone ou aleatória"
                  withIcon
                  icon={<Key />}
                  value={pixKey}
                  onChange={(e) => setPixKey(e.target.value)}
                />
              </Field>
            </>
          )}

          {shown === 2 && (
            <>
              <Field as="div">
                Casa
                <Segmented>
                  <SegmentButton
                    type="button"
                    $active={houseOption === "new"}
                    onClick={() => setHouseOption("new")}
                  >
                    Criar nova
                  </SegmentButton>
                  <SegmentButton
                    type="button"
                    $active={houseOption === "existing"}
                    onClick={() => setHouseOption("existing")}
                  >
                    Já existe
                  </SegmentButton>
                </Segmented>
              </Field>
              <Swap key={houseOption}>
                {houseOption === "new" ? (
                  <Field>
                    Nome da casa
                    <Input
                      placeholder="Ex: Casa Principal"
                      autoFocus
                      withIcon
                      icon={<HouseLine />}
                      value={houseName}
                      onChange={(e) => setHouseName(e.target.value)}
                      required
                    />
                  </Field>
                ) : (
                  <Field>
                    Código da casa
                    <Input
                      placeholder="Cole o código que te enviaram"
                      autoFocus
                      withIcon
                      icon={<HouseLine />}
                      value={houseId}
                      onChange={(e) => setHouseId(e.target.value)}
                      required
                    />
                  </Field>
                )}
              </Swap>
            </>
          )}
        </Stage>
      </Body>

      <Footer>
        <PillButton type="submit" $full disabled={loading}>
          {step < last ? (
            <>
              Continuar
              <ArrowRight weight="bold" />
            </>
          ) : (
            <>
              <UserPlus weight="fill" />
              {loading ? "Criando conta..." : "Criar conta"}
            </>
          )}
        </PillButton>
        <Muted style={{ textAlign: "center" }}>
          Já tem conta? <SignIn to="/login">Entrar</SignIn>
        </Muted>
      </Footer>
    </Page>
  );
};

export default Register;
