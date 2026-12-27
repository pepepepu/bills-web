import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import styled from "styled-components";
import { ArrowRight, Copy, Scales } from "@phosphor-icons/react";
import {
  Amount,
  AppLayout,
  Badge,
  Card,
  CardSkeleton,
  Disclosure,
  EmptyState,
  GroupFootnote,
  GroupLabel,
  HeroMetric,
  ItemMain,
  ItemMeta,
  ItemTitle,
  List,
  ListItem,
  Metric,
  MetricRow,
  PillButton,
  RetryBanner,
  TotalsSkeleton,
} from "../../components";
import { useAsync } from "../../hooks/useAsync";
import { useAuth } from "../../hooks/useAuth";
import { useMoney } from "../../hooks/useMoney";
import { useMonth } from "../../hooks/useMonth";
import { useSheetState } from "../../hooks/useSheetState";
import { useToast } from "../../hooks/useToast";
import type {
  SettlementItem,
  SettlementTransfer,
} from "../../interfaces/settlement";
import {
  cancelSettlement,
  getSettlement,
} from "../../services/settlementServices";
import { media } from "../../styles/medias";
import { typography } from "../../styles/typography";
import { currentMonth, joinMeta, shortDate, sumMoney } from "../../utils/format";
import RegisterSheet from "./RegisterSheet";

const Layout = styled.div`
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

const Route = styled.span`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.2rem 0.45rem;
  font-weight: 500;
  overflow-wrap: anywhere;

  svg {
    flex-shrink: 0;
    font-size: 0.9rem;
    color: ${({ theme }) => theme.ink.secondary};
  }
`;

const Transfer = styled(ListItem)`
  flex-wrap: wrap;
  gap: 0.5rem 0.75rem;
`;

const Meta = styled(ItemMeta)`
  flex-wrap: wrap;
  white-space: normal;
`;

const Notice = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.75rem;
  ${typography.subhead}

  p {
    flex: 1 1 12rem;
    min-width: 0;
  }
`;

const kindLabel: Record<SettlementItem["kind"], string> = {
  expense: "Conta",
  subscription: "Assinatura",
  spending: "Gasto",
  debt: "Dívida",
};

const inSentence = (name: string) => (name === "Você" ? "você" : name);

const Settlement = () => {
  const { month } = useMonth();
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const money = useMoney();
  const { data, loading, error, reload } = useAsync(
    () => getSettlement(month),
    [month],
    "settlement",
  );
  const [transfer, setTransfer, closing] = useSheetState<SettlementTransfer>();
  const [canceling, setCanceling] = useState(false);
  const running = useRef(false);

  const nameOf = (id: string | null) => {
    if (id === user?.id) return "Você";
    return data?.balances.find((b) => b.memberId === id)?.name ?? "Sem nome";
  };

  const recipientOf = (id: string | null) =>
    id
      ? {
          name: nameOf(id),
          pixKey: data?.balances.find((b) => b.memberId === id)?.pixKey,
        }
      : {
          name: "Conta da casa",
          pixKey: data?.housePixAccount.pixKey,
        };

  const copyPix = async (key: string) => {
    try {
      await navigator.clipboard.writeText(key);
      toast.success("Chave Pix copiada");
    } catch {
      toast.error("Não deu pra copiar a chave Pix.");
    }
  };

  const canSettle = (item: { fromMemberId: string; toMemberId: string | null }) =>
    user?.role === "admin" ||
    item.fromMemberId === user?.id ||
    item.toMemberId === user?.id;

  const cancel = async (id: string) => {
    if (running.current) return;
    running.current = true;
    setCanceling(true);
    try {
      await cancelSettlement(id);
      await reload();
      toast.success("Acerto cancelado");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro inesperado.");
    } finally {
      running.current = false;
      setCanceling(false);
    }
  };

  const mine = data?.balances.find((b) => b.memberId === user?.id);
  const total = data
    ? sumMoney([data.totalExpenses, data.totalSharedDebts])
    : 0;
  const alone = data?.balances.length === 1;
  const withoutPayer = data?.spendingsWithoutPayer;
  const debtsWithoutPayer = data?.debtsWithoutPayer;
  const openDebts = data?.openDebts?.items ?? [];
  const settlements = data?.settlements ?? [];
  const estimated = data?.balances.filter((b) => b.incomeEstimated) ?? [];
  const mineEstimated = estimated.some((b) => b.memberId === user?.id);

  return (
    <AppLayout title="Rateio" onRefresh={reload}>
      {error && (
        <RetryBanner busy={loading} onRetry={reload}>
          Não foi possível carregar o rateio.
        </RetryBanner>
      )}

      {!data && loading && (
        <>
          <TotalsSkeleton count={3} />
          <CardSkeleton rows={3} />
        </>
      )}

      {data && (
        <>
          <HeroMetric label="Total da casa" amount={total} />

          {mine && (
            <MetricRow>
              <Metric
                label="Sua parte"
                value={money(sumMoney([mine.expectedShare, mine.debtsOwed]))}
              />
              <Metric label="Você pagou" value={money(mine.directPayments)} />
              <Metric
                label={mine.netBalance > 0 ? "A receber" : "A pagar"}
                value={money(Math.abs(mine.netBalance))}
                tone={
                  mine.status === "CREDITOR"
                    ? "success"
                    : mine.status === "DEBTOR"
                      ? "warning"
                      : undefined
                }
              />
            </MetricRow>
          )}

          {!!withoutPayer?.count && (
            <Card>
              <Notice>
                <p>
                  {withoutPayer.count === 1
                    ? "1 gasto da casa está sem quem pagou"
                    : `${withoutPayer.count} gastos da casa estão sem quem pagou`}{" "}
                  ({money(withoutPayer.total)}) e{" "}
                  {withoutPayer.count === 1 ? "ficou" : "ficaram"} fora da
                  divisão.
                </p>
                <PillButton
                  type="button"
                  $small
                  $variant="outline"
                  onClick={() => navigate("/gastos")}
                >
                  Ver gastos
                </PillButton>
              </Notice>
            </Card>
          )}

          {!!debtsWithoutPayer?.count && (
            <Card>
              <Notice>
                <p>
                  {debtsWithoutPayer.count === 1
                    ? "1 dívida paga da casa está sem quem pagou"
                    : `${debtsWithoutPayer.count} dívidas pagas da casa estão sem quem pagou`}{" "}
                  ({money(debtsWithoutPayer.total)}) e{" "}
                  {debtsWithoutPayer.count === 1 ? "ficou" : "ficaram"} fora da
                  divisão.
                </p>
                <PillButton
                  type="button"
                  $small
                  $variant="outline"
                  onClick={() => navigate("/dividas")}
                >
                  Ver dívidas
                </PillButton>
              </Notice>
            </Card>
          )}

          {data.items.length > 0 && estimated.length > 0 && (
            <Card>
              <Notice>
                <p>
                  Divisão estimada: falta a renda deste mês de{" "}
                  {estimated
                    .map((b) => (b.memberId === user?.id ? "você" : b.name))
                    .join(", ")}
                  . Por enquanto vale a primeira renda registrada.
                </p>
                {mineEstimated && (
                  <PillButton
                    type="button"
                    $small
                    $variant="outline"
                    onClick={() => navigate("/entradas")}
                  >
                    Informar a minha
                  </PillButton>
                )}
              </Notice>
            </Card>
          )}

          {data.items.length + openDebts.length + settlements.length === 0 ? (
            <Card>
              <EmptyState icon={<Scales />} title="Nada para dividir neste mês">
                Contas, assinaturas e gastos da casa entram aqui.
              </EmptyState>
            </Card>
          ) : (
            <Layout>
              <Column>
                <Section>
                  <GroupLabel>Quem paga quem</GroupLabel>
                  <Card>
                    {data.transfers.length === 0 ? (
                      <p>
                        {alone
                          ? "Só você mora na casa por enquanto."
                          : "Tudo certo entre vocês."}
                      </p>
                    ) : (
                      <List>
                        {data.transfers.map((t) => {
                          const to = recipientOf(t.toMemberId);
                          const pixKey =
                            t.fromMemberId === user?.id ? to.pixKey : null;
                          return (
                            <Transfer
                              key={`${t.fromMemberId}-${t.toMemberId ?? "casa"}`}
                            >
                              <ItemMain as="div">
                                <Route>
                                  {nameOf(t.fromMemberId)}
                                  <ArrowRight weight="bold" aria-label="para" />
                                  {to.name}
                                </Route>
                              </ItemMain>
                              <Amount>{money(t.amount)}</Amount>
                              {data.settlements && canSettle(t) && (
                                <PillButton
                                  type="button"
                                  $small
                                  $variant="outline"
                                  onClick={() => setTransfer(t)}
                                >
                                  Registrar
                                </PillButton>
                              )}
                              {pixKey && (
                                <PillButton
                                  type="button"
                                  $small
                                  $variant="ghost"
                                  onClick={() => copyPix(pixKey)}
                                >
                                  <Copy weight="bold" /> Copiar Pix
                                </PillButton>
                              )}
                            </Transfer>
                          );
                        })}
                      </List>
                    )}
                  </Card>
                  {month < currentMonth() &&
                    data.transfers.length > 0 &&
                    settlements.length === 0 && (
                      <GroupFootnote>
                        Se vocês já se acertaram fora do app, registre aqui para
                        não cobrar de novo.
                      </GroupFootnote>
                    )}
                </Section>

                {settlements.length > 0 && (
                  <Section>
                    <GroupLabel>Acertos feitos</GroupLabel>
                    <Card>
                      <List>
                        {settlements.map((s) => (
                          <Transfer key={s.id}>
                            <ItemMain as="div">
                              <Route>
                                {nameOf(s.fromMemberId)}
                                <ArrowRight weight="bold" aria-label="para" />
                                {recipientOf(s.toMemberId).name}
                              </Route>
                              <Meta>{shortDate(s.paidOn)}</Meta>
                            </ItemMain>
                            <Amount>{money(s.amount)}</Amount>
                            {canSettle(s) && (
                              <PillButton
                                type="button"
                                $small
                                $variant="ghost"
                                disabled={canceling}
                                onClick={() => cancel(s.id)}
                              >
                                Cancelar
                              </PillButton>
                            )}
                          </Transfer>
                        ))}
                      </List>
                    </Card>
                  </Section>
                )}

                <Section>
                  <GroupLabel>Por pessoa</GroupLabel>
                  <Card>
                    <List>
                      {data.balances.map((b) => (
                        <ListItem key={b.memberId}>
                          <ItemMain as="div">
                            <ItemTitle>{nameOf(b.memberId)}</ItemTitle>
                            <Meta>
                              {joinMeta(
                                `Parte ${money(sumMoney([b.expectedShare, b.debtsOwed]))}`,
                                `pagou ${money(b.directPayments)}`,
                                !!b.settlementsPaid &&
                                  `acertou ${money(b.settlementsPaid)}`,
                                !!b.settlementsReceived &&
                                  `recebeu ${money(b.settlementsReceived)}`,
                                `${Math.round(b.incomeRatio * 100)}% da divisão`,
                              )}
                            </Meta>
                          </ItemMain>
                          {b.status === "SETTLED" ? (
                            <Badge $tone="neutral">Quites</Badge>
                          ) : (
                            <Amount
                              $tone={
                                b.status === "CREDITOR" ? "success" : undefined
                              }
                            >
                              {b.netBalance > 0 ? "+" : "−"}{" "}
                              {money(Math.abs(b.netBalance))}
                            </Amount>
                          )}
                        </ListItem>
                      ))}
                    </List>
                  </Card>
                </Section>
              </Column>

              <Column>
                <Section>
                  <GroupLabel>O que entrou na divisão</GroupLabel>
                  <Card>
                    <Disclosure
                      title={
                        data.items.length === 1
                          ? "1 item"
                          : `${data.items.length} itens`
                      }
                    >
                      <List>
                        {data.items.map((item) => (
                          <ListItem key={`${item.kind}-${item.id}`}>
                            <ItemMain as="div">
                              <ItemTitle>{item.title}</ItemTitle>
                              <Meta>
                                {joinMeta(
                                  kindLabel[item.kind],
                                  item.date && shortDate(item.date),
                                  item.paidByMemberId
                                    ? `${nameOf(item.paidByMemberId)} pagou`
                                    : "Pela conta da casa",
                                )}
                              </Meta>
                            </ItemMain>
                            <Amount>{money(item.amount)}</Amount>
                          </ListItem>
                        ))}
                      </List>
                    </Disclosure>
                  </Card>
                </Section>

                {openDebts.length > 0 && (
                  <Section>
                    <GroupLabel>Dívidas a vencer</GroupLabel>
                    <Card>
                      <List>
                        {openDebts.map((debt) => (
                          <ListItem key={debt.id}>
                            <ItemMain as="div">
                              <ItemTitle>{debt.title}</ItemTitle>
                              {debt.date && <Meta>{shortDate(debt.date)}</Meta>}
                            </ItemMain>
                            <Amount>{money(debt.amount)}</Amount>
                          </ListItem>
                        ))}
                      </List>
                    </Card>
                    <GroupFootnote>
                      Entram na divisão quando alguém pagar.
                    </GroupFootnote>
                  </Section>
                )}
              </Column>
            </Layout>
          )}
        </>
      )}

      {transfer && (
        <RegisterSheet
          transfer={transfer}
          month={month}
          fromName={inSentence(nameOf(transfer.fromMemberId))}
          toName={inSentence(recipientOf(transfer.toMemberId).name)}
          closing={closing}
          onClose={() => setTransfer(null)}
          onSaved={reload}
        />
      )}
    </AppLayout>
  );
};

export default Settlement;
