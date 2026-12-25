import { useRef, useState } from "react";
import styled from "styled-components";
import { Plus, ShoppingBag, WarningCircle } from "@phosphor-icons/react";
import {
  Amount,
  AppLayout,
  Badge,
  BankBadge,
  Card,
  CardSkeleton,
  EmptyState,
  HeroMetric,
  HeroPair,
  IconTile,
  ItemMain,
  ItemMeta,
  ItemTitle,
  List,
  Metric,
  MetricRow,
  MonthRemaining,
  PillButton,
  RetryBanner,
  Row,
  SwipeRow,
  TotalsSkeleton,
} from "../../components";
import { paymentMethodInfo } from "../../config/paymentMethods";
import { spendingCategoryIcon } from "../../config/spendingCategories";
import { useAsync } from "../../hooks/useAsync";
import { useAuth } from "../../hooks/useAuth";
import { useCreateParam } from "../../hooks/useCreateParam";
import { useMoney } from "../../hooks/useMoney";
import { useMonth } from "../../hooks/useMonth";
import { useSheetState } from "../../hooks/useSheetState";
import { useToast } from "../../hooks/useToast";
import type {
  Spending,
  SpendingInput,
  SpendingUpdate,
  SpendingWarning,
} from "../../interfaces/spending";
import { listIncomes } from "../../services/incomeServices";
import { loadMonthFlow } from "../../services/monthFlow";
import {
  convertSpending,
  createSpending,
  deleteSpending,
  listPendingSpendings,
  listSpendings,
  updateSpending,
} from "../../services/spendingServices";
import { numeric, typography } from "../../styles/typography";
import { voucherBalance } from "../../utils/cashflow";
import {
  joinMeta,
  previousDay,
  shortDate,
  sumMoney,
  todayISODate,
} from "../../utils/format";
import DateReview from "./DateReview";
import PendingItems from "./PendingItems";
import SpendingForm from "./SpendingForm";
import SpendingNotice, { type Notice } from "./SpendingNotice";

const Days = styled.ol`
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
`;

const DayHead = styled.h2`
  ${typography.subhead}
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0 1rem 0.5rem;
  font-weight: 600;
  color: ${({ theme }) => theme.ink.primary};

  span {
    ${numeric}
    white-space: nowrap;
  }
`;

const Headline = styled.span`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.75rem;
  width: 100%;
`;

const Title = styled(ItemTitle)`
  min-width: 0;
  white-space: normal;
  overflow-wrap: anywhere;
`;

const byDay = (items: Spending[]) => {
  const days = new Map<string, Spending[]>();
  items.forEach((s) => {
    const day = s.spentAt ?? "";
    days.set(day, [...(days.get(day) ?? []), s]);
  });
  return [...days].sort(([a], [b]) => b.localeCompare(a));
};

const dayLabel = (day: string) => {
  if (!day) return "Sem data";
  const today = todayISODate();
  if (day === today) return "Hoje";
  if (day === previousDay(today)) return "Ontem";
  return shortDate(day);
};

type SheetState = { spending?: Spending; converting?: boolean };

const Spendings = () => {
  const { month, setMonth } = useMonth();
  const { user } = useAuth();
  const money = useMoney();
  const toast = useToast();
  const spendings = useAsync(
    () => listSpendings({ month }),
    [month],
    "spendings",
  );
  const balance = useAsync(
    async () => {
      const [flow, vouchers] = await Promise.all([
        loadMonthFlow(month),
        listIncomes(month, "all", "voucher"),
      ]);
      return { flow, vouchers };
    },
    [month],
    "spendings-balance",
  );
  const review = useAsync(
    () => listSpendings({ needsDateReview: true }),
    [],
    "spendings-review",
  );
  const pending = useAsync(listPendingSpendings, [], "spendings-pending");
  const [sheet, setSheet, closing] = useSheetState<SheetState>();
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState(false);
  const running = useRef(false);

  useCreateParam(() => setSheet({}));

  const reload = () =>
    Promise.all([
      spendings.reload(),
      balance.reload(),
      review.reload(),
      pending.reload(),
    ]);

  const items = spendings.data ?? [];
  const spent = sumMoney(items.map((s) => s.amount));
  const vouchers = voucherBalance(
    balance.data?.vouchers ?? [],
    items,
    user?.id ?? "",
  );

  const run = async (
    action: () => Promise<{
      billingMonth?: string;
      warnings: SpendingWarning[];
    }>,
    success: string,
  ) => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    try {
      const { billingMonth, warnings } = await action();
      const otherMonth =
        billingMonth && billingMonth !== month ? billingMonth : undefined;
      setNotice(
        otherMonth || warnings.length ? { month: otherMonth, warnings } : null,
      );
      toast.success(success);
      setSheet(null);
      await reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro inesperado.");
    } finally {
      running.current = false;
      setBusy(false);
    }
  };

  const create = (data: SpendingInput) =>
    run(() => createSpending(data), "Gasto registrado");

  const convert = (spending: Spending, data: SpendingInput) =>
    run(() => convertSpending(spending.id, data), "Gasto registrado");

  const resolveDate = (spending: Spending, data: SpendingUpdate) =>
    run(
      () => updateSpending(spending.id, data),
      data.confirmDate ? "Data confirmada" : "Data atualizada",
    );

  const update = (spending: Spending, data: SpendingUpdate) => {
    if (Object.keys(data).length === 0) {
      setSheet(null);
      return;
    }
    run(() => updateSpending(spending.id, data), "Gasto atualizado");
  };

  const remove = (spending: Spending) =>
    run(() => deleteSpending(spending.id), "Gasto excluído");

  const openMonth = (next: string) => {
    setNotice(null);
    setMonth(next);
  };

  const retry = (
    label: string,
    source: { loading: boolean; reload: () => void },
  ) => (
    <RetryBanner busy={source.loading} onRetry={source.reload}>
      {label}
    </RetryBanner>
  );

  return (
    <AppLayout
      onRefresh={reload}
      title="Gastos"
      action={
        <PillButton $small onClick={() => setSheet({})}>
          <Plus weight="bold" /> Gasto
        </PillButton>
      }
    >
      {notice && (
        <SpendingNotice
          notice={notice}
          onOpenMonth={openMonth}
          onDismiss={() => setNotice(null)}
        />
      )}

      {balance.data ? (
        <HeroPair>
          <MonthRemaining flow={balance.data.flow} compact />
          {spendings.data && (
            <HeroMetric
              label="Saldo em vales"
              amount={vouchers}
              compact
              tone={vouchers < 0 ? "negative" : undefined}
            />
          )}
        </HeroPair>
      ) : (
        balance.loading && <TotalsSkeleton count={2} />
      )}
      {balance.error && retry("Não foi possível carregar os saldos.", balance)}
      {balance.data &&
        !balance.data.flow.cards &&
        retry(
          "Os cartões não carregaram. O limite e a fatura não estão no saldo.",
          balance,
        )}

      {spendings.data && (
        <MetricRow>
          <Metric label="Total de gastos" value={money(spent)} />
        </MetricRow>
      )}

      {spendings.data &&
        spendings.error &&
        retry("Não foi possível atualizar os gastos.", spendings)}

      {review.error &&
        retry("Não foi possível buscar as datas para conferir.", review)}
      {!!review.data?.length && (
        <DateReview items={review.data} busy={busy} onResolve={resolveDate} />
      )}

      {!spendings.data ? (
        spendings.loading ? (
          <CardSkeleton rows={4} />
        ) : (
          <Card role="alert">
            <EmptyState
              icon={<WarningCircle />}
              title="Não foi possível carregar os gastos"
              action={
                <PillButton type="button" onClick={spendings.reload}>
                  Tentar novamente
                </PillButton>
              }
            >
              {spendings.error}
            </EmptyState>
          </Card>
        )
      ) : items.length === 0 ? (
        <Card>
          <EmptyState icon={<ShoppingBag />} title="Nenhum gasto neste mês">
            Registre em Gasto o que você ou a casa já pagou.
          </EmptyState>
        </Card>
      ) : (
        <Days>
          {byDay(items).map(([day, list]) => (
            <li key={day || "sem-data"}>
              <DayHead>
                {dayLabel(day)}
                <span>{money(sumMoney(list.map((s) => s.amount)))}</span>
              </DayHead>
              <Card>
                <List>
                  {list.map((s) => (
                    <SwipeRow
                      key={s.id}
                      disabled={busy}
                      onEdit={() => setSheet({ spending: s })}
                      onDelete={() => remove(s)}
                    >
                      <IconTile $tone="warning" $size={36} aria-hidden>
                        {spendingCategoryIcon(s.spendingCategory)}
                      </IconTile>
                      <ItemMain
                        type="button"
                        onClick={() => setSheet({ spending: s })}
                      >
                        <Headline>
                          <Title>{s.description}</Title>
                          <Amount>{money(s.amount)}</Amount>
                        </Headline>
                        <ItemMeta>
                          <span>
                            {joinMeta(
                              s.spendingCategory,
                              s.isShared &&
                                s.paidByMember &&
                                s.paidByMember.id !== user?.id &&
                                `${s.paidByMember.name} pagou`,
                            )}
                          </span>
                        </ItemMeta>
                        <Row $gap="0.35rem">
                          {s.creditCard ? (
                            <BankBadge bank={s.creditCard.bank} />
                          ) : (
                            <Badge
                              $tone={
                                s.paymentMethod === "voucher"
                                  ? "primary"
                                  : "neutral"
                              }
                            >
                              {paymentMethodInfo(s.paymentMethod).icon}
                              {paymentMethodInfo(s.paymentMethod).label}
                            </Badge>
                          )}
                          <Badge $tone={s.isShared ? "neutral" : "indigo"}>
                            {s.isShared ? "Casa" : "Pessoal"}
                          </Badge>
                          {s.needsDateReview && (
                            <Badge $tone="warning">Conferir data</Badge>
                          )}
                        </Row>
                      </ItemMain>
                    </SwipeRow>
                  ))}
                </List>
              </Card>
            </li>
          ))}
        </Days>
      )}

      {pending.error &&
        retry("Não foi possível buscar os itens antigos.", pending)}
      {!!pending.data?.length && (
        <PendingItems
          items={pending.data}
          busy={busy}
          onRegister={(spending) => setSheet({ spending, converting: true })}
          onDelete={remove}
        />
      )}

      {sheet && (
        <SpendingForm
          key={sheet.spending?.id ?? "new"}
          spending={sheet.spending}
          converting={sheet.converting}
          month={month}
          closing={closing}
          busy={busy}
          onCreate={create}
          onConvert={convert}
          onUpdate={update}
          onDelete={remove}
          onClose={() => setSheet(null)}
        />
      )}
    </AppLayout>
  );
};

export default Spendings;
