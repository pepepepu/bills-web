import { useRef, useState } from "react";
import {
  CalendarCheck,
  Check,
  Clock,
  CreditCard,
  Funnel,
  LockSimple,
  Plus,
  Repeat,
  Trash,
  UsersThree,
} from "@phosphor-icons/react";
import {
  AppLayout,
  Amount,
  BankBadge,
  Card,
  CardTitle,
  CheckButton,
  Chip,
  CreditCardSelect,
  Chips,
  TabPanel,
  EmptyState,
  ErrorBanner,
  ListSkeleton,
  Field,
  Form,
  GroupFootnote,
  IconTile,
  InfoBanner,
  ItemMain,
  ItemMeta,
  ItemTitle,
  List,
  MoneyInput,
  Muted,
  PillButton,
  RetryBanner,
  Row,
  Segmented,
  SegmentButton,
  Select,
  Sheet,
  Stat,
  SwipeRow,
  TextInput,
  TodayCard,
  TotalsGrid,
  TotalsSkeleton,
} from "../../components";
import { useAsync } from "../../hooks/useAsync";
import { useAuth } from "../../hooks/useAuth";
import { useCreateParam } from "../../hooks/useCreateParam";
import { useMonth } from "../../hooks/useMonth";
import { useCreditCards } from "../../hooks/useCreditCards";
import type { CreditCardRef } from "../../interfaces/creditCard";
import { creditCardChange } from "../../utils/creditCards";
import { subscriptionCharge } from "../../utils/invoice";
import { useSheetState } from "../../hooks/useSheetState";
import { useToast } from "../../hooks/useToast";
import type {
  MonthSubscription,
  SubscriptionType,
} from "../../interfaces/finance";
import {
  createSubscription,
  deleteSubscription,
  listSubscriptions,
  toggleSubscription,
  updateSubscription,
} from "../../services/subscriptionServices";
import {
  dayInMonth,
  formatBRL,
  formatDate,
  joinMeta,
  parseMoney,
  shiftMonth,
  shortMonthLabel,
  sumMoney,
  todayISODate,
  toNumber,
} from "../../utils/format";
import { useMoney } from "../../hooks/useMoney";

type Filter = "all" | "family" | "individual";

const monthOptions = (from: string, count: number) =>
  Array.from({ length: count }, (_, i) => shiftMonth(from, i));

type Draft = {
  id?: string;
  title: string;
  amount: string;
  billingDay: string;
  type: SubscriptionType;
  splitCount: string;
  startMonth: string;
  endMonth: string;
  creditCardId: string;
  creditCard: CreditCardRef | null;
  originalCardId: string | null;
};

const Subscriptions = () => {
  const { month } = useMonth();
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsync(
    () => listSubscriptions(month),
    [month],
    "subscriptions",
  );
  const [filter, setFilter] = useState<Filter>("all");
  const [draft, setDraft, closing] = useSheetState<Draft>();
  const toast = useToast();
  const money = useMoney();
  const [saving, setSaving] = useState(false);
  const running = useRef(false);
  const {
    cards,
    loading: cardsLoading,
    failed: cardsFailed,
    reload: reloadCards,
  } = useCreditCards();

  const items = data ?? [];
  const visible = items.filter((s) => filter === "all" || s.type === filter);
  const total = sumMoney(items.map((s) => s.amount));
  const pending = sumMoney(
    items.filter((s) => !s.paid && !s.automatic).map((s) => s.amount),
  );
  const onCard = sumMoney(
    items.filter((s) => s.automatic).map((s) => s.amount),
  );

  const newDraft = (): Draft => ({
    title: "",
    amount: "",
    billingDay: "",
    type: "individual",
    splitCount: "1",
    startMonth: month,
    endMonth: "",
    creditCardId: "",
    creditCard: null,
    originalCardId: null,
  });

  useCreateParam(() => setDraft(newDraft()));

  const run = async (fn: () => Promise<unknown>, success?: string) => {
    if (running.current) return false;
    running.current = true;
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
      running.current = false;
      setSaving(false);
    }
  };

  const openEdit = (s: MonthSubscription) => {
    const cardId =
      s.currentCreditCardId === undefined
        ? s.creditCardId
        : s.currentCreditCardId;
    const card =
      cards.find((c) => c.id === cardId) ??
      (s.creditCard?.id === cardId ? (s.creditCard ?? null) : null);
    setDraft({
      id: s.id,
      title: s.title,
      amount: formatBRL(s.currentAmount ?? s.amount),
      billingDay: String(s.billingDay),
      type: s.type,
      splitCount: String(s.splitCount),
      startMonth: s.startMonth,
      endMonth: s.endMonth ?? "",
      creditCardId: cardId ?? "",
      creditCard: card,
      originalCardId: cardId ?? null,
    });
  };

  const toggle = (s: MonthSubscription) =>
    run(
      () => toggleSubscription(s.id, month),
      s.automatic
        ? `${s.title} ${s.paid ? "saiu da" : "incluída na"} fatura`
        : s.paid
          ? "Voltou para pendente"
          : `${s.title} paga`,
    );

  const remove = (s: { id: string; title: string; startMonth: string }) =>
    run(
      () => deleteSubscription(s.id, month),
      s.startMonth < month
        ? `${s.title} encerrada a partir de ${shortMonthLabel(month)}`
        : "Assinatura excluída",
    );

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const billingDay = Number(draft.billingDay);
    const splitCount = Math.max(1, Number(draft.splitCount) || 1);
    if (!billingDay || billingDay < 1 || billingDay > 31) {
      toast.error("Informe o dia da cobrança (1 a 31).");
      return;
    }
    if (draft.endMonth && draft.endMonth < draft.startMonth) {
      toast.error("O prazo não pode ser antes do primeiro mês.");
      return;
    }
    const payload = {
      title: draft.title.trim(),
      amount: parseMoney(draft.amount),
      type: draft.type,
      splitCount: draft.type === "family" ? 1 : splitCount,
      billingDay,
      startMonth: draft.startMonth,
      endMonth: draft.endMonth || null,
      ...creditCardChange(draft.creditCardId, draft.originalCardId, !!draft.id),
    };
    const ok = await run(
      () =>
        draft.id
          ? updateSubscription(draft.id, payload)
          : createSubscription(payload),
      draft.id ? "Assinatura atualizada" : "Assinatura adicionada",
    );
    if (ok) setDraft(null);
  };

  const people = Math.max(1, Number(draft?.splitCount) || 1);
  const draftDay = Number(draft?.billingDay);
  const firstCharge =
    draft && draftDay >= 1 && draftDay <= 31
      ? dayInMonth(draft.startMonth, draftDay)
      : null;
  const draftShare = draft ? parseMoney(draft.amount) / people : 0;

  const today = todayISODate();
  const dueToday = items
    .filter((s) => !s.paid && !s.automatic && s.dueDate.slice(0, 10) === today)
    .map((s) => ({
      id: s.id,
      kind: "subscription" as const,
      title: s.title,
      amount: toNumber(s.amount),
      onOpen: () => openEdit(s),
      onPay: () => toggle(s),
    }));

  return (
    <AppLayout
      onRefresh={reload}
      title="Assinaturas"
      action={
        <PillButton $small onClick={() => setDraft(newDraft())}>
          <Plus weight="bold" /> Nova
        </PillButton>
      }
    >
      {loading && !data ? (
        <TotalsSkeleton count={2} />
      ) : (
        <TotalsGrid>
          <Stat>
            <small>
              <Repeat weight="fill" /> Total no mês
            </small>
            <strong>{money(total)}</strong>
          </Stat>
          <Stat $highlight>
            <small>
              <Clock weight="fill" /> Falta pagar
            </small>
            <strong>{money(pending)}</strong>
          </Stat>
          {onCard > 0 && (
            <Stat>
              <small>
                <CreditCard weight="fill" /> No cartão
              </small>
              <strong>{money(onCard)}</strong>
            </Stat>
          )}
        </TotalsGrid>
      )}

      <TodayCard items={dueToday} />

      {cardsFailed && (
        <RetryBanner busy={cardsLoading} onRetry={reloadCards}>
          Os cartões não carregaram. Vincular ou trocar de cartão fica
          indisponível até tentar de novo.
        </RetryBanner>
      )}

      <Chips>
        <Chip $active={filter === "all"} onClick={() => setFilter("all")}>
          Todas ({items.length})
        </Chip>
        <Chip
          $active={filter === "family"}
          onClick={() => setFilter("family")}
        >
          Da família
        </Chip>
        <Chip
          $active={filter === "individual"}
          onClick={() => setFilter("individual")}
        >
          Só minhas
        </Chip>
      </Chips>

      <TabPanel key={filter}>
        {error && <ErrorBanner>{error}</ErrorBanner>}

        {filter === "individual" && (
          <InfoBanner>
            <LockSimple weight="fill" />
            <span>Suas assinaturas pessoais só aparecem para você.</span>
          </InfoBanner>
        )}

        <Card>
          <CardTitle>
            Assinaturas do mês
          </CardTitle>
          {loading && !data ? (
            <ListSkeleton rows={3} />
          ) : items.length === 0 ? (
            <EmptyState icon={<Repeat />} title="Nenhuma assinatura neste mês">
              Streaming, música, academia e nuvem. Cadastre em Nova para
              lembrar de cada cobrança.
            </EmptyState>
          ) : visible.length === 0 ? (
            <EmptyState icon={<Funnel />} title="Nada com esse filtro">
              Nenhuma movimentação encontrada para este filtro. Tente mudar o
              filtro ou navegar para outro mês.
            </EmptyState>
          ) : (
            <List>
              {visible.map((s) => {
                const mine = s.ownerMemberId === user?.id;
                const charge = subscriptionCharge(s, cards);
                const done = s.paid && !charge;
                const details = joinMeta(
                  !charge && `Dia ${s.billingDay}`,
                  s.type === "family" ? "Família" : !charge && "Só minha",
                  s.type === "individual" &&
                    s.splitCount > 1 &&
                    `÷${s.splitCount} · ${money(s.shareAmount)} cada`,
                  s.endMonth && `até ${shortMonthLabel(s.endMonth)}`,
                  !mine && s.ownerMember && `de ${s.ownerMember.name.split(" ")[0]}`,
                );
                const checkLabel = charge
                  ? s.paid
                    ? "Tirar da fatura do cartão"
                    : "Incluir na fatura do cartão"
                  : s.paid
                    ? "Desmarcar pagamento"
                    : "Marcar como pago";
                return (
                  <SwipeRow
                    key={s.id}
                    done={done}
                    onEdit={() => openEdit(s)}
                    onDelete={() => remove(s)}
                  >
                    {charge && !charge.manual ? (
                      <IconTile $tone="neutral" $size={26} aria-hidden>
                        <CreditCard weight="fill" />
                      </IconTile>
                    ) : (
                      <CheckButton
                        type="button"
                        $checked={s.paid}
                        aria-label={checkLabel}
                        title={checkLabel}
                        disabled={saving}
                        onClick={() => toggle(s)}
                      >
                        {s.paid && <Check weight="bold" />}
                      </CheckButton>
                    )}
                    <ItemMain onClick={() => openEdit(s)}>
                      <ItemTitle $done={done}>{s.title}</ItemTitle>
                      {charge && (
                        <ItemMeta>
                          <span>{charge.label}</span>
                        </ItemMeta>
                      )}
                      <ItemMeta>
                        {details && <span>{details}</span>}
                        {s.creditCard && <BankBadge bank={s.creditCard.bank} />}
                      </ItemMeta>
                    </ItemMain>
                    <Amount>{money(s.amount)}</Amount>
                  </SwipeRow>
                );
              })}
            </List>
          )}
        </Card>
        {visible.some((s) => s.automatic) && (
          <GroupFootnote>
            Assinaturas no cartão são pagas junto com a fatura.
          </GroupFootnote>
        )}
      </TabPanel>

      {draft && (
        <Sheet
          title={draft.id ? "Editar assinatura" : "Nova assinatura"}
          onClose={() => setDraft(null)}
          closing={closing}
          footer={
            <>
              <PillButton type="submit" form="subscription-form" $full disabled={saving}>
                {saving ? "Salvando..." : "Salvar"}
              </PillButton>
              {draft.id && (
                <PillButton
                  type="button"
                  $variant="danger"
                  $full
                  disabled={saving}
                  onClick={async () => {
                    if (
                      await remove({
                        id: draft.id as string,
                        title: draft.title,
                        startMonth: draft.startMonth,
                      })
                    )
                      setDraft(null);
                  }}
                >
                  <Trash weight="bold" />{" "}
                  {draft.startMonth < month
                    ? `Encerrar a partir de ${shortMonthLabel(month)}`
                    : "Excluir"}
                </PillButton>
              )}
            </>
          }
        >
          <Form id="subscription-form" onSubmit={save} disabled={saving}>
            <Field>
              Nome
              <TextInput
                required
                minLength={2}
                placeholder="Ex: Netflix"
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              />
            </Field>
            <Row $gap="0.75rem">
              <Field>
                Valor por mês
                <MoneyInput
                  required
                  value={draft.amount}
                  onChange={(amount) => setDraft({ ...draft, amount })}
                />
              </Field>
              <Field>
                Dia da cobrança
                <TextInput
                  type="number"
                  inputMode="numeric"
                  required
                  min={1}
                  max={31}
                  placeholder="Ex: 10"
                  value={draft.billingDay}
                  onChange={(e) =>
                    setDraft({ ...draft, billingDay: e.target.value })
                  }
                />
              </Field>
            </Row>
            <Field as="div">
              De quem é
              <Segmented>
                <SegmentButton
                  type="button"
                  $active={draft.type === "individual"}
                  onClick={() => setDraft({ ...draft, type: "individual" })}
                >
                  Só minha
                </SegmentButton>
                <SegmentButton
                  type="button"
                  $active={draft.type === "family"}
                  onClick={() => setDraft({ ...draft, type: "family" })}
                >
                  Da família
                </SegmentButton>
              </Segmented>
            </Field>
            {draft.type === "family" ? (
              <Muted>
                <UsersThree weight="fill" /> Cobrada de todos: entra na divisão da casa.
              </Muted>
            ) : (
              <>
                <Field>
                  Dividida entre quantas pessoas (contando você)
                  <TextInput
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={20}
                    value={draft.splitCount}
                    onChange={(e) =>
                      setDraft({ ...draft, splitCount: e.target.value })
                    }
                  />
                </Field>
                <Muted>
                  <LockSimple weight="fill" /> Só você vê.
                  {people > 1 &&
                    ` Fica ${money(draftShare)} para cada um.`}
                </Muted>
              </>
            )}
            <CreditCardSelect
              value={draft.creditCardId}
              onChange={(creditCardId) => setDraft({ ...draft, creditCardId })}
              cards={cards}
              current={draft.creditCard}
            />
            <Row $gap="0.75rem">
              <Select
                label="Começa em"
                value={draft.startMonth}
                onChange={(startMonth) =>
                  setDraft({
                    ...draft,
                    startMonth,
                    endMonth:
                      draft.endMonth && draft.endMonth < startMonth ? "" : draft.endMonth,
                  })
                }
                options={monthOptions(
                  shiftMonth(draft.startMonth < month ? draft.startMonth : month, -12),
                  37,
                ).map((m) => ({ value: m, label: shortMonthLabel(m) }))}
              />
              <Select
                label="Prazo (opcional)"
                value={draft.endMonth}
                onChange={(endMonth) => setDraft({ ...draft, endMonth })}
                options={[
                  { value: "", label: "Sem prazo" },
                  ...monthOptions(draft.startMonth, 61).map((m) => ({
                    value: m,
                    label: shortMonthLabel(m),
                  })),
                ]}
              />
            </Row>
            {firstCharge && (
              <Muted>
                <CalendarCheck weight="fill" /> Primeira cobrança em{" "}
                {formatDate(firstCharge)}.
              </Muted>
            )}
            <Row $gap="0.5rem">
              <PillButton
                type="button"
                $variant="ghost"
                $small
                onClick={() =>
                  setDraft({
                    ...draft,
                    endMonth: shiftMonth(draft.startMonth, 11),
                  })
                }
              >
                <CalendarCheck weight="bold" /> Plano anual (12 meses)
              </PillButton>
            </Row>
            <Muted>
              {draft.endMonth
                ? `Aparece todo mês até ${shortMonthLabel(draft.endMonth)}.`
                : "Aparece todo mês até você encerrar."}
            </Muted>
          </Form>
        </Sheet>
      )}
    </AppLayout>
  );
};

export default Subscriptions;
