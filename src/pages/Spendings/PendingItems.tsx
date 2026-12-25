import { useState } from "react";
import styled from "styled-components";
import {
  Card,
  Disclosure,
  ItemMain,
  ItemMeta,
  ItemTitle,
  List,
  ListItem,
  PillButton,
} from "../../components";
import { useMoney } from "../../hooks/useMoney";
import type { Spending } from "../../interfaces/spending";
import { joinMeta, shortMonthLabel } from "../../utils/format";

const Title = styled.span`
  font-weight: 500;
  color: ${({ theme }) => theme.ink.secondary};
`;

const Item = styled(ListItem)`
  flex-wrap: wrap;
  gap: 0.5rem 0.75rem;

  > :first-child {
    flex: 1 1 11rem;
  }
`;

const Actions = styled.div`
  display: flex;
  gap: 0.5rem;
`;

interface PendingItemsProps {
  items: Spending[];
  busy: boolean;
  onRegister: (item: Spending) => void;
  onDelete: (item: Spending) => void;
}

const PendingItems = ({
  items,
  busy,
  onRegister,
  onDelete,
}: PendingItemsProps) => {
  const money = useMoney();
  const [confirming, setConfirming] = useState<string | null>(null);

  return (
    <Card>
      <Disclosure
        title={<Title>Itens antigos não comprados ({items.length})</Title>}
      >
        <List>
          {items.map((item) => (
            <Item key={item.id}>
              <ItemMain as="div">
                <ItemTitle>{item.description}</ItemTitle>
                <ItemMeta>
                  <span>
                    {joinMeta(
                      shortMonthLabel(item.billingMonth),
                      item.suggestedAmount
                        ? `previsto ${money(item.suggestedAmount)}`
                        : "",
                    )}
                  </span>
                </ItemMeta>
              </ItemMain>
              <Actions>
                {confirming === item.id ? (
                  <>
                    <PillButton
                      type="button"
                      $small
                      $variant="ghost"
                      disabled={busy}
                      onClick={() => setConfirming(null)}
                    >
                      Cancelar
                    </PillButton>
                    <PillButton
                      type="button"
                      $small
                      $variant="danger"
                      disabled={busy}
                      onClick={() => onDelete(item)}
                    >
                      Confirmar exclusão
                    </PillButton>
                  </>
                ) : (
                  <>
                    <PillButton
                      type="button"
                      $small
                      $variant="outline"
                      disabled={busy}
                      onClick={() => onRegister(item)}
                    >
                      Registrar
                    </PillButton>
                    <PillButton
                      type="button"
                      $small
                      $variant="danger"
                      disabled={busy}
                      onClick={() => setConfirming(item.id)}
                    >
                      Excluir
                    </PillButton>
                  </>
                )}
              </Actions>
            </Item>
          ))}
        </List>
      </Disclosure>
    </Card>
  );
};

export default PendingItems;
