import styled from "styled-components";
import {
  ArrowCircleDown,
  CalendarDots,
  ForkKnife,
  HandCoins,
  Receipt,
  ShoppingBag,
  UsersThree,
  Wallet,
} from "@phosphor-icons/react";
import { IconTile } from "../uiStyles";
import { squircle } from "../../../styles/squircle";
import { numeric, typography } from "../../../styles/typography";

const Stage = styled.div`
  width: 100%;
  max-width: 300px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  pointer-events: none;
  user-select: none;
  -webkit-user-select: none;
`;

const Panel = styled.div`
  ${squircle(22)}
  background: ${({ theme }) => theme.bg.grouped};
  border: 1px solid var(--card-border);
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 14px;
`;

const Label = styled.span`
  ${typography.footnote}
  color: ${({ theme }) => theme.ink.secondary};
`;

const Big = styled.span`
  ${typography.title2}
  ${numeric}
  font-size: 1.75rem;
  line-height: 1.1;
  color: ${({ theme }) => theme.ink.primary};
`;

const Stack = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
`;

const Line = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  padding-top: 10px;
  border-top: 1px solid ${({ theme }) => theme.colors.separator};

  &:first-child {
    padding-top: 0;
    border-top: none;
  }
`;

const LineLabel = styled.span`
  flex: 1;
  min-width: 0;
  font-size: 0.9375rem;
  font-weight: 500;
  color: ${({ theme }) => theme.ink.primary};
`;

const LineValue = styled.span`
  ${numeric}
  font-size: 0.9375rem;
  font-weight: 600;
  color: ${({ theme }) => theme.ink.primary};
`;

const Lines = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

export const MonthVisual = () => (
  <Stage aria-hidden>
    <Panel>
      <Stack>
        <Label>Restante do mês</Label>
        <Big>R$ 1.240,00</Big>
      </Stack>
      <Lines>
        <Line>
          <IconTile $tone="success" $size={30}>
            <ArrowCircleDown weight="fill" />
          </IconTile>
          <LineLabel>Entradas</LineLabel>
          <LineValue>R$ 4.800,00</LineValue>
        </Line>
        <Line>
          <IconTile $tone="info" $size={30}>
            <Receipt weight="fill" />
          </IconTile>
          <LineLabel>Falta pagar</LineLabel>
          <LineValue>R$ 2.150,00</LineValue>
        </Line>
        <Line>
          <IconTile $tone="warning" $size={30}>
            <ShoppingBag weight="fill" />
          </IconTile>
          <LineLabel>Gastos</LineLabel>
          <LineValue>R$ 1.410,00</LineValue>
        </Line>
      </Lines>
    </Panel>
  </Stage>
);

const Pill = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 18px 10px 10px;
  border-radius: 9999px;
  background: ${({ theme }) => theme.bg.grouped};
  border: 1px solid var(--card-border);
`;

const PillText = styled.div`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
`;

const PillValue = styled.span`
  ${numeric}
  font-size: 1.125rem;
  font-weight: 600;
  color: ${({ theme }) => theme.ink.primary};
`;

const Tag = styled.span<{ $tone: "positive" | "warning" }>`
  font-size: 0.75rem;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: 9999px;
  background: ${({ theme, $tone }) =>
    $tone === "positive" ? theme.semantic.positiveSoft : theme.semantic.warningSoft};
  color: ${({ theme, $tone }) =>
    $tone === "positive" ? theme.semantic.positive : theme.semantic.warning};
`;

const Divider = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 18px;
  color: ${({ theme }) => theme.ink.tertiary};
  ${typography.caption}

  &::before,
  &::after {
    content: "";
    flex: 1;
    height: 1px;
    background: ${({ theme }) => theme.colors.separator};
  }
`;

export const VoucherVisual = () => (
  <Stage aria-hidden>
    <Pill>
      <IconTile $tone="success" $size={40}>
        <Wallet weight="fill" />
      </IconTile>
      <PillText>
        <Label>Saldo em dinheiro</Label>
        <PillValue>R$ 1.240,00</PillValue>
      </PillText>
      <Tag $tone="positive">Contas</Tag>
    </Pill>
    <Divider>separados</Divider>
    <Pill>
      <IconTile $tone="warning" $size={40}>
        <ForkKnife weight="fill" />
      </IconTile>
      <PillText>
        <Label>Saldo em vale</Label>
        <PillValue>R$ 620,00</PillValue>
      </PillText>
      <Tag $tone="warning">Mercado</Tag>
    </Pill>
  </Stage>
);

const Plastic = styled.div`
  position: relative;
  width: 100%;
  aspect-ratio: 1.586;
  border-radius: 20px;
  overflow: hidden;
  background: ${({ theme }) => theme.accent.fill};
  color: ${({ theme }) => theme.ink.onAccent};
  padding: 18px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
`;

const Orb = styled.span`
  position: absolute;
  right: -28%;
  top: -36%;
  width: 82%;
  aspect-ratio: 1;
  border-radius: 9999px;
  background: ${({ theme }) => theme.accent.base};
`;

const Band = styled.span`
  position: absolute;
  left: -10%;
  bottom: -46%;
  width: 70%;
  aspect-ratio: 1;
  border-radius: 9999px;
  background: ${({ theme }) => theme.accent.fillHover};
`;

const PlasticTop = styled.div`
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-weight: 600;
  font-size: 0.9375rem;
`;

const Chip = styled.span`
  width: 34px;
  height: 26px;
  border-radius: 7px;
  border: 1.5px solid currentColor;
  opacity: 0.85;
`;

const PlasticBottom = styled.div`
  position: relative;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
`;

const PlasticLabel = styled.span`
  display: block;
  font-size: 0.75rem;
  font-weight: 500;
  opacity: 0.85;
`;

const PlasticValue = styled.span`
  ${numeric}
  display: block;
  font-size: 1.125rem;
  font-weight: 600;
`;

const LimitRow = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 14px 18px;
  ${squircle(18)}
  background: ${({ theme }) => theme.bg.grouped};
  border: 1px solid var(--card-border);
`;

const LimitHead = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
`;

const Track = styled.span`
  height: 6px;
  border-radius: 9999px;
  background: ${({ theme }) => theme.colors.fillStrong};
  overflow: hidden;
`;

const Fill = styled.span<{ $value: number }>`
  display: block;
  height: 100%;
  width: ${({ $value }) => $value}%;
  border-radius: 9999px;
  background: ${({ theme }) => theme.accent.fill};
`;

export const CardVisual = () => (
  <Stage aria-hidden>
    <Plastic>
      <Orb />
      <Band />
      <PlasticTop>
        <span>Seu banco</span>
        <Chip />
      </PlasticTop>
      <PlasticBottom>
        <div>
          <PlasticLabel>Limite</PlasticLabel>
          <PlasticValue>R$ 3.000,00</PlasticValue>
        </div>
        <div>
          <PlasticLabel>Vence</PlasticLabel>
          <PlasticValue>dia 10</PlasticValue>
        </div>
      </PlasticBottom>
    </Plastic>
    <LimitRow>
      <LimitHead>
        <Label>Limite disponível</Label>
        <LineValue>R$ 2.450,00</LineValue>
      </LimitHead>
      <Track>
        <Fill $value={82} />
      </Track>
    </LimitRow>
  </Stage>
);

const CalHead = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const CalTitle = styled.span`
  ${typography.headline}
  font-size: 1rem;
  flex: 1;
  color: ${({ theme }) => theme.ink.primary};
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 4px;
`;

const Day = styled.span<{ $mark?: "due" | "dot" }>`
  ${numeric}
  position: relative;
  height: 30px;
  display: grid;
  place-items: center;
  border-radius: 9999px;
  font-size: 0.8125rem;
  font-weight: ${({ $mark }) => ($mark === "due" ? 600 : 500)};
  color: ${({ theme, $mark }) => ($mark === "due" ? theme.ink.onAccent : theme.ink.secondary)};
  background: ${({ theme, $mark }) => ($mark === "due" ? theme.accent.fill : "transparent")};

  &::after {
    content: "";
    display: ${({ $mark }) => ($mark === "dot" ? "block" : "none")};
    position: absolute;
    bottom: 2px;
    width: 4px;
    height: 4px;
    border-radius: 9999px;
    background: ${({ theme }) => theme.category.debt};
  }
`;

const Split = styled.div`
  display: flex;
  height: 8px;
  gap: 3px;
`;

const Part = styled.span<{ $share: number; $tone: "info" | "purple" }>`
  flex: ${({ $share }) => $share};
  border-radius: 9999px;
  background: ${({ theme, $tone }) =>
    $tone === "info" ? theme.category.expense : theme.category.receivable};
`;

const Legend = styled.div`
  display: flex;
  justify-content: space-between;
  gap: 8px;
`;

const LegendItem = styled.span`
  ${numeric}
  font-size: 0.8125rem;
  font-weight: 500;
  color: ${({ theme }) => theme.ink.secondary};
`;

const DAYS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21];
const MARKS: Record<number, "due" | "dot"> = { 10: "due", 15: "dot", 20: "dot" };

export const AgendaVisual = () => (
  <Stage aria-hidden>
    <Panel>
      <CalHead>
        <IconTile $tone="primary" $size={28}>
          <CalendarDots weight="fill" />
        </IconTile>
        <CalTitle>Dezembro</CalTitle>
        <IconTile $tone="danger" $size={28}>
          <HandCoins weight="fill" />
        </IconTile>
      </CalHead>
      <Grid>
        {DAYS.map((d) => (
          <Day key={d} $mark={MARKS[d]}>
            {d}
          </Day>
        ))}
      </Grid>
    </Panel>
    <Panel>
      <CalHead>
        <IconTile $tone="purple" $size={28}>
          <UsersThree weight="fill" />
        </IconTile>
        <CalTitle>Contas da casa</CalTitle>
        <LineValue>R$ 1.800,00</LineValue>
      </CalHead>
      <Split>
        <Part $share={58} $tone="info" />
        <Part $share={42} $tone="purple" />
      </Split>
      <Legend>
        <LegendItem>Você · 58%</LegendItem>
        <LegendItem>Outra pessoa · 42%</LegendItem>
      </Legend>
    </Panel>
  </Stage>
);
