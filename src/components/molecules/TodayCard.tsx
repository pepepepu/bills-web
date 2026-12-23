import styled from "styled-components";
import {
  CalendarStar,
  Check,
  CreditCard,
  HandCoins,
  Receipt,
  Repeat,
} from "@phosphor-icons/react";
import { squircle } from "../../styles/squircle";
import { numeric, typography } from "../../styles/typography";
import { pressable, surface } from "./ui";
import { useMoney } from "../../hooks/useMoney";

export type TodayKind = "expense" | "debt" | "subscription" | "card";

export interface TodayItem {
  id: string;
  kind: TodayKind;
  title: string;
  amount: number;
  /** Toque na linha (abrir, ir para a tela...). */
  onOpen?: () => void;
  /** Botão de marcar como pago direto do card. */
  onPay?: () => void;
  payLabel?: string;
}

const icons = {
  expense: Receipt,
  debt: HandCoins,
  subscription: Repeat,
  card: CreditCard,
};

const Box = styled.section`
  ${surface}
  ${squircle(22)}
  position: relative;
  overflow: hidden;
  padding: 0.9rem 1rem 0.4rem;

  &::before {
    content: "";
    position: absolute;
    left: 0;
    top: 0.9rem;
    bottom: 0.9rem;
    width: 3px;
    border-radius: 0 3px 3px 0;
    background: ${({ theme }) => theme.accent.base};
  }
`;

const Head = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 0.25rem;

  h2 {
    ${typography.headline}
    display: flex;
    align-items: center;
    gap: 0.45rem;
    color: ${({ theme }) => theme.ink.primary};

    svg {
      color: ${({ theme }) => theme.accent.base};
      font-size: 1.15rem;
    }
  }

  strong {
    ${numeric}
    font-family: ${({ theme }) => theme.fonts.serif};
    font-weight: 400;
    font-size: 1.25rem;
    letter-spacing: -0.015em;
  }
`;

const Items = styled.ul`
  display: flex;
  flex-direction: column;
`;

const Line = styled.li`
  display: flex;
  align-items: center;
  gap: 0.6rem;
  min-height: 48px;
  padding: 0.4rem 0;

  & + & {
    border-top: 1px solid ${({ theme }) => theme.colors.separator};
  }
`;

const Main = styled.button`
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 0.6rem;
  color: ${({ theme }) => theme.ink.primary};
  text-align: left;
  font-weight: 500;

  > svg {
    flex-shrink: 0;
    font-size: 1.15rem;
    color: ${({ theme }) => theme.ink.tertiary};
  }

  span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  b {
    ${numeric}
    margin-left: auto;
    font-weight: 600;
  }
`;

const Pay = styled.button`
  ${pressable}
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  min-height: 32px;
  padding: 0.3rem 0.7rem;
  border-radius: 9999px;
  font-size: 0.8125rem;
  font-weight: 600;
  color: ${({ theme }) => theme.accent.ink};
  background: ${({ theme }) => theme.accent.soft};
`;

/** Card destacado com o que vence hoje e ainda não foi pago. */
const TodayCard = ({ items }: { items: TodayItem[] }) => {
  const money = useMoney();
  if (items.length === 0) return null;
  const total = items.reduce((acc, i) => acc + i.amount, 0);
  return (
    <Box aria-label="Vence hoje">
      <Head>
        <h2>
          <CalendarStar weight="fill" /> Para hoje
        </h2>
        <strong>{money(total)}</strong>
      </Head>
      <Items>
        {items.map((item) => {
          const Icon = icons[item.kind];
          return (
            <Line key={`${item.kind}-${item.id}`}>
              <Main type="button" onClick={item.onOpen}>
                <Icon weight="fill" />
                <span>{item.title}</span>
                <b>{money(item.amount)}</b>
              </Main>
              {item.onPay && (
                <Pay type="button" onClick={item.onPay}>
                  <Check weight="bold" /> {item.payLabel ?? "Paguei"}
                </Pay>
              )}
            </Line>
          );
        })}
      </Items>
    </Box>
  );
};

export default TodayCard;
