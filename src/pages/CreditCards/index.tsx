import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import styled from "styled-components";
import {
  CreditCard as CreditCardIcon,
  Gauge,
  HandCoins,
  Money,
  PencilSimple,
  Plus,
  Receipt,
  Repeat,
  ShoppingCart,
  Trash,
  Wallet,
  WarningCircle,
} from "@phosphor-icons/react";
import {
  AppLayout,
  Amount,
  Badge,
  Card,
  CardSkeleton,
  CardTitle,
  CreditCardSheet,
  EmptyState,
  ErrorBanner,
  GroupLabel,
  GroupedList,
  IconTile,
  ItemMain,
  ItemMeta,
  ItemTitle,
  List,
  ListItem,
  Metric,
  MetricRow,
  PayCreditCardSheet,
  PillButton,
  Stat,
  SwipeRow,
  TotalsGrid,
  TotalsSkeleton,
} from "../../components";
import { getBank } from "../../config/banks";
import CardCarousel from "./CardCarousel";
import { useAsync } from "../../hooks/useAsync";
import { useCreateParam } from "../../hooks/useCreateParam";
import { useMonth } from "../../hooks/useMonth";
import { useSheetState } from "../../hooks/useSheetState";
import { useToast } from "../../hooks/useToast";
import type { CreditCard } from "../../interfaces/creditCard";
import {
  deleteCreditCardPayment,
  listCreditCards,
  loadCreditCardsSummary,
} from "../../services/creditCards";
import { media } from "../../styles/medias";
import { typography } from "../../styles/typography";
import {
  debtInstallment,
  formatDate,
  joinMeta,
  monthLabel,
  shortDate,
} from "../../utils/format";
import { useMoney } from "../../hooks/useMoney";

const Detail = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1.75rem;

  ${media.desktop} {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    align-items: start;
  }
`;

const Column = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1.75rem;
  min-width: 0;
`;

const Section = styled.section`
  display: flex;
  flex-direction: column;
  min-width: 0;
`;

const Actions = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
`;

const SecondaryActions = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.6rem;
`;

const Alert = styled.div`
  ${typography.footnote}
  display: flex;
  align-items: center;
  gap: 0.4rem;
  color: ${({ theme }) => theme.semantic.negative};
  font-weight: 500;

  svg {
    flex-shrink: 0;
    font-size: 1rem;
  }
`;

const Empty = styled.p`
  ${typography.subhead}
  padding: 14px 0;
  color: ${({ theme }) => theme.ink.secondary};
`;

type SheetState = { card: CreditCard | null; confirm?: boolean };

const CreditCards = () => {
  const { month } = useMonth();
  const toast = useToast();
  const money = useMoney();
  const [params, setParams] = useSearchParams();
  const { data, setData, loading, error, reload } = useAsync(
    async () => {
      const [cards, summary] = await Promise.all([
        listCreditCards(month),
        loadCreditCardsSummary(month),
      ]);
      return { cards, summary };
    },
    [month],
    "credit-cards-page",
  );
  const [sheet, setSheet, sheetClosing] = useSheetState<SheetState>();
  const [paying, setPaying, payClosing] = useSheetState<CreditCard>();
  const [picked, setPicked] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useCreateParam(() => setSheet({ card: null }));

  const cards = data?.cards ?? [];
  const summary = data?.summary ?? null;
  const fromParam = params.get("cartao");
  const selectedId =
    [picked, fromParam].find((id) => id && cards.some((c) => c.id === id)) ??
    cards[0]?.id ??
    null;
  const selected = cards.find((c) => c.id === selectedId) ?? null;

  const totals = summary ?? {
    totalCreditAvailable: cards.reduce((a, c) => a + c.availableLimit, 0),
    totalCreditUsed: cards.reduce((a, c) => a + c.usedLimit, 0),
    totalMonthlyInvoice: cards.reduce((a, c) => a + c.monthlyInvoice, 0),
    totalMonthlyRemaining: cards.reduce((a, c) => a + c.monthlyRemaining, 0),
  };

  const select = (id: string) => {
    setPicked(id);
    if (fromParam) setParams({}, { replace: true });
  };

  const replaceCard = (card: CreditCard) => {
    if (data) {
      setData({
        ...data,
        cards: data.cards.some((c) => c.id === card.id)
          ? data.cards.map((c) => (c.id === card.id ? card : c))
          : [...data.cards, card],
      });
    }
  };

  const afterSave = async (card: CreditCard) => {
    replaceCard(card);
    setPicked(card.id);
    setSheet(null);
    await reload();
  };

  const afterDelete = async (id: string) => {
    if (data) setData({ ...data, cards: data.cards.filter((c) => c.id !== id) });
    setPicked(null);
    setSheet(null);
    await reload();
  };

  const afterPay = async (card: CreditCard) => {
    replaceCard(card);
    setPaying(null);
    await reload();
  };

  const refund = async (card: CreditCard, paymentId: string) => {
    setBusy(true);
    try {
      const result = await deleteCreditCardPayment(card.id, paymentId);
      replaceCard(result.card);
      toast.success("Pagamento estornado");
      await reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro inesperado.");
    } finally {
      setBusy(false);
    }
  };

  const invoiceItems = selected
    ? [
        ...selected.items.expenses.map((e) => ({
          id: `e-${e.id}`,
          icon: <Receipt weight="fill" />,
          tone: "info" as const,
          title: e.title,
          meta: joinMeta("Conta", e.dueDate && `Vence ${shortDate(e.dueDate)}`, e.isShared && "Da casa"),
          amount: e.amount,
        })),
        ...selected.items.debts.map((d) => {
          const inst = debtInstallment(d);
          return {
            id: `d-${d.id}`,
            icon: <HandCoins weight="fill" />,
            tone: "danger" as const,
            title: inst.name,
            meta: joinMeta("Dívida", !!inst.current && `${inst.current}/${inst.total}`),
            amount: d.amount,
          };
        }),
        ...selected.items.subscriptions.map((s) => ({
          id: `s-${s.id}`,
          icon: <Repeat weight="fill" />,
          tone: "teal" as const,
          title: s.title,
          meta: joinMeta("Assinatura", `Dia ${s.billingDay}`, s.type === "family" && "Família"),
          amount: s.amount,
        })),
        ...(selected.items.supplies ?? []).map((s) => ({
          id: `c-${s.id}`,
          icon: <ShoppingCart weight="fill" />,
          tone: "warning" as const,
          title: s.title,
          meta: joinMeta("Compra", s.category),
          amount: s.amount,
        })),
      ]
    : [];

  return (
    <AppLayout
      title="Cartões"
      onRefresh={reload}
      action={
        <PillButton $small onClick={() => setSheet({ card: null })}>
          <Plus weight="bold" /> Novo cartão
        </PillButton>
      }
    >
      {error && <ErrorBanner>{error}</ErrorBanner>}

      {loading && !data ? (
        <>
          <TotalsSkeleton count={3} />
          <CardSkeleton rows={3} />
        </>
      ) : cards.length === 0 ? (
        <Card>
          <EmptyState
            icon={<CreditCardIcon />}
            title="Nenhum cartão cadastrado"
            action={
              <PillButton $small onClick={() => setSheet({ card: null })}>
                <Plus weight="bold" /> Novo cartão
              </PillButton>
            }
          >
            Cadastre seus cartões para acompanhar limite, fatura e o que já foi
            pago, sem contar nada duas vezes.
          </EmptyState>
        </Card>
      ) : (
        <>
          <TotalsGrid>
            <Stat $highlight>
              <small>
                <Wallet weight="fill" /> Limite disponível
              </small>
              <strong>{money(totals.totalCreditAvailable)}</strong>
            </Stat>
            <Stat>
              <small>
                <Gauge weight="fill" /> Limite utilizado
              </small>
              <strong>{money(totals.totalCreditUsed)}</strong>
            </Stat>
            <Stat>
              <small>
                <Receipt weight="fill" /> Fatura do mês
              </small>
              <strong>{money(totals.totalMonthlyInvoice)}</strong>
            </Stat>
            {totals.totalMonthlyRemaining > 0 && (
              <Stat>
                <small>
                  <Money weight="fill" /> Falta pagar
                </small>
                <strong>{money(totals.totalMonthlyRemaining)}</strong>
              </Stat>
            )}
          </TotalsGrid>

          <CardCarousel cards={cards} selectedId={selectedId} onSelect={select} />

          {selected && (
            <Detail key={selected.id}>
              <Column>
                <Card>
                  <CardTitle
                    subtitle={`Vence ${formatDate(selected.dueDate)} · fecha dia ${selected.closingDay}`}
                  >
                    Fatura de {monthLabel(month)} · {getBank(selected.bank).name}
                  </CardTitle>
                  <MetricRow>
                    <Metric label="Fatura" value={money(selected.monthlyInvoice)} />
                    <Metric label="Pago" value={money(selected.monthlyPaid)} tone="success" />
                    <Metric
                      label="Falta pagar"
                      value={money(selected.monthlyRemaining)}
                      tone={selected.monthlyRemaining > 0 ? "warning" : undefined}
                    />
                  </MetricRow>
                  {selected.overLimit > 0 && (
                    <Alert>
                      <WarningCircle weight="fill" />
                      {money(selected.overLimit)} acima do limite
                    </Alert>
                  )}
                  <Actions>
                    <PillButton type="button" $full onClick={() => setPaying(selected)}>
                      <Money weight="bold" /> Pagar fatura / Abater valor
                    </PillButton>
                    <SecondaryActions>
                      <PillButton
                        type="button"
                        $variant="ghost"
                        $full
                        onClick={() => setSheet({ card: selected })}
                      >
                        <PencilSimple weight="bold" /> Editar
                      </PillButton>
                      <PillButton
                        type="button"
                        $variant="danger"
                        $full
                        onClick={() => setSheet({ card: selected, confirm: true })}
                      >
                        <Trash weight="bold" /> Excluir
                      </PillButton>
                    </SecondaryActions>
                  </Actions>
                </Card>

                <Section>
                  <GroupLabel>Pagamentos no mês</GroupLabel>
                  <Card>
                    {selected.payments.length === 0 ? (
                      <Empty>Nenhum pagamento registrado neste mês.</Empty>
                    ) : (
                      <List>
                        {selected.payments.map((p) => (
                          <SwipeRow
                            key={p.id}
                            disabled={busy}
                            deleteLabel="Estornar"
                            onDelete={() => refund(selected, p.id)}
                          >
                            <IconTile $tone="success" $size={30}>
                              <Money weight="fill" />
                            </IconTile>
                            <ItemMain as="div">
                              <ItemTitle>{formatDate(p.paidAt ?? p.createdAt)}</ItemTitle>
                              {p.note && (
                                <ItemMeta>
                                  <span>{p.note}</span>
                                </ItemMeta>
                              )}
                            </ItemMain>
                            <Amount $tone="success">{money(p.amount)}</Amount>
                          </SwipeRow>
                        ))}
                      </List>
                    )}
                  </Card>
                </Section>
              </Column>

              <Column>
                <Section>
                  <GroupLabel>
                    Itens na fatura do mês
                    {invoiceItems.length > 0 && (
                      <Badge $tone="neutral">{invoiceItems.length}</Badge>
                    )}
                  </GroupLabel>
                  {invoiceItems.length === 0 ? (
                    <Card>
                      <Empty>
                        Vincule contas, dívidas e assinaturas a este cartão para
                        vê-las aqui.
                      </Empty>
                    </Card>
                  ) : (
                    <GroupedList>
                      {invoiceItems.map((item) => (
                        <ListItem key={item.id}>
                          <IconTile $tone={item.tone} $size={30}>
                            {item.icon}
                          </IconTile>
                          <ItemMain as="div">
                            <ItemTitle>{item.title}</ItemTitle>
                            <ItemMeta>
                              <span>{item.meta}</span>
                            </ItemMeta>
                          </ItemMain>
                          <Amount>{money(item.amount)}</Amount>
                        </ListItem>
                      ))}
                    </GroupedList>
                  )}
                </Section>

                {!!selected.nextInvoiceSupplies?.length && (
                  <Section>
                    <GroupLabel>
                      Na próxima fatura
                      <Badge $tone="neutral">{selected.nextInvoiceSupplies.length}</Badge>
                    </GroupLabel>
                    <GroupedList>
                      {selected.nextInvoiceSupplies.map((s) => (
                        <ListItem key={s.id}>
                          <IconTile $tone="warning" $size={30}>
                            <ShoppingCart weight="fill" />
                          </IconTile>
                          <ItemMain as="div">
                            <ItemTitle>{s.title}</ItemTitle>
                            <ItemMeta>
                              <span>{joinMeta("Compra", s.category)}</span>
                            </ItemMeta>
                          </ItemMain>
                          <Amount>{money(s.amount)}</Amount>
                        </ListItem>
                      ))}
                    </GroupedList>
                  </Section>
                )}
              </Column>
            </Detail>
          )}
        </>
      )}

      {sheet && (
        <CreditCardSheet
          key={sheet.card?.id ?? "new"}
          card={sheet.card}
          startConfirming={sheet.confirm}
          closing={sheetClosing}
          onClose={() => setSheet(null)}
          onSaved={afterSave}
          onDeleted={afterDelete}
        />
      )}

      {paying && (
        <PayCreditCardSheet
          key={paying.id}
          card={paying}
          month={month}
          closing={payClosing}
          onClose={() => setPaying(null)}
          onPaid={afterPay}
        />
      )}
    </AppLayout>
  );
};

export default CreditCards;
