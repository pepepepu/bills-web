import { useState } from "react";
import { useSheetState } from "../../hooks/useSheetState";
import { useToast } from "../../hooks/useToast";
import {
  Check,
  CreditCard as CreditCardIcon,
  Money,
  Plus,
  ShoppingCart,
  Ticket,
} from "@phosphor-icons/react";
import { useCreateParam } from "../../hooks/useCreateParam";
import {
  AppLayout,
  Amount,
  Badge,
  BankBadge,
  Card,
  CardTitle,
  CheckButton,
  CreditCardSelect,
  EmptyState,
  ErrorBanner,
  CardSkeleton,
  Field,
  Form,
  HeroMetric,
  HeroPair,
  ItemMain,
  ItemTitle,
  List,
  Metric,
  MetricRow,
  MoneyInput,
  Muted,
  PillButton,
  Row,
  Segmented,
  SegmentButton,
  Select,
  Sheet,
  SwipeRow,
  TextInput,
  TotalsSkeleton,
} from "../../components";
import { useAsync } from "../../hooks/useAsync";
import { useCreditCards } from "../../hooks/useCreditCards";
import { useMonth } from "../../hooks/useMonth";
import { supplyCategoryOptions } from "../../config/supplyCategories";
import type { CreditCardRef } from "../../interfaces/creditCard";
import type { Supply, SupplyPaymentMethod } from "../../interfaces/finance";
import { listIncomes } from "../../services/incomeServices";
import { loadMonthFlow } from "../../services/monthFlow";
import {
  createSupply,
  deleteSupply,
  toggleSupply,
  updateSupply,
} from "../../services/supplyServices";
import {
  supplyCost,
  supplyMethod,
  voucherSuppliesTotal,
} from "../../utils/cashflow";
import { cardLimitError } from "../../utils/creditCards";
import { formatBRL, parseMoney, toNumber } from "../../utils/format";

type Draft = {
  id?: string;
  itemName: string;
  category: string;
  estimatedCost: string;
  actualCost: string;
  paymentMethod: SupplyPaymentMethod;
  creditCardId: string;
  creditCard: CreditCardRef | null;
};

const emptyDraft: Draft = {
  itemName: "",
  category: "Mercado",
  estimatedCost: "",
  actualCost: "",
  paymentMethod: "cash",
  creditCardId: "",
  creditCard: null,
};

const methodLabel: Record<SupplyPaymentMethod, string> = {
  cash: "Dinheiro",
  voucher: "Vale",
  card: "Cartão",
};

const methodIcon = {
  cash: <Money weight="fill" />,
  voucher: <Ticket weight="fill" />,
  card: <CreditCardIcon weight="fill" />,
};

const methodHint: Record<SupplyPaymentMethod, string> = {
  cash: "Depois de comprado, entra nas saídas do mês.",
  voucher: "Sai do saldo de vales, não do seu dinheiro.",
  card: "Depois de comprado, entra na fatura do cartão.",
};

const Supplies = () => {
  const { month } = useMonth();
  const { data, loading, error, reload } = useAsync(
    async () => {
      const [flow, vouchers] = await Promise.all([
        loadMonthFlow(month),
        listIncomes(month, "all", "voucher"),
      ]);
      return { flow, vouchers };
    },
    [month],
    "supplies",
  );
  const [draft, setDraft, closing] = useSheetState<Draft>();
  const toast = useToast();
  const { cards, reload: reloadCards } = useCreditCards();
  const items = data?.flow.supplies ?? [];

  const estimated = items.reduce((a, s) => a + toNumber(s.estimatedCost), 0);
  const spent = items
    .filter((s) => s.isPurchased)
    .reduce((a, s) => a + supplyCost(s), 0);
  const voucherBalance =
    (data?.vouchers ?? []).reduce((a, i) => a + toNumber(i.amount), 0) -
    voucherSuppliesTotal(items);
  const cashLeft = data?.flow.remaining ?? 0;

  const categories = [...new Set(items.map((s) => s.category))].sort();

  useCreateParam(() => setDraft({ ...emptyDraft }));

  const openEdit = (s: Supply) =>
    setDraft({
      id: s.id,
      itemName: s.itemName,
      category: s.category,
      estimatedCost: formatBRL(s.estimatedCost),
      actualCost: formatBRL(s.actualCost),
      paymentMethod: supplyMethod(s),
      creditCardId: s.creditCardId ?? "",
      creditCard: s.creditCard ?? null,
    });

  const [saving, setSaving] = useState(false);

  const run = async (fn: () => Promise<unknown>, success?: string) => {
    setSaving(true);
    try {
      await fn();
      await Promise.all([reload(), reloadCards()]);
      if (success) toast.success(success);
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro inesperado.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const toggle = (s: Supply) =>
    run(() =>
      toggleSupply(
        s.id,
        !s.isPurchased && !toNumber(s.actualCost)
          ? toNumber(s.estimatedCost)
          : undefined,
      ),
      s.isPurchased ? undefined : `${s.itemName} comprado`,
    );

  const editing = draft?.id ? items.find((s) => s.id === draft.id) : undefined;
  const byCard = draft?.paymentMethod === "card";
  const limitError =
    draft && byCard
      ? cardLimitError(
          cards,
          draft.creditCardId,
          parseMoney(draft.actualCost) || parseMoney(draft.estimatedCost),
          editing && {
            cardId: editing.creditCardId ?? null,
            amount: supplyCost(editing),
            counted: editing.isPurchased,
          },
        )
      : undefined;
  const blocked = !!limitError || (byCard && !draft?.creditCardId);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft || blocked) return;
    const payload = {
      itemName: draft.itemName.trim(),
      category: draft.category,
      estimatedCost: parseMoney(draft.estimatedCost),
      actualCost: parseMoney(draft.actualCost),
      billingMonth: month,
      paymentMethod: draft.paymentMethod,
      creditCardId: byCard ? draft.creditCardId : null,
    };
    const ok = await run(
      () => (draft.id ? updateSupply(draft.id, payload) : createSupply(payload)),
      draft.id ? "Item atualizado" : "Item adicionado",
    );
    if (ok) setDraft(null);
  };

  return (
    <AppLayout
      onRefresh={reload}
      title="Compras da casa"
      action={
        <PillButton $small onClick={() => setDraft({ ...emptyDraft })}>
          <Plus weight="bold" /> Item
        </PillButton>
      }
    >
      {loading && !data ? (
        <TotalsSkeleton count={4} />
      ) : (
        <>
        <HeroPair>
          <HeroMetric label="Dinheiro restante" amount={cashLeft} compact tone={cashLeft < 0 ? "negative" : undefined} />
          <HeroMetric label="Saldo em vales" amount={voucherBalance} compact tone={voucherBalance < 0 ? "negative" : undefined} />
        </HeroPair>
        <MetricRow>
          <Metric label="Previsto" value={formatBRL(estimated)} />
          <Metric label="Já gasto" value={formatBRL(spent)} />
        </MetricRow>
        </>
      )}

      {error && <ErrorBanner>{error}</ErrorBanner>}

      {loading && !data ? (
        <CardSkeleton rows={3} />
      ) : items.length === 0 ? (
        <Card>
          <EmptyState
            icon={<ShoppingCart />}
            title="Lista de compras vazia"
          >
            Mercado, feira e limpeza: adicione em Item tudo que a casa precisa
            no mês.
          </EmptyState>
        </Card>
      ) : (
        categories.map((cat) => (
          <Card key={cat}>
            <CardTitle>{cat}</CardTitle>
            <List>
              {items
                .filter((s) => s.category === cat)
                .map((s) => (
                  <SwipeRow
                    key={s.id}
                    done={s.isPurchased}
                    onEdit={() => openEdit(s)}
                    onDelete={() =>
                      run(() => deleteSupply(s.id), "Item excluído")
                    }
                  >
                    <CheckButton
                      $checked={s.isPurchased}
                      aria-label={s.isPurchased ? "Desmarcar" : "Comprado"}
                      onClick={() => toggle(s)}
                    >
                      {s.isPurchased && <Check weight="bold" />}
                    </CheckButton>
                    <ItemMain onClick={() => openEdit(s)}>
                      <ItemTitle $done={s.isPurchased}>{s.itemName}</ItemTitle>
                      <Row>
                        {s.creditCard ? (
                          <BankBadge bank={s.creditCard.bank} />
                        ) : (
                          <Badge
                            $tone={supplyMethod(s) === "voucher" ? "primary" : "neutral"}
                          >
                            {methodIcon[supplyMethod(s)]}
                            {methodLabel[supplyMethod(s)]}
                          </Badge>
                        )}
                        <Muted>Previsto {formatBRL(s.estimatedCost)}</Muted>
                      </Row>
                    </ItemMain>
                    <Amount>
                      {formatBRL(
                        s.isPurchased ? supplyCost(s) : s.estimatedCost,
                      )}
                    </Amount>
                  </SwipeRow>
                ))}
            </List>
          </Card>
        ))
      )}

      {draft && (
        <Sheet
          title={draft.id ? "Editar item" : "Novo item"}
          onClose={() => setDraft(null)}
          closing={closing}
          footer={
            <>
              <PillButton type="submit" form="supply-form" $full disabled={saving || blocked}>
                {saving ? "Salvando..." : "Salvar"}
              </PillButton>
              {draft.id && (
                <PillButton
                  type="button"
                  $variant="danger"
                  $full
                  onClick={async () => {
                    if (await run(() => deleteSupply(draft.id as string), "Item excluído"))
                      setDraft(null);
                  }}
                >
                  Excluir
                </PillButton>
              )}
            </>
          }
        >
          <Form id="supply-form" onSubmit={save} disabled={saving}>
            <Field>
              Item
              <TextInput
                required
                placeholder="Ex: Feira, mercado, gás"
                value={draft.itemName}
                onChange={(e) =>
                  setDraft({ ...draft, itemName: e.target.value })
                }
              />
            </Field>
            <Select
              label="Categoria"
              value={draft.category}
              onChange={(category) => setDraft({ ...draft, category })}
              options={supplyCategoryOptions(draft.category)}
            />
            <Row $gap="0.75rem">
              <Field>
                Previsto
                <MoneyInput
                  value={draft.estimatedCost}
                  onChange={(estimatedCost) =>
                    setDraft({ ...draft, estimatedCost })
                  }
                />
              </Field>
              <Field>
                Gasto real
                <MoneyInput
                  value={draft.actualCost}
                  onChange={(actualCost) => setDraft({ ...draft, actualCost })}
                />
              </Field>
            </Row>
            <Field as="div">
              Pago com
              <Segmented>
                {(Object.keys(methodLabel) as SupplyPaymentMethod[]).map((m) => (
                  <SegmentButton
                    key={m}
                    type="button"
                    $active={draft.paymentMethod === m}
                    onClick={() => setDraft({ ...draft, paymentMethod: m })}
                  >
                    {methodIcon[m]}
                    {methodLabel[m]}
                  </SegmentButton>
                ))}
              </Segmented>
              <Muted>{methodHint[draft.paymentMethod]}</Muted>
            </Field>
            {byCard && (
              <CreditCardSelect
                value={draft.creditCardId}
                onChange={(creditCardId) => setDraft({ ...draft, creditCardId })}
                cards={cards}
                current={draft.creditCard}
                error={limitError}
                hideEmpty
                required
              />
            )}
          </Form>
        </Sheet>
      )}
    </AppLayout>
  );
};

export default Supplies;
