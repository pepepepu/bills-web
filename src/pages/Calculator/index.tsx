import { useState } from "react";
import { Navigate } from "react-router-dom";
import styled, { css, keyframes } from "styled-components";
import { numeric, typography } from "../../styles/typography";
import {
  ArrowCounterClockwise,
  HandCoins,
  Lightning,
  Plus,
  Receipt,
  Repeat,
  Trash,
} from "@phosphor-icons/react";
import {
  AppLayout,
  Card,
  CardTitle,
  ErrorBanner,
  Field,
  Loading,
  MoneyInput,
  PillButton,
  SegmentButton,
  Segmented,
  TextInput,
} from "../../components";
import { useAnimatedNumber } from "../../hooks/useAnimatedNumber";
import { useAsync } from "../../hooks/useAsync";
import { useDevice } from "../../hooks/useDevice";
import { useMonth } from "../../hooks/useMonth";
import type { Income } from "../../interfaces/finance";
import { listIncomes } from "../../services/incomeServices";
import { squircle } from "../../styles/squircle";
import {
  formatBRL,
  monthLabel,
  parseMoney,
  toNumber,
} from "../../utils/format";
import { loadAgenda, type AgendaEntry } from "../Agenda";

/* ---------- Cores das categorias (validadas para daltonismo) ---------- */

type Group = "expense" | "custom" | "debt" | "subscription";

const groups: Record<Group, { label: string; color: string; icon: React.ReactNode }> = {
  expense: { label: "Contas", color: "var(--badge-expense)", icon: <Receipt weight="fill" /> },
  custom: { label: "Simulados", color: "var(--badge-supply)", icon: <Lightning weight="fill" /> },
  debt: { label: "Dívidas", color: "var(--badge-debt)", icon: <HandCoins weight="fill" /> },
  subscription: { label: "Assinaturas", color: "var(--badge-subscription)", icon: <Repeat weight="fill" /> },
};
const groupOrder: Group[] = ["expense", "custom", "debt", "subscription"];
const FREE_COLOR = "var(--badge-income)";

/* ---------- Estado salvo por mês (só neste navegador) ---------- */

interface CustomItem {
  id: string;
  label: string;
  /** valor em reais ou porcentagem da base */
  amount: number;
  mode: "value" | "percent";
}

interface CalcState {
  custom: CustomItem[];
}

const emptyState: CalcState = { custom: [] };

const storageKey = (month: string) => `@Bills:calc:${month}`;

const readState = (month: string): CalcState => {
  try {
    const raw = localStorage.getItem(storageKey(month));
    return raw ? { custom: JSON.parse(raw).custom ?? [] } : emptyState;
  } catch {
    return emptyState;
  }
};

const writeState = (month: string, state: CalcState) => {
  try {
    localStorage.setItem(storageKey(month), JSON.stringify(state));
  } catch {
    /* sem armazenamento: segue só na memória */
  }
};

/* ---------- Visual ---------- */

const rowIn = keyframes`
  from { opacity: 0; transform: translateY(8px) scale(0.98); }
  to   { opacity: 1; transform: none; }
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 1rem;
  align-items: start;
`;

const Column = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1rem;
  min-width: 0;
`;

const Sticky = styled(Column)`
  position: sticky;
  top: calc(var(--page-head-h, 0px) + 1rem);
`;

const Rows = styled.ul`
  display: flex;
  flex-direction: column;
`;

const Row = styled.li<{ $off?: boolean; $i?: number }>`
  display: flex;
  align-items: center;
  gap: 0.7rem;
  padding: 0.55rem 0.4rem;
  border-radius: 12px;
  cursor: pointer;
  user-select: none;
  animation: ${rowIn} 0.45s ${({ theme }) => theme.motion.spring} both;
  animation-delay: ${({ $i = 0 }) => Math.min($i, 12) * 30}ms;
  transition:
    background 0.2s ease,
    opacity 0.3s ease;
  opacity: ${({ $off }) => ($off ? 0.5 : 1)};

  &:hover {
    background: ${({ theme }) => theme.colors.fill};
  }

  .name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-weight: ${({ theme }) => theme.fontWeights.medium};
    text-decoration: ${({ $off }) => ($off ? "line-through" : "none")};
    text-decoration-color: ${({ theme }) => theme.colors.text.muted};
  }

  .value {
    font-variant-numeric: tabular-nums;
    font-weight: ${({ theme }) => theme.fontWeights.semibold};
    white-space: nowrap;
  }
`;

const Tag = styled.span<{ $color: string }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  flex-shrink: 0;
  color: var(--ink-on-accent);
  font-size: 0.85rem;
  background: ${({ $color }) => $color};
`;

const AddForm = styled.form`
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr) auto;
  gap: 0.6rem;
  align-items: end;
`;

const RemoveButton = styled.button`
  width: 30px;
  height: 30px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: ${({ theme }) => theme.colors.text.muted};
  transition:
    background 0.2s ease,
    color 0.2s ease,
    transform 0.25s ${({ theme }) => theme.motion.spring};

  &:hover {
    background: ${({ theme }) => theme.colors.dangerLight};
    color: ${({ theme }) => theme.colors.danger};
    transform: rotate(-8deg);
  }
`;

/* Resultado */

const ResultCard = styled.section<{ $negative: boolean }>`
  position: relative;
  overflow: hidden;
  ${squircle(26)}
  padding: 1.3rem 1.3rem 1.2rem;
  color: var(--ink-on-accent);
  background: ${({ $negative }) =>
    $negative
      ? "var(--action-delete)"
      : "linear-gradient(180deg, var(--accent-fill-top) 0%, var(--accent-fill) 60%)"};
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.35),
    var(--accent-shadow);
  transition:
    background 0.5s ease,
    box-shadow 0.5s ease;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;

  &::before {
    content: "";
    position: absolute;
    inset: 0;
    background: linear-gradient(
      160deg,
      rgba(255, 255, 255, 0.3) 0%,
      rgba(255, 255, 255, 0) 45%
    );
    pointer-events: none;
  }

  small {
    font-size: 0.8rem;
    font-weight: ${({ theme }) => theme.fontWeights.semibold};
    opacity: 0.9;
  }

  .big {
    font-family: ${({ theme }) => theme.fonts.serif};
    font-weight: 400;
    font-size: clamp(2rem, 1.2rem + 4vw, 2.75rem);
    letter-spacing: -0.02em;
    line-height: 1.05;
    white-space: nowrap;
  }

  .sub {
    font-size: 0.85rem;
    opacity: 0.92;
    font-variant-numeric: tabular-nums;
  }
`;

const Bar = styled.div`
  display: flex;
  gap: 2px;
  height: 14px;
  border-radius: 9999px;
  overflow: hidden;
  background: ${({ theme }) => theme.colors.fill};
`;

const Segment = styled.span<{ $color: string; $pct: number; $free?: boolean }>`
  width: ${({ $pct }) => $pct}%;
  background: ${({ $color }) => $color};
  transition: width 0.7s ${({ theme }) => theme.motion.spring};
  ${({ $free, $color }) =>
    $free &&
    css`
      background: repeating-linear-gradient(
        135deg,
        ${$color} 0 4px,
        ${$color}99 4px 8px
      );
    `}
`;

const Legend = styled.ul`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.45rem 1rem;
  font-size: ${({ theme }) => theme.fontSizes.sm};

  li {
    display: flex;
    align-items: center;
    gap: 0.45rem;
    min-width: 0;
  }

  i {
    width: 10px;
    height: 10px;
    border-radius: 3px;
    flex-shrink: 0;
  }

  b {
    margin-left: auto;
    font-variant-numeric: tabular-nums;
    font-weight: ${({ theme }) => theme.fontWeights.semibold};
  }
`;

const TapeCard = styled(Card)`
  max-height: calc(100dvh - var(--page-head-h, 0px) - 9rem);
  min-height: 320px;
  overflow: hidden;
  gap: 0;

  > h2,
  > div:first-child {
    flex-shrink: 0;
  }
`;

const tapeColumns = css`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 7.5rem 7.5rem;
  column-gap: 1rem;
  align-items: baseline;
  padding: 10px 10px;
`;

const TapeHead = styled.div`
  ${tapeColumns}
  flex-shrink: 0;
  padding-block: 12px 8px;
  border-bottom: 1px solid ${({ theme }) => theme.colors.separator};
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: ${({ theme }) => theme.ink.tertiary};

  span + span {
    text-align: right;
  }
`;

const Tape = styled.ol`
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  margin-right: calc(-1 * var(--card-pad));
  padding: 4px calc(var(--card-pad) - 4px) 4px 0;
  font-size: ${({ theme }) => theme.fontSizes.sm};
  font-variant-numeric: tabular-nums;
`;

const TapeLine = styled.li<{ $kind: "plus" | "minus" }>`
  ${tapeColumns}
  border-radius: 10px;
  animation: ${rowIn} 0.4s ${({ theme }) => theme.motion.spring} both;
  transition: background-color 0.15s ease;
  background: ${({ $kind, theme }) =>
    $kind === "plus" ? theme.semantic.positiveSoft : "transparent"};

  & + & {
    box-shadow: 0 -1px 0 ${({ theme }) => theme.colors.separator};
  }

  &:hover {
    background: ${({ $kind, theme }) =>
      $kind === "plus" ? theme.semantic.positiveSoft : theme.colors.fill};
  }

  &:hover,
  &:hover + & {
    box-shadow: none;
  }

  span:first-child {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: ${({ theme }) => theme.ink.primary};
    font-weight: ${({ $kind }) => ($kind === "plus" ? 600 : 400)};
  }

  .op {
    text-align: right;
    font-weight: 600;
    color: ${({ theme, $kind }) =>
      $kind === "plus" ? theme.semantic.positive : theme.ink.primary};
  }

  .run {
    text-align: right;
    color: ${({ theme }) => theme.ink.secondary};
  }
`;

const TapeFoot = styled.div<{ $negative: boolean }>`
  flex-shrink: 0;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
  padding: 14px 10px 0;
  border-top: 1px solid ${({ theme }) => theme.colors.separator};

  span {
    ${typography.subhead}
    color: ${({ theme }) => theme.ink.secondary};
  }

  strong {
    ${numeric}
    font-size: 1.375rem;
    font-weight: 600;
    letter-spacing: -0.02em;
    color: ${({ theme, $negative }) =>
      $negative ? theme.semantic.negative : theme.semantic.positive};
  }
`;

/* ---------- Tela ---------- */

/** A calculadora é só do desktop: no celular/tablet volta para o Início. */
const Calculator = () => {
  const { isDesktop } = useDevice();
  const { month } = useMonth();
  if (!isDesktop) return <Navigate to="/home" replace />;
  return <CalculatorScreen key={month} month={month} />;
};

const CalculatorScreen = ({ month }: { month: string }) => {
  const { data, loading, error, reload } = useAsync(
    async () => {
      const [incomes, agenda] = await Promise.all([
        listIncomes(month, "available"),
        loadAgenda(month),
      ]);
      return { incomes, agenda };
    },
    [month],
    "calculator",
  );
  const [state, setStateRaw] = useState<CalcState>(() => readState(month));
  const [draft, setDraft] = useState({
    label: "",
    amount: "",
    percent: "",
    mode: "value" as CustomItem["mode"],
  });

  const setState = (next: CalcState) => {
    setStateRaw(next);
    writeState(month, next);
  };

  // Entradas do mês (sem vales) e todos os gastos do mês, como se tudo fosse pago.
  const incomes: Income[] =
    data?.incomes.filter((i) => i.kind !== "voucher") ?? [];
  const agenda: AgendaEntry[] = data?.agenda ?? [];
  const base = incomes.reduce((acc, i) => acc + toNumber(i.amount), 0);

  const customValue = (c: CustomItem) =>
    c.mode === "percent" ? (base * c.amount) / 100 : c.amount;

  const deductions = [
    ...agenda.map((e) => ({
      id: e.id,
      label: e.title,
      value: e.amount,
      group: e.kind as Group,
    })),
    ...state.custom.map((c) => ({
      id: c.id,
      label: c.mode === "percent" ? `${c.label} (${c.amount}%)` : c.label,
      value: customValue(c),
      group: "custom" as Group,
    })),
  ];
  const totalOut = deductions.reduce((acc, d) => acc + d.value, 0);
  const free = base - totalOut;
  const byGroup = groupOrder.map((g) => ({
    group: g,
    value: deductions.filter((d) => d.group === g).reduce((a, d) => a + d.value, 0),
  }));
  const scale = Math.max(base, totalOut, 1);
  const committed = base > 0 ? Math.round((totalOut / base) * 100) : 0;

  const animatedFree = useAnimatedNumber(free);
  const animatedBase = useAnimatedNumber(base);
  const animatedOut = useAnimatedNumber(totalOut);

  const addCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const amount =
      draft.mode === "percent"
        ? Number(draft.percent.replace(",", "."))
        : parseMoney(draft.amount);
    if (!draft.label.trim() || !amount || amount < 0) return;
    setState({
      ...state,
      custom: [
        ...state.custom,
        {
          id: `${Date.now()}`,
          label: draft.label.trim(),
          amount,
          mode: draft.mode,
        },
      ],
    });
    setDraft({ ...draft, label: "", amount: "", percent: "" });
  };

  // Fita da calculadora: entradas, cada dedução e o saldo corrido.
  let running = base;
  const tape = deductions.map((d) => {
    running -= d.value;
    return { ...d, running };
  });

  return (
    <AppLayout
      title="Calculadora de gastos"
      subtitle={`Entradas de ${monthLabel(month)} menos todas as contas, dívidas e assinaturas do mês, como se tudo fosse pago. Simule outros gastos para ver quanto sobra.`}
      onRefresh={reload}
      action={
        <PillButton
          type="button"
          $variant="ghost"
          $small
          onClick={() => setState(emptyState)}
        >
          <ArrowCounterClockwise weight="bold" /> Recomeçar
        </PillButton>
      }
    >
      {error && <ErrorBanner>{error}</ErrorBanner>}
      {loading && !data ? (
        <Loading />
      ) : (
        <Grid>

          <Column>
            <ResultCard $negative={free < 0}>
              <small>{free < 0 ? "Faltam" : "Sobram"}</small>
              <span className="big">{formatBRL(Math.abs(animatedFree))}</span>
              <span className="sub">
                {formatBRL(animatedBase)} de entradas − {formatBRL(animatedOut)}{" "}
                de gastos · {committed}% comprometido
              </span>
            </ResultCard>

            <Card>
              <CardTitle>
                Para onde vai o dinheiro
              </CardTitle>
              <Bar role="img" aria-label="Divisão das entradas entre gastos e sobra">
                {byGroup.map(
                  (g) =>
                    g.value > 0 && (
                      <Segment
                        key={g.group}
                        $color={groups[g.group].color}
                        $pct={(g.value / scale) * 100}
                        title={`${groups[g.group].label}: ${formatBRL(g.value)}`}
                      />
                    ),
                )}
                {free > 0 && (
                  <Segment
                    $color={FREE_COLOR}
                    $pct={(free / scale) * 100}
                    $free
                    title={`Sobra: ${formatBRL(free)}`}
                  />
                )}
              </Bar>
              <Legend>
                {byGroup.map((g) => (
                  <li key={g.group}>
                    <i style={{ background: groups[g.group].color }} />
                    {groups[g.group].label}
                    <b>{formatBRL(g.value)}</b>
                  </li>
                ))}
                <li>
                  <i style={{ background: FREE_COLOR }} />
                  Sobra
                  <b>{formatBRL(Math.max(free, 0))}</b>
                </li>
              </Legend>
            </Card>

            <Card>
              <CardTitle>
                Simular um gasto
              </CardTitle>
              <Segmented>
                <SegmentButton
                  type="button"
                  $active={draft.mode === "value"}
                  onClick={() => setDraft({ ...draft, mode: "value" })}
                >
                  Valor
                </SegmentButton>
                <SegmentButton
                  type="button"
                  $active={draft.mode === "percent"}
                  onClick={() => setDraft({ ...draft, mode: "percent" })}
                >
                  % das entradas
                </SegmentButton>
              </Segmented>
              <AddForm onSubmit={addCustom}>
                <Field>
                  Descrição
                  <TextInput
                    placeholder="Ex.: Viagem, mercado, poupança"
                    value={draft.label}
                    onChange={(e) => setDraft({ ...draft, label: e.target.value })}
                  />
                </Field>
                <Field>
                  {draft.mode === "value" ? "Valor" : "Porcentagem"}
                  {draft.mode === "value" ? (
                    <MoneyInput
                      value={draft.amount}
                      onChange={(amount) => setDraft({ ...draft, amount })}
                    />
                  ) : (
                    <TextInput
                      inputMode="decimal"
                      placeholder="10%"
                      value={draft.percent}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          percent: e.target.value.replace(/[^\d,.]/g, ""),
                        })
                      }
                    />
                  )}
                </Field>
                <PillButton type="submit" aria-label="Adicionar gasto">
                  <Plus weight="bold" />
                </PillButton>
              </AddForm>
              {state.custom.length > 0 && (
                <Rows>
                  {state.custom.map((c) => (
                    <Row key={c.id} style={{ cursor: "default" }}>
                      <Tag $color={groups.custom.color}>{groups.custom.icon}</Tag>
                      <span className="name">
                        {c.label}
                        {c.mode === "percent" ? ` · ${c.amount}%` : ""}
                      </span>
                      <span className="value">− {formatBRL(customValue(c))}</span>
                      <RemoveButton
                        type="button"
                        aria-label={`Remover ${c.label}`}
                        onClick={() =>
                          setState({
                            ...state,
                            custom: state.custom.filter((x) => x.id !== c.id),
                          })
                        }
                      >
                        <Trash weight="bold" />
                      </RemoveButton>
                    </Row>
                  ))}
                </Rows>
              )}
            </Card>
          </Column>
          <Sticky>
            <TapeCard>
              <CardTitle>Fita da conta</CardTitle>
              <TapeHead>
                <span>Lançamento</span>
                <span>Movimento</span>
                <span>Saldo</span>
              </TapeHead>
              <Tape>
                <TapeLine $kind="plus">
                  <span>Entradas</span>
                  <span className="op">+ {formatBRL(base)}</span>
                  <span className="run">{formatBRL(base)}</span>
                </TapeLine>
                {tape.map((t) => (
                  <TapeLine key={t.id} $kind="minus">
                    <span>{t.label}</span>
                    <span className="op">− {formatBRL(t.value)}</span>
                    <span className="run">{formatBRL(t.running)}</span>
                  </TapeLine>
                ))}
              </Tape>
              <TapeFoot $negative={free < 0}>
                <span>Saldo final · {free < 0 ? "faltam" : "sobram"}</span>
                <strong>{formatBRL(free)}</strong>
              </TapeFoot>
            </TapeCard>
          </Sticky>
        </Grid>
      )}
    </AppLayout>
  );
};

export default Calculator;
