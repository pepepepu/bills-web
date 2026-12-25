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
  ErrorBanner,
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
  Row,
  SwipeRow,
  TotalsSkeleton,
} from "../../components";
import { paymentMethodInfo } from "../../config/paymentMethods";
import { spendingCategoryIcon } from "../../config/spendingCategories";
import { useAsync } from "../../hooks/useAsync";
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
  createSpending,
  deleteSpending,
  listSpendings,
  updateSpending,
} from "../../services/spendingServices";
import { formatDate, joinMeta, toNumber } from "../../utils/format";
import SpendingForm from "./SpendingForm";
import SpendingNotice, { type Notice } from "./SpendingNotice";

const LoadError = styled(ErrorBanner)`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.5rem 0.75rem;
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

const totalOf = (values: unknown[]) =>
  values.reduce<number>(
    (cents, value) => cents + Math.round(Number(value ?? 0) * 100),
    0,
  ) / 100;

const Spendings = () => {
  const { month, setMonth } = useMonth();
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
  const [sheet, setSheet, closing] = useSheetState<{ spending?: Spending }>();
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState(false);
  const running = useRef(false);

  useCreateParam(() => setSheet({}));

  const reload = () => Promise.all([spendings.reload(), balance.reload()]);

  const items = spendings.data ?? [];
  const spent = totalOf(items.map((s) => s.amount));
  const voucherBalance = totalOf([
    ...(balance.data?.vouchers ?? []).map((i) => toNumber(i.amount)),
    ...items
      .filter((s) => s.paymentMethod === "voucher")
      .map((s) => -(s.amount ?? 0)),
  ]);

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

  const retry = (label: string, onRetry: () => void) => (
    <LoadError role="alert">
      {label}
      <PillButton type="button" $small $variant="ghost" onClick={onRetry}>
        Tentar novamente
      </PillButton>
    </LoadError>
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
              amount={voucherBalance}
              compact
              tone={voucherBalance < 0 ? "negative" : undefined}
            />
          )}
        </HeroPair>
      ) : (
        balance.loading && <TotalsSkeleton count={2} />
      )}
      {balance.error &&
        retry("Não foi possível carregar os saldos.", balance.reload)}

      {spendings.data && (
        <MetricRow>
          <Metric label="Total de gastos" value={money(spent)} />
        </MetricRow>
      )}

      {spendings.data &&
        spendings.error &&
        retry("Não foi possível atualizar os gastos.", spendings.reload)}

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
        <Card>
          <List>
            {items.map((s) => (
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
                        s.spentAt ? formatDate(s.spentAt) : "Sem data",
                      )}
                    </span>
                  </ItemMeta>
                  <Row $gap="0.35rem">
                    {s.creditCard ? (
                      <BankBadge bank={s.creditCard.bank} />
                    ) : (
                      <Badge
                        $tone={
                          s.paymentMethod === "voucher" ? "primary" : "neutral"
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
      )}

      {sheet && (
        <SpendingForm
          key={sheet.spending?.id ?? "new"}
          spending={sheet.spending}
          month={month}
          closing={closing}
          busy={busy}
          onCreate={create}
          onUpdate={update}
          onDelete={remove}
          onClose={() => setSheet(null)}
        />
      )}
    </AppLayout>
  );
};

export default Spendings;
