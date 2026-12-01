import { useState } from "react";
import styled, { css, keyframes } from "styled-components";
import {
  BellRinging,
  CalendarCheck,
  CheckCircle,
  CurrencyCircleDollar,
  Desktop,
  Moon,
  Palette,
  Sun,
  EnvelopeSimple,
  Info,
  Key,
  LockKey,
  PaperPlaneTilt,
  PencilSimple,
} from "@phosphor-icons/react";
import {
  AppLayout,
  Badge,
  Card,
  CardTitle,
  Field,
  MoneyInput,
  PillButton,
  TextInput,
} from "../../components";
import { useAuth } from "../../hooks/useAuth";
import { useSaveTheme } from "../../hooks/useSaveTheme";
import { useThemeMode } from "../../hooks/useThemeMode";
import type { ThemePreference } from "../../contexts/themeMode";
import { useMonth } from "../../hooks/useMonth";
import { useToast } from "../../hooks/useToast";
import type { Member } from "../../interfaces/auth";
import { sendTestEmail, updateMe } from "../../services/houseServices";
import { media } from "../../styles/medias";
import { squircle } from "../../styles/squircle";
import {
  currentMonth,
  cycleRange,
  formatBRL,
  formatDate,
  monthLabel,
  parseMoney,
  shiftMonth,
  toNumber,
} from "../../utils/format";

const DAYS = Array.from({ length: 28 }, (_, i) => i + 1);
const LEAD_OPTIONS = [0, 1, 2, 3, 5, 7];

/** Mês da janela em que hoje cai, para o dia de início escolhido. */
const monthForToday = (startDay: number) => {
  const now = new Date();
  const shift = startDay > 1 && now.getDate() >= startDay ? 1 : 0;
  const d = new Date(now.getFullYear(), now.getMonth() + shift, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

const initials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .filter((_, i, all) => i === 0 || i === all.length - 1)
    .map((p) => p.charAt(0).toUpperCase())
    .join("") || "?";

const errorMessage = (err: unknown) =>
  err instanceof Error ? err.message : "Erro inesperado.";

/* ---------- Animações ---------- */

const rise = keyframes`
  from { opacity: 0; transform: translateY(18px) scale(0.985); }
  to   { opacity: 1; transform: none; }
`;

const swapIn = keyframes`
  from { opacity: 0; transform: translateY(8px); filter: blur(4px); }
  to   { opacity: 1; transform: none; filter: none; }
`;

const chipIn = keyframes`
  from { opacity: 0; transform: translateY(8px) scale(0.8); }
  to   { opacity: 1; transform: none; }
`;

const chosen = keyframes`
  0%   { transform: scale(0.82); }
  55%  { transform: scale(1.12); }
  100% { transform: scale(1); }
`;

/* ---------- Layout ---------- */

const Stack = styled.div`
  display: grid;
  gap: 1rem;
`;

const Animated = styled.div<{ $i: number }>`
  animation: ${rise} 0.6s ${({ theme }) => theme.motion.spring} both;
  animation-delay: ${({ $i }) => $i * 90}ms;
  min-width: 0;
`;

const Actions = styled.div`
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
`;

const Text = styled.p`
  font-size: ${({ theme }) => theme.fontSizes.sm};
  color: ${({ theme }) => theme.colors.text.secondary};
  line-height: 1.5;
`;

const Note = styled.p`
  display: flex;
  gap: 0.45rem;
  font-size: ${({ theme }) => theme.fontSizes.xs};
  color: ${({ theme }) => theme.colors.text.muted};
  line-height: 1.45;

  svg {
    flex-shrink: 0;
    margin-top: 2px;
  }
`;

const SubLabel = styled.div`
  font-size: 0.8rem;
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  color: ${({ theme }) => theme.colors.text.secondary};
`;

/** Abre/fecha suave com altura automática. */
const Collapse = styled.div<{ $open: boolean }>`
  display: grid;
  grid-template-rows: ${({ $open }) => ($open ? "1fr" : "0fr")};
  opacity: ${({ $open }) => ($open ? 1 : 0)};
  margin-top: ${({ $open }) => ($open ? "0" : "-0.75rem")};
  transition:
    grid-template-rows 0.55s ${({ theme }) => theme.motion.spring},
    opacity 0.35s ease,
    margin-top 0.55s ${({ theme }) => theme.motion.spring};

  > div {
    overflow: hidden;
    min-height: 0;
  }
`;

/* ---------- Perfil ---------- */

/**
 * Cabeçalho do perfil. Desktop: avatar à esquerda, nome e badges ao lado.
 * Celular: avatar + nome numa linha e os badges ocupando a largura toda.
 */
const ProfileHead = styled.div`
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  grid-template-areas:
    "avatar who edit"
    "avatar info edit";
  column-gap: 0.9rem;
  align-items: start;

  > .avatar {
    grid-area: avatar;
  }
  > .who {
    grid-area: who;
    align-self: center;
  }
  > .info {
    grid-area: info;
  }
  > .edit {
    grid-area: edit;
  }

  @media (max-width: 560px) {
    grid-template-areas:
      "avatar who edit"
      "info info info";
    row-gap: 1rem;
    align-items: center;


  }
`;

const avatarIn = keyframes`
  0% { transform: scale(0.4) rotate(-20deg); opacity: 0; }
  60% { transform: scale(1.08) rotate(4deg); opacity: 1; }
  100% { transform: none; }
`;

const Avatar = styled.div`
  width: 56px;
  height: 56px;

  @media (max-width: 560px) {
    width: 50px;
    height: 50px;
    font-size: 1rem;
  }

  border-radius: 50%;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  font-size: 1.15rem;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: #fff;
  background: ${({ theme }) => theme.colors.primaryGradient};
  box-shadow:
    0 0 0 3px ${({ theme }) => theme.colors.surface},
    0 0 0 5px ${({ theme }) => theme.colors.primaryLight},
    0 8px 18px rgba(242, 85, 159, 0.3);
  animation: ${avatarIn} 0.8s ${({ theme }) => theme.motion.bounce} 0.15s both;
`;

const Who = styled.div`
  min-width: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.3rem 0.5rem;

  strong {
    font-size: 1.15rem;
    line-height: 1.25;
    letter-spacing: -0.02em;
  }

  @media (max-width: 560px) {
    flex-direction: column;
    align-items: flex-start;

    strong {
      font-size: 1.05rem;
    }
  }
`;

const RoleBadge = styled.span`
  padding: 0.15rem 0.55rem;
  border-radius: 999px;
  font-size: 11px;
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  color: ${({ theme }) => theme.colors.primaryHover};
  background: rgba(242, 85, 159, 0.08);
  border: 0.5px solid rgba(242, 85, 159, 0.25);
`;

const EditButton = styled(PillButton)`
  flex-shrink: 0;

  svg {
    transition: transform 0.45s ${({ theme }) => theme.motion.bounce};
  }

  &:hover svg {
    transform: rotate(-14deg) scale(1.1);
  }

  /* no celular vira só o lápis, para o nome caber */
  @media (max-width: 480px) {
    width: 40px;
    height: 40px;
    padding: 0;

    .label {
      display: none;
    }
  }
`;

/** Troca leitura <-> edição com um fade/blur. */
const Swap = styled.div`
  animation: ${swapIn} 0.45s ${({ theme }) => theme.motion.spring};
`;

/** Badges rosa-pastel com as infos do perfil, alinhados ao nome. */
const InfoList = styled.dl`
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin-top: 0.5rem;

  /* celular: uma lista só, em um painel rosa-pastel, uma info por linha */
  @media (max-width: 560px) {
    margin-top: 0;
    display: grid;
    gap: 0;
    padding: 0.2rem 0.9rem;
    border-radius: 16px;
    background: rgba(242, 85, 159, 0.07);

    > div {
      background: none;
      border-radius: 0;
      padding: 0.65rem 0;
    }

    > div + div {
      border-top: 0.5px solid rgba(242, 85, 159, 0.18);
    }
  }
`;

const InfoItem = styled.div<{ $i: number }>`
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  min-width: 0;
  max-width: 100%;
  padding: 0.3rem 0.7rem;
  border-radius: 999px;
  background: rgba(242, 85, 159, 0.08);
  color: ${({ theme }) => theme.colors.primaryHover};
  animation: ${swapIn} 0.5s ${({ theme }) => theme.motion.spring} both;
  animation-delay: ${({ $i }) => 60 + $i * 50}ms;

  svg {
    flex-shrink: 0;
    font-size: 0.95rem;
    color: ${({ theme }) => theme.colors.primary};
  }

  dt {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
  }

  dd {
    font-size: 0.8rem;
    font-weight: ${({ theme }) => theme.fontWeights.semibold};
    font-variant-numeric: tabular-nums;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

const Fields = styled.div`
  display: grid;
  gap: 0.75rem;

  ${media.tabletAndUp} {
    grid-template-columns: 1fr 1fr;
    align-items: start;
  }
`;

const PasswordHint = styled.div`
  display: grid;
  gap: 0.5rem;
  padding-top: 0.5rem;

  p {
    display: flex;
    gap: 0.4rem;
    align-items: center;
    font-size: ${({ theme }) => theme.fontSizes.xs};
    font-weight: ${({ theme }) => theme.fontWeights.medium};
    color: #c93400;
  }
`;

/* ---------- Interruptor estilo iOS ---------- */

const SwitchTrack = styled.button<{ $on: boolean }>`
  position: relative;
  width: 51px;
  height: 31px;
  flex-shrink: 0;
  border-radius: 999px;
  background: ${({ $on, theme }) =>
    $on ? theme.colors.primary : theme.colors.fillStrong};
  transition: background 0.3s ease;

  &:disabled {
    opacity: 0.5;
  }

  &::after {
    content: "";
    position: absolute;
    top: 2px;
    left: 2px;
    width: 27px;
    height: 27px;
    border-radius: 50%;
    background: #fff;
    box-shadow:
      0 3px 8px rgba(0, 0, 0, 0.15),
      0 1px 1px rgba(0, 0, 0, 0.16);
    transform: translateX(${({ $on }) => ($on ? 20 : 0)}px);
    transition:
      transform 0.45s ${({ theme }) => theme.motion.bounce},
      width 0.2s ease;
  }

  &:active::after {
    width: 32px;
    ${({ $on }) =>
      $on &&
      css`
        transform: translateX(15px);
      `}
  }
`;

const Switch = ({
  on,
  onChange,
  label,
  disabled,
}: {
  on: boolean;
  onChange: (on: boolean) => void;
  label: string;
  disabled?: boolean;
}) => (
  <SwitchTrack
    type="button"
    role="switch"
    aria-checked={on}
    aria-label={label}
    disabled={disabled}
    $on={on}
    onClick={() => onChange(!on)}
  />
);

/* ---------- Chips ---------- */

const chipBase = css<{ $active: boolean; $i: number }>`
  border-radius: 12px;
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-variant-numeric: tabular-nums;
  color: ${({ theme }) => theme.colors.text.body};
  background: ${({ theme }) => theme.colors.fill};
  animation: ${chipIn} 0.45s ${({ theme }) => theme.motion.spring} both;
  animation-delay: ${({ $i }) => $i * 14}ms;
  transition:
    background 0.25s ease,
    color 0.25s ease,
    box-shadow 0.3s ease,
    transform 0.3s ${({ theme }) => theme.motion.spring};

  &:hover {
    background: ${({ theme }) => theme.colors.fillStrong};
  }

  &:active {
    transform: scale(0.9);
  }

  ${({ $active, theme }) =>
    $active &&
    css`
      color: #fff;
      background: ${theme.colors.primaryGradient};
      box-shadow:
        inset 0 1px 0 rgba(255, 255, 255, 0.35),
        0 6px 16px rgba(242, 85, 159, 0.38);
      animation: ${chosen} 0.5s ${theme.motion.bounce} both;

      &:hover {
        background: ${theme.colors.primaryGradient};
      }
    `}
`;

const LeadChips = styled.div`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.4rem;

  ${media.tabletAndUp} {
    grid-template-columns: repeat(6, minmax(0, 1fr));
  }
`;

const LeadChip = styled.button<{ $active: boolean; $i: number }>`
  ${chipBase}
  height: 40px;
  font-size: 0.8rem;
`;

const Days = styled.div`
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 0.4rem;
`;

const Day = styled.button<{ $active: boolean; $i: number }>`
  ${chipBase}
  height: 40px;

  ${media.desktop} {
    height: 46px;
  }
`;

/* ---------- Painéis (explicação, opções) ---------- */

/** Duas metades lado a lado no tablet/desktop, empilhadas no celular. */
const Split = styled.div`
  display: grid;
  gap: 1rem;

  ${media.tabletAndUp} {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 1.25rem;
    align-items: stretch;
  }
`;

const Side = styled.div`
  display: grid;
  gap: 0.6rem;
  align-content: start;
  min-width: 0;
`;

const Panel = styled.div`
  ${squircle(18)}
  background: ${({ theme }) => theme.colors.fill};
  padding: 1rem;
  display: grid;
  gap: 0.75rem;
  align-content: start;
  min-width: 0;
`;

const grow = keyframes`
  from { transform: scaleX(0); }
  to   { transform: scaleX(1); }
`;

const pinIn = keyframes`
  0%   { transform: translate(-50%, -50%) scale(0); }
  70%  { transform: translate(-50%, -50%) scale(1.25); }
  100% { transform: translate(-50%, -50%) scale(1); }
`;

/** Lado da explicação: mês em destaque, régua da janela e próximos meses. */
const Explain = styled.div`
  display: grid;
  gap: 1rem;
  align-content: start;
  min-width: 0;

  ${media.tabletAndUp} {
    padding-left: 1.25rem;
    border-left: 0.5px solid ${({ theme }) => theme.colors.separator};
  }
`;

const ExplainHead = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  animation: ${swapIn} 0.4s ${({ theme }) => theme.motion.spring};

  strong {
    font-size: 1.35rem;
    font-weight: 800;
    letter-spacing: -0.03em;
  }
`;

const Timeline = styled.div`
  display: grid;
  gap: 0.55rem;
`;

const Track = styled.div`
  position: relative;
  height: 8px;
  margin: 0 7px;
  border-radius: 999px;
  background: ${({ theme }) => theme.colors.primaryLight};

  .fill {
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: ${({ theme }) => theme.colors.primaryGradient};
    transform-origin: left center;
    animation: ${grow} 0.8s ${({ theme }) => theme.motion.spring} both;
  }

  .pin {
    position: absolute;
    top: 50%;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: #fff;
    border: 3px solid ${({ theme }) => theme.colors.primary};
    box-shadow: 0 2px 6px rgba(242, 85, 159, 0.35);
    animation: ${pinIn} 0.5s ${({ theme }) => theme.motion.bounce} both;
  }

  .pin.start {
    left: 0;
  }

  .pin.end {
    left: 100%;
    animation-delay: 0.55s;
  }
`;

const Ends = styled.div`
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;

  div:last-child {
    text-align: right;
  }

  span {
    display: block;
    font-size: 11px;
    color: ${({ theme }) => theme.colors.text.muted};
  }

  strong {
    font-variant-numeric: tabular-nums;
    color: ${({ theme }) => theme.colors.primaryHover};
  }
`;

const Months = styled.ul`
  display: grid;
  gap: 0.4rem;
  font-size: ${({ theme }) => theme.fontSizes.sm};

  li {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    color: ${({ theme }) => theme.colors.text.secondary};
    font-variant-numeric: tabular-nums;
    animation: ${swapIn} 0.4s ${({ theme }) => theme.motion.spring} both;
  }

  li::before {
    content: "";
    width: 6px;
    height: 6px;
    border-radius: 50%;
    flex-shrink: 0;
    background: ${({ theme }) => theme.colors.primary};
    opacity: 0.5;
  }

  li:nth-child(2) {
    animation-delay: 50ms;
  }

  b {
    flex: 1;
    color: ${({ theme }) => theme.colors.text.body};
    font-weight: ${({ theme }) => theme.fontWeights.semibold};
  }
`;

const Footer = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  flex-wrap: wrap;
  padding-top: 0.85rem;
  border-top: 0.5px solid ${({ theme }) => theme.colors.separator};

  > button {
    margin-left: auto;
  }
`;

const SwitchRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;

  strong {
    display: block;
    font-size: ${({ theme }) => theme.fontSizes.sm};
  }

  span {
    display: block;
    font-size: ${({ theme }) => theme.fontSizes.xs};
    color: ${({ theme }) => theme.colors.text.muted};
    margin-top: 2px;
  }
`;

/** Itens que entram em cascata quando as opções abrem. */
const Reveal = styled.div<{ $open: boolean; $i: number }>`
  display: grid;
  gap: 0.6rem;
  opacity: ${({ $open }) => ($open ? 1 : 0)};
  transform: ${({ $open }) => ($open ? "none" : "translateY(10px)")};
  transition:
    opacity 0.4s ease,
    transform 0.55s ${({ theme }) => theme.motion.spring};
  transition-delay: ${({ $open, $i }) => ($open ? 120 + $i * 70 : 0)}ms;
`;

/* ---------- Mini prévia do e-mail ---------- */

const MailPreview = styled.div`
  ${squircle(18)}
  background: ${({ theme }) => theme.colors.fill};
  padding: 1rem;
  display: grid;
  gap: 0.6rem;
  height: 100%;

  .logo {
    font: 700 1.2rem/1 Georgia, "Times New Roman", serif;
    color: ${({ theme }) => theme.colors.text.title};

    i {
      font-style: normal;
      color: ${({ theme }) => theme.colors.primary};
    }
  }

  .paper {
    ${squircle(14)}
    background: ${({ theme }) => theme.colors.surface};
    padding: 0.8rem;
    display: grid;
    gap: 0.5rem;
    box-shadow: 0 6px 18px rgba(60, 40, 120, 0.07);
  }

  .hi {
    font-size: 11px;
    color: ${({ theme }) => theme.colors.text.muted};
  }

  .headline {
    font-weight: 800;
    letter-spacing: -0.02em;
  }

  .total {
    ${squircle(12)}
    background: ${({ theme }) => theme.colors.primaryGradient};
    color: #fff;
    padding: 0.5rem 0.7rem;
    font-size: 11px;

    b {
      display: block;
      font-size: 1rem;
    }
  }

  .line {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 12px;

    i {
      width: 18px;
      height: 18px;
      border-radius: 6px;
      flex-shrink: 0;
    }

    span {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    b {
      font-variant-numeric: tabular-nums;
    }
  }
`;

/* ---------- Cards ---------- */

const ProfileCard = ({ user }: { user: Member }) => {
  const { updateUser } = useAuth();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [password, setPassword] = useState("");
  const [income, setIncome] = useState(formatBRL(user.monthlyIncome));
  const [pix, setPix] = useState(user.pixKey ?? "");
  const [saving, setSaving] = useState(false);

  const emailChanged =
    email.trim().toLowerCase() !== user.email.trim().toLowerCase();
  const dirty =
    name.trim() !== user.name ||
    emailChanged ||
    parseMoney(income) !== toNumber(user.monthlyIncome) ||
    pix.trim() !== (user.pixKey ?? "");

  const startEditing = () => {
    setName(user.name);
    setEmail(user.email);
    setPassword("");
    setIncome(formatBRL(user.monthlyIncome));
    setPix(user.pixKey ?? "");
    setEditing(true);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dirty) return setEditing(false);
    if (emailChanged && !password) {
      toast.error("Digite sua senha atual para trocar o e-mail.");
      return;
    }
    setSaving(true);
    try {
      const updated = await updateMe({
        name: name.trim(),
        monthlyIncome: parseMoney(income),
        pixKey: pix.trim() || null,
        ...(emailChanged
          ? { email: email.trim(), currentPassword: password }
          : {}),
      });
      updateUser({
        name: updated.name,
        email: updated.email,
        monthlyIncome: toNumber(updated.monthlyIncome),
        pixKey: updated.pixKey ?? null,
      });
      setEditing(false);
      toast.success(
        emailChanged
          ? "Perfil salvo. Use o novo e-mail no próximo login."
          : "Perfil salvo.",
      );
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const info: { label: string; value: string; icon: React.ReactNode }[] = [
    { label: "E-mail", value: user.email, icon: <EnvelopeSimple weight="fill" /> },
    {
      label: "Renda fixa",
      value: `${formatBRL(user.monthlyIncome)} por mês`,
      icon: <CurrencyCircleDollar weight="fill" />,
    },
    {
      label: "Chave Pix",
      value: user.pixKey ? `Pix: ${user.pixKey}` : "Sem chave Pix",
      icon: <Key weight="fill" />,
    },
    {
      label: "Mês começa",
      value: `Mês começa dia ${user.cycleStartDay ?? 1}`,
      icon: <CalendarCheck weight="fill" />,
    },
  ];

  return (
    <Card as="form" onSubmit={save}>
      <ProfileHead>
        <Avatar className="avatar" aria-hidden>
          {initials(user.name)}
        </Avatar>
        <Who className="who">
          <strong>{user.name}</strong>
          <RoleBadge>{user.role === "admin" ? "Administrador" : "Morador"}</RoleBadge>
        </Who>
        {!editing && (
          <InfoList className="info">
            {info.map((item, i) => (
              <InfoItem key={item.label} $i={i}>
                {item.icon}
                <dt>{item.label}</dt>
                <dd title={item.value}>{item.value}</dd>
              </InfoItem>
            ))}
          </InfoList>
        )}
        {!editing && (
          <EditButton
            className="edit"
            type="button"
            $variant="ghost"
            $small
            onClick={startEditing}
          >
            <PencilSimple weight="bold" /> <span className="label">Editar</span>
          </EditButton>
        )}
      </ProfileHead>

      {editing ? (
        <Swap key="edit">
          <Fields>
            <Field>
              Nome
              <TextInput
                value={name}
                minLength={2}
                required
                autoFocus
                onChange={(e) => setName(e.target.value)}
              />
            </Field>
            <Field as="div">
              E-mail
              <TextInput
                type="email"
                aria-label="E-mail"
                value={email}
                required
                autoComplete="email"
                onChange={(e) => setEmail(e.target.value)}
              />
              <Collapse $open={emailChanged} aria-hidden={!emailChanged}>
                <div>
                  <PasswordHint>
                    <p>
                      <LockKey weight="fill" /> Confirme sua senha para trocar
                      o e-mail de login.
                    </p>
                    <TextInput
                      type="password"
                      aria-label="Senha atual"
                      placeholder="Senha atual"
                      autoComplete="current-password"
                      value={password}
                      tabIndex={emailChanged ? 0 : -1}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </PasswordHint>
                </div>
              </Collapse>
            </Field>
            <Field as="div">
              Renda fixa mensal
              <MoneyInput value={income} onChange={setIncome} />
            </Field>
            <Field>
              Chave Pix
              <TextInput
                value={pix}
                placeholder="CPF, e-mail, telefone..."
                onChange={(e) => setPix(e.target.value)}
              />
            </Field>
          </Fields>
          <Actions style={{ marginTop: "1rem" }}>
            <PillButton
              type="button"
              $variant="ghost"
              $small
              disabled={saving}
              onClick={() => setEditing(false)}
            >
              Cancelar
            </PillButton>
            <PillButton type="submit" $small disabled={!dirty || saving}>
              <CheckCircle weight="fill" />
              {saving ? "Salvando..." : "Salvar"}
            </PillButton>
          </Actions>
        </Swap>
      ) : null}
    </Card>
  );
};

const PaymentWindowCard = ({ user }: { user: Member }) => {
  const { updateUser } = useAuth();
  const { setMonth } = useMonth();
  const toast = useToast();
  const saved = user.cycleStartDay ?? 1;
  const [day, setDay] = useState(saved);
  const [saving, setSaving] = useState(false);

  const month = monthForToday(day);
  const { start, end } = cycleRange(month, day);
  const length =
    Math.round(
      (Date.parse(`${end}T12:00:00`) - Date.parse(`${start}T12:00:00`)) /
        86_400_000,
    ) + 1;

  const save = async () => {
    setSaving(true);
    try {
      await updateMe({ cycleStartDay: day });
      updateUser({ cycleStartDay: day });
      setMonth(currentMonth());
      toast.success("Janela de pagamentos atualizada.");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardTitle icon={<CalendarCheck weight="fill" />}>
        Janela de pagamentos
      </CardTitle>

      <Split>
        <Side>
          <SubLabel>Seu mês começa no dia</SubLabel>
          <Days role="radiogroup" aria-label="Dia de início do mês">
            {DAYS.map((d) => (
              <Day
                key={d}
                type="button"
                role="radio"
                aria-checked={d === day}
                $active={d === day}
                $i={d}
                onClick={() => setDay(d)}
              >
                {d}
              </Day>
            ))}
          </Days>
        </Side>

        <Explain>
          <ExplainHead key={`${day}-head`}>
            <strong>{monthLabel(month)}</strong>
            <Badge $tone="primary">mês atual · {length} dias</Badge>
          </ExplainHead>
          <Timeline key={`${day}-line`}>
            <Track aria-hidden>
              <span className="fill" />
              <span className="pin start" />
              <span className="pin end" />
            </Track>
            <Ends>
              <div>
                <span>Começa</span>
                <strong>{formatDate(start)}</strong>
              </div>
              <div>
                <span>Termina</span>
                <strong>{formatDate(end)}</strong>
              </div>
            </Ends>
          </Timeline>
          <Text>
            {day === 1
              ? "Usando o mês do calendário: o que vence do dia 1 ao último dia conta para aquele mês."
              : `O que vence a partir do dia ${day} já conta para o mês seguinte.`}
          </Text>
          <Months key={`${day}-months`}>
            {[1, 2].map((delta) => {
              const m = shiftMonth(month, delta);
              const r = cycleRange(m, day);
              return (
                <li key={m}>
                  <b>{monthLabel(m)}</b>
                  {formatDate(r.start).slice(0, 5)} a{" "}
                  {formatDate(r.end).slice(0, 5)}
                </li>
              );
            })}
          </Months>
        </Explain>
      </Split>

      <Footer>
        <Note>
          <Info weight="bold" />
          Assinaturas seguem a janela. Contas, dívidas e entradas ficam no mês
          em que foram lançadas.
        </Note>
        <PillButton
          type="button"
          $small
          disabled={day === saved || saving}
          onClick={save}
        >
          <CheckCircle weight="fill" />
          {saving ? "Salvando..." : "Salvar janela"}
        </PillButton>
      </Footer>
    </Card>
  );
};

const NotificationsCard = ({ user }: { user: Member }) => {
  const { updateUser } = useAuth();
  const toast = useToast();
  const [sending, setSending] = useState(false);
  const on = !!user.emailNotifications;
  const lead = user.notifyDaysBefore ?? 2;
  const overdue = user.notifyOverdue ?? true;
  const leadText =
    lead === 0 ? "hoje" : `em ${lead} ${lead === 1 ? "dia" : "dias"}`;

  /** Salva na hora (otimista); se falhar, volta ao que era. */
  const change = async (
    data: Pick<Member, "emailNotifications" | "notifyDaysBefore" | "notifyOverdue">,
  ) => {
    const before = {
      emailNotifications: user.emailNotifications,
      notifyDaysBefore: user.notifyDaysBefore,
      notifyOverdue: user.notifyOverdue,
    };
    updateUser(data);
    try {
      await updateMe(data);
    } catch (err) {
      updateUser(before);
      toast.error(errorMessage(err));
    }
  };

  const test = async () => {
    setSending(true);
    try {
      const res = await sendTestEmail();
      toast.success(`E-mail de teste enviado para ${res.to}.`);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <Card>
      <CardTitle
        icon={<BellRinging weight="fill" />}
        tone="purple"
        action={
          <Switch
            on={on}
            label="Receber lembretes por e-mail"
            onChange={(v) => change({ emailNotifications: v })}
          />
        }
      >
        Lembretes por e-mail
      </CardTitle>
      <Text>
        Um e-mail do Bills antes de cada vencimento, todo dia às 8h, para{" "}
        <b>{user.email}</b>.
      </Text>

      <Collapse $open={on} aria-hidden={!on}>
        <div>
          <Split style={{ paddingTop: "0.25rem" }}>
            <Side>
              <Reveal $open={on} $i={0}>
                <SubLabel>Avisar com antecedência</SubLabel>
                <LeadChips role="radiogroup" aria-label="Dias de antecedência">
                  {LEAD_OPTIONS.map((d, i) => (
                    <LeadChip
                      key={d}
                      type="button"
                      role="radio"
                      aria-checked={d === lead}
                      tabIndex={on ? 0 : -1}
                      $active={d === lead}
                      $i={i}
                      onClick={() => d !== lead && change({ notifyDaysBefore: d })}
                    >
                      {d === 0 ? "No dia" : `${d} ${d === 1 ? "dia" : "dias"}`}
                    </LeadChip>
                  ))}
                </LeadChips>
              </Reveal>
              <Reveal $open={on} $i={1}>
                <Panel style={{ padding: "0.8rem 1rem" }}>
                  <SwitchRow>
                    <div>
                      <strong>Contas atrasadas</strong>
                      <span>Avisar se algo passar do vencimento sem pagar</span>
                    </div>
                    <Switch
                      on={overdue}
                      label="Avisar contas atrasadas"
                      disabled={!on}
                      onChange={(v) => change({ notifyOverdue: v })}
                    />
                  </SwitchRow>
                </Panel>
              </Reveal>
              <Reveal $open={on} $i={2}>
                <Actions style={{ justifyContent: "flex-start" }}>
                  <PillButton
                    type="button"
                    $variant="ghost"
                    $small
                    tabIndex={on ? 0 : -1}
                    disabled={sending}
                    onClick={test}
                  >
                    <PaperPlaneTilt weight="fill" />
                    {sending ? "Enviando..." : "Enviar e-mail de teste"}
                  </PillButton>
                </Actions>
              </Reveal>
            </Side>

            <Reveal $open={on} $i={1}>
              <MailPreview aria-hidden>
                <div className="logo">
                  bills<i>.</i>
                </div>
                <div className="paper">
                  <div className="hi">Oi, {user.name.split(" ")[0]} 👋</div>
                  <div className="headline">Sua conta está vencendo</div>
                  <div className="total">
                    Total para separar
                    <b>R$ 366,40</b>
                  </div>
                  <div className="line">
                    <i style={{ background: "#0A6CF0" }} />
                    <span>Energia · {leadText}</span>
                    <b>R$ 310,50</b>
                  </div>
                  <div className="line">
                    <i style={{ background: "#1E9BB3" }} />
                    <span>Streaming · {leadText}</span>
                    <b>R$ 55,90</b>
                  </div>
                </div>
              </MailPreview>
            </Reveal>
          </Split>
        </div>
      </Collapse>
    </Card>
  );
};

/* ---------- Aparência ---------- */

const Themes = styled.div`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.5rem;

  ${media.tabletAndUp} {
    gap: 0.75rem;
  }
`;

const ThemeOption = styled.button<{ $active: boolean; $i: number }>`
  position: relative;
  min-width: 0;
  display: grid;
  gap: 0.55rem;
  padding: 0.5rem 0.5rem 0.65rem;
  ${squircle(20)}
  text-align: left;
  background: ${({ theme, $active }) =>
    $active ? theme.colors.primaryLight : "transparent"};
  box-shadow: inset 0 0 0 ${({ $active }) => ($active ? 2 : 1)}px
    ${({ theme, $active }) => ($active ? theme.colors.primary : theme.colors.separator)};
  animation: ${chipIn} 0.5s ${({ theme }) => theme.motion.spring} both;
  animation-delay: ${({ $i }) => 60 + $i * 70}ms;
  transition:
    background 0.3s ease,
    box-shadow 0.3s ease,
    transform 0.35s ${({ theme }) => theme.motion.spring};

  &:hover {
    transform: translateY(-2px);
  }

  &:active {
    transform: scale(0.96);
  }

  .label {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0 0.25rem;
    font-size: ${({ theme }) => theme.fontSizes.sm};
    font-weight: ${({ theme }) => theme.fontWeights.semibold};
    color: ${({ theme, $active }) =>
      $active ? theme.colors.primaryHover : theme.colors.text.body};
  }

  .label span {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .check {
    margin-left: auto;
    color: ${({ theme }) => theme.colors.primary};
    transform: scale(${({ $active }) => ($active ? 1 : 0)});
    transition: transform 0.45s ${({ theme }) => theme.motion.bounce};
  }

  /* celular: rótulo centralizado e o check vira um selo no canto da prévia */
  @media (max-width: 560px) {
    padding: 0.4rem 0.4rem 0.55rem;

    .label {
      justify-content: center;
      gap: 0.3rem;
      padding: 0;
      font-size: 0.8rem;
    }

    .label > svg:first-child {
      display: none;
    }

    .check {
      position: absolute;
      top: 0.15rem;
      right: 0.15rem;
      margin: 0;
      font-size: 1.35rem;
      border-radius: 50%;
      background: ${({ theme }) => theme.colors.surface};
    }
  }
`;

/** Mini tela do app em cada tema. */
const Mock = styled.div<{ $kind: ThemePreference }>`
  position: relative;
  height: 84px;
  min-width: 0;
  ${squircle(14)}
  overflow: hidden;
  background: ${({ $kind }) =>
    $kind === "dark"
      ? "#0B0B0F"
      : $kind === "light"
        ? "#F2F2F7"
        : "linear-gradient(115deg, #F2F2F7 0 50%, #0B0B0F 50% 100%)"};
  border: 0.5px solid ${({ theme }) => theme.colors.separator};

  &::before {
    content: "";
    position: absolute;
    inset: -30% auto auto -20%;
    width: 70%;
    height: 90%;
    border-radius: 50%;
    background: radial-gradient(rgba(255, 111, 177, 0.35), transparent 70%);
  }

  .side,
  .card,
  .card2 {
    position: absolute;
    border-radius: 7px;
  }

  .side {
    left: 8px;
    top: 8px;
    bottom: 8px;
    width: 22%;
    background: ${({ $kind }) =>
      $kind === "dark" ? "rgba(44, 44, 48, 0.9)" : "rgba(255, 255, 255, 0.85)"};
  }

  .side::after {
    content: "";
    position: absolute;
    left: 5px;
    right: 5px;
    top: 7px;
    height: 7px;
    border-radius: 99px;
    background: linear-gradient(135deg, #ff6fb1, #d9468e);
  }

  .card {
    left: calc(22% + 16px);
    right: 8px;
    top: 8px;
    height: 30px;
    background: ${({ $kind }) =>
      $kind === "light" ? "rgba(255, 255, 255, 0.9)" : "rgba(44, 44, 48, 0.9)"};
  }

  .card2 {
    left: calc(22% + 16px);
    right: 8px;
    top: 44px;
    bottom: 8px;
    background: ${({ $kind }) =>
      $kind === "dark" ? "rgba(44, 44, 48, 0.9)" : $kind === "light" ? "rgba(255, 255, 255, 0.9)" : "rgba(60, 60, 64, 0.9)"};
  }

  .card::after {
    content: "";
    position: absolute;
    left: 8px;
    top: 9px;
    width: 40%;
    height: 6px;
    border-radius: 99px;
    background: ${({ $kind }) =>
      $kind === "light" ? "rgba(28, 28, 30, 0.75)" : "rgba(245, 245, 247, 0.8)"};
  }
`;

const THEME_OPTIONS: {
  value: ThemePreference;
  label: string;
  icon: React.ReactNode;
}[] = [
  { value: "light", label: "Claro", icon: <Sun weight="fill" /> },
  { value: "dark", label: "Escuro", icon: <Moon weight="fill" /> },
  { value: "system", label: "Automático", icon: <Desktop weight="fill" /> },
];

const AppearanceCard = () => {
  const { preference } = useThemeMode();
  const save = useSaveTheme();

  return (
    <Card>
      <CardTitle icon={<Palette weight="fill" />} tone="indigo">
        Aparência
      </CardTitle>
      <Text>
        Escolha o tema do Bills. No automático, ele segue o modo claro ou
        escuro do seu aparelho. Fica salvo no seu perfil.
      </Text>
      <Themes role="radiogroup" aria-label="Tema">
        {THEME_OPTIONS.map((o, i) => (
          <ThemeOption
            key={o.value}
            type="button"
            role="radio"
            aria-checked={preference === o.value}
            $active={preference === o.value}
            $i={i}
            onClick={(e) => save(o.value, { x: e.clientX, y: e.clientY })}
          >
            <Mock $kind={o.value} aria-hidden>
              <span className="side" />
              <span className="card" />
              <span className="card2" />
            </Mock>
            <span className="label">
              {o.icon}
              <span>{o.label}</span>
              <CheckCircle weight="fill" className="check" />
            </span>
          </ThemeOption>
        ))}
      </Themes>
    </Card>
  );
};

const Settings = () => {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <AppLayout
      title="Configurações"
      subtitle="Seu perfil, seus lembretes e como o seu mês funciona."
    >
      <Stack>
        <Animated $i={0}>
          <ProfileCard user={user} />
        </Animated>
        <Animated $i={1}>
          <AppearanceCard />
        </Animated>
        <Animated $i={2}>
          <PaymentWindowCard user={user} />
        </Animated>
        <Animated $i={3}>
          <NotificationsCard user={user} />
        </Animated>
      </Stack>
    </AppLayout>
  );
};

export default Settings;
