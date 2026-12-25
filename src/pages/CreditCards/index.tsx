import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import styled from "styled-components";
import {
  CreditCard as CreditCardIcon,
  Archive,
  Gauge,
  Info,
  Money,
  PencilSimple,
  Plus,
  Receipt,
  Trash,
  Wallet,
} from "@phosphor-icons/react";
import {
  AppLayout,
  Amount,
  Badge,
  Card,
  CardSkeleton,
  CreditCardSheet,
  Disclosure,
  EmptyState,
  GroupLabel,
  IconTile,
  InfoBanner,
  InvoiceStatement,
  InvoiceStatementSheet,
  ItemMain,
  ItemMeta,
  ItemTitle,
  List,
  ListItem,
  ListSkeleton,
  PayCreditCardSheet,
  PillButton,
  RetryBanner,
  Stat,
  SwipeRow,
  TotalsGrid,
  TotalsSkeleton,
} from "../../components";
import CardCarousel from "./CardCarousel";
import InvoiceSummary from "./InvoiceSummary";
import OpenInvoiceCard from "./OpenInvoiceCard";
import { useAsync } from "../../hooks/useAsync";
import { useCreateParam } from "../../hooks/useCreateParam";
import { useMonth } from "../../hooks/useMonth";
import { useSheetState } from "../../hooks/useSheetState";
import { useToast } from "../../hooks/useToast";
import { getBank } from "../../config/banks";
import type { CreditCard, PaymentExcess } from "../../interfaces/creditCard";
import {
  deleteCreditCardPayment,
  getCreditCardsSummary,
  getInvoiceStatement,
  listArchivedCreditCards,
  listCreditCards,
  setPaymentExcess,
  unarchiveCreditCard,
} from "../../services/creditCards";
import { media } from "../../styles/medias";
import { typography } from "../../styles/typography";
import { formatDate, joinMeta, monthLabel, shortDate, sumMoney } from "../../utils/format";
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

  @media (max-width: 359px) {
    > button > svg {
      display: none;
    }
  }
`;

const SecondaryActions = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.6rem;
`;

const Empty = styled.p`
  ${typography.subhead}
  padding: 14px 0;
  color: ${({ theme }) => theme.ink.secondary};
`;

const ArchivedRow = styled(ListItem)`
  flex-wrap: wrap;
`;

const PaymentMeta = styled(ItemMeta)`
  flex-wrap: wrap;

  > span {
    white-space: normal;
  }
`;

const CreditNotice = styled(InfoBanner)`
  flex-wrap: wrap;
  align-items: center;

  > span {
    flex: 1 1 12rem;
    min-width: 0;
  }
`;

const Eyebrow = styled.p`
  ${typography.footnote}
  font-weight: 600;
  color: ${({ theme }) => theme.ink.secondary};
`;

const TextButton = styled.button`
  ${typography.footnote}
  min-height: 28px;
  padding: 0;
  border: 0;
  background: none;
  font-weight: 600;
  color: ${({ theme }) => theme.accent.ink};
  cursor: pointer;

  &:disabled {
    opacity: 0.5;
  }

  ${media.tabletAndDown} {
    min-height: 44px;
  }
`;

type SheetState = { card: CreditCard | null; confirm?: boolean };

const CreditCards = () => {
  const { month } = useMonth();
  const toast = useToast();
  const money = useMoney();
  const [params, setParams] = useSearchParams();
  const page = useAsync(
    async () => {
      const [cards, summary, archived] = await Promise.all([
        listCreditCards(month),
        getCreditCardsSummary(month),
        listArchivedCreditCards(month),
      ]);
      return { cards, summary, archived };
    },
    [month],
    "credit-cards-page",
  );
  const { data, setData, loading, error } = page;
  const [sheet, setSheet, sheetClosing] = useSheetState<SheetState>();
  const [paying, setPaying, payClosing] = useSheetState<CreditCard>();
  const [picked, setPicked] = useState<string | null>(null);
  const [archivedInvoice, setArchivedInvoice, invoiceClosing] =
    useSheetState<CreditCard>();
  const [busy, setBusy] = useState(false);

  useCreateParam(() => setSheet({ card: null }));

  const cards = data?.cards ?? [];
  const archived = data?.archived ?? [];
  const fromParam = params.get("cartao");
  const selectedId =
    [picked, fromParam].find((id) => id && cards.some((c) => c.id === id)) ??
    cards[0]?.id ??
    null;
  const selected = cards.find((c) => c.id === selectedId) ?? null;

  const credits = selected?.creditPayments ?? [];
  const open =
    selected?.openInvoice && selected.openInvoice.billingMonth !== month
      ? selected.openInvoice
      : null;

  const statement = useAsync(
    () =>
      selectedId
        ? getInvoiceStatement(selectedId, month)
        : Promise.resolve(null),
    [selectedId, month],
    "invoice-statement",
  );
  const reload = () => Promise.all([page.reload(), statement.reload()]);

  const select = (id: string) => {
    setPicked(id);
    if (fromParam) setParams({}, { replace: true });
  };

  const replaceCard = (card: CreditCard) => {
    if (data) {
      setData({
        ...data,
        cards: data.cards.some((c) => c.id === card.id)
          ? data.cards.map((c) =>
              c.id === card.id && c.billingMonth === card.billingMonth ? card : c,
            )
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

  const changeExcess = async (
    card: CreditCard,
    paymentIds: string[],
    excess: PaymentExcess,
  ) => {
    if (busy) return;
    setBusy(true);
    try {
      for (const id of paymentIds) await setPaymentExcess(card.id, id, excess);
      toast.success(
        excess === "settle" ? "Crédito removido" : "Valor virou crédito",
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro inesperado.");
    } finally {
      await reload();
      setBusy(false);
    }
  };

  const unarchive = async (card: CreditCard) => {
    setBusy(true);
    try {
      await unarchiveCreditCard(card.id);
      setPicked(card.id);
      toast.success(`${getBank(card.bank).name} reativado`);
      await page.reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro inesperado.");
    } finally {
      setBusy(false);
    }
  };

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
      {error && (
        <RetryBanner busy={loading} onRetry={reload}>
          Não foi possível carregar os cartões.
        </RetryBanner>
      )}

      {loading && !data ? (
        <>
          <TotalsSkeleton count={3} />
          <CardSkeleton rows={3} />
        </>
      ) : !data ? null : cards.length === 0 ? (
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
              <strong>{money(data.summary.totalCreditAvailable)}</strong>
            </Stat>
            <Stat>
              <small>
                <Gauge weight="fill" /> Limite utilizado
              </small>
              <strong>{money(data.summary.totalCreditUsed)}</strong>
            </Stat>
            <Stat>
              <small>
                <Receipt weight="fill" /> Vence neste mês
              </small>
              <strong>{money(data.summary.totalMonthlyInvoice)}</strong>
            </Stat>
            {data.summary.totalMonthlyRemaining > 0 && (
              <Stat>
                <small>
                  <Money weight="fill" /> Falta pagar
                </small>
                <strong>{money(data.summary.totalMonthlyRemaining)}</strong>
              </Stat>
            )}
          </TotalsGrid>

          <CardCarousel cards={cards} selectedId={selectedId} onSelect={select} />

          {selected && (
            <Detail key={selected.id}>
              <Column>
                {credits.length > 0 && (
                  <CreditNotice>
                    <Info weight="fill" />
                    <span>
                      {money(sumMoney(credits.map((c) => c.credit)))} pagos a
                      mais viraram crédito e reduzem a fatura seguinte e o
                      limite utilizado ({credits.map((c) => shortDate(c.paidAt)).join(", ")}).
                    </span>
                    <PillButton
                      type="button"
                      $small
                      $variant="outline"
                      disabled={busy}
                      onClick={() =>
                        changeExcess(
                          selected,
                          credits.map((c) => c.id),
                          "settle",
                        )
                      }
                    >
                      Não é crédito
                    </PillButton>
                  </CreditNotice>
                )}
                {open && <OpenInvoiceCard invoice={open} />}
                <Card>
                  {open && (
                    <Eyebrow>Vence em {monthLabel(month)}</Eyebrow>
                  )}
                  <InvoiceSummary card={selected} />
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
                        $variant={selected.hasHistory ? "ghost" : "danger"}
                        $full
                        onClick={() => setSheet({ card: selected, confirm: true })}
                      >
                        {selected.hasHistory ? (
                          <Archive weight="bold" />
                        ) : (
                          <Trash weight="bold" />
                        )}
                        {selected.hasHistory ? "Arquivar" : "Excluir"}
                      </PillButton>
                    </SecondaryActions>
                  </Actions>
                </Card>

                <Section>
                  <GroupLabel>
                    Pagamentos da fatura que vence {shortDate(selected.dueDate)}
                  </GroupLabel>
                  <Card>
                    {selected.payments.length === 0 ? (
                      <Empty>Nenhum pagamento registrado nesta fatura.</Empty>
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
                              {(p.note || p.source === "borrowed") && (
                                <PaymentMeta>
                                  {joinMeta(
                                    p.linkedDebt?.creditorName &&
                                      `De ${p.linkedDebt.creditorName}`,
                                    p.linkedDebt?.dueDate &&
                                      `devolver até ${shortDate(p.linkedDebt.dueDate)}`,
                                    p.note,
                                  )}
                                  {p.source === "borrowed" && (
                                    <Badge $tone="indigo">Emprestado</Badge>
                                  )}
                                </PaymentMeta>
                              )}
                              {!!p.unlisted && (
                                <PaymentMeta>
                                  <span>
                                    {money(p.unlisted)} de compras não registradas
                                  </span>
                                  <TextButton
                                    type="button"
                                    disabled={busy}
                                    onClick={() =>
                                      changeExcess(selected, [p.id], "credit")
                                    }
                                  >
                                    É crédito
                                  </TextButton>
                                </PaymentMeta>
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
                    Extrato da fatura que vence {shortDate(selected.dueDate)}
                  </GroupLabel>
                  <Card>
                    {statement.error && (
                      <RetryBanner
                        busy={statement.loading}
                        onRetry={statement.reload}
                      >
                        Não foi possível carregar o extrato.
                      </RetryBanner>
                    )}
                    {statement.data ? (
                      <InvoiceStatement data={statement.data} />
                    ) : (
                      statement.loading && <ListSkeleton rows={4} />
                    )}
                  </Card>
                </Section>

              </Column>
            </Detail>
          )}
        </>
      )}

      {archived.length > 0 && (
        <Card>
          <Disclosure title={`Cartões arquivados (${archived.length})`}>
            <List>
              {archived.map((card) => (
                <ArchivedRow key={card.id}>
                  <ItemMain as="div">
                    <ItemTitle>{getBank(card.bank).name}</ItemTitle>
                    {card.archivedAt && (
                      <ItemMeta>
                        <span>Arquivado em {formatDate(card.archivedAt)}</span>
                      </ItemMeta>
                    )}
                  </ItemMain>
                  <PillButton
                    type="button"
                    $small
                    $variant="ghost"
                    onClick={() => setArchivedInvoice(card)}
                  >
                    Extrato
                  </PillButton>
                  <PillButton
                    type="button"
                    $small
                    $variant="outline"
                    disabled={busy}
                    onClick={() => unarchive(card)}
                  >
                    Reativar
                  </PillButton>
                </ArchivedRow>
              ))}
            </List>
          </Disclosure>
        </Card>
      )}

      {archivedInvoice && (
        <InvoiceStatementSheet
          cardId={archivedInvoice.id}
          bank={archivedInvoice.bank}
          month={month}
          closing={invoiceClosing}
          onClose={() => setArchivedInvoice(null)}
        />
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
