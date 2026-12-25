import styled from "styled-components";
import { CalendarCheck } from "@phosphor-icons/react";
import {
  Card,
  DatePicker,
  Disclosure,
  List,
  ListItem,
  PillButton,
} from "../../components";
import { useMoney } from "../../hooks/useMoney";
import type { Spending, SpendingUpdate } from "../../interfaces/spending";
import { media } from "../../styles/medias";
import { numeric, typography } from "../../styles/typography";
import { joinMeta, shortDate } from "../../utils/format";

const Title = styled.span`
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-weight: 600;

  svg {
    flex-shrink: 0;
    font-size: 1.25rem;
    color: ${({ theme }) => theme.semantic.warning};
  }
`;

const Item = styled(ListItem)`
  flex-direction: column;
  align-items: stretch;
  gap: 0.6rem;

  ${media.tabletAndUp} {
    flex-direction: row;
    align-items: center;
  }
`;

const Info = styled.div`
  flex: 1;
  min-width: 0;
  font-weight: 500;
  overflow-wrap: anywhere;

  small {
    ${typography.footnote}
    ${numeric}
    display: block;
    font-weight: 400;
    color: ${({ theme }) => theme.ink.secondary};
  }
`;

const Actions = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 0.6rem;

  ${media.tabletAndUp} {
    width: 21rem;
  }
`;

interface DateReviewProps {
  items: Spending[];
  busy: boolean;
  onResolve: (spending: Spending, data: SpendingUpdate) => void;
}

const DateReview = ({ items, busy, onResolve }: DateReviewProps) => {
  const money = useMoney();
  return (
    <Card>
      <Disclosure
        title={
          <Title>
            <CalendarCheck weight="fill" aria-hidden />
            {items.length === 1
              ? "1 data para conferir"
              : `${items.length} datas para conferir`}
          </Title>
        }
      >
        <List>
          {items.map((s) => (
            <Item key={s.id}>
              <Info>
                {s.description}
                <small>
                  {joinMeta(money(s.amount ?? 0), s.creditCard && "Cartão")}
                </small>
              </Info>
              <Actions>
                <DatePicker
                  aria-label={`Data de ${s.description}`}
                  title="Quando foi?"
                  value={s.spentAt ?? ""}
                  minDate="2000-01-01"
                  maxDate="2099-12-31"
                  disabled={busy}
                  onChange={(spentAt) =>
                    onResolve(
                      s,
                      spentAt === s.spentAt
                        ? { confirmDate: true }
                        : { spentAt },
                    )
                  }
                />
                <PillButton
                  type="button"
                  $small
                  $variant="outline"
                  disabled={busy || !s.spentAt}
                  aria-label={`Confirmar ${shortDate(s.spentAt)} para ${s.description}`}
                  onClick={() => onResolve(s, { confirmDate: true })}
                >
                  Confirmar
                </PillButton>
              </Actions>
            </Item>
          ))}
        </List>
      </Disclosure>
    </Card>
  );
};

export default DateReview;
