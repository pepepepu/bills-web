import { useState } from "react";
import {
  CalendarCheck,
  Check,
  Clock,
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
  InfoBanner,
  ItemMain,
  ItemMeta,
  ItemTitle,
  List,
  MoneyInput,
  Muted,
  PillButton,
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
  formatBRL,
  joinMeta,
  parseMoney,
  shiftMonth,
  shortMonthLabel,
  todayISODate,
  toNumber,
} from "../../utils/format";

type Filter = "all" | "family" | "individual";

/** `count` meses seguidos a partir de `from` ("2026-11", "2026-12", ...). */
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
  const [saving, setSaving] = useState(false);
  const { cards, reload: reloadCards } = useCreditCards();

  const items = data ?? [];
  const visible = items.filter((s) => filter === "all" || s.type === filter);
  const total = items.reduce((acc, s) => acc + toNumber(s.amount), 0);
  const pending = items
    .filter((s) => !s.paid)
    .reduce((acc, s) => acc + toNumber(s.amount), 0);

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
  });

  useCreateParam(() => setDraft(newDraft()));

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

  const openEdit = (s: MonthSubscription) =>
    setDraft({
      id: s.id,
      title: s.title,
      amount: formatBRL(s.amount),
      billingDay: String(s.billingDay),
      type: s.type,
      splitCount: String(s.splitCount),
      startMonth: s.startMonth,
      endMonth: s.endMonth ?? "",
      creditCardId: s.creditCardId ?? "",
      creditCard: s.creditCard ?? null,
    });

  const toggle = (s: MonthSubscription) =>
    run(
      () => toggleSubscription(s.id, month),
      s.paid ? "Voltou para pendente" : `${s.title} paga`,
    );

  /** Para de cobrar a partir deste mês (os meses anteriores ficam). */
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
      ...creditCardChange(draft.creditCardId, draft.creditCard?.id, !!draft.id),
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
  const draftShare = draft ? parseMoney(draft.amount) / people : 0;

  const today = todayISODate();
  const dueToday = items
    .filter((s) => !s.paid && s.dueDate.slice(0, 10) === today)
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
            <strong>{formatBRL(total)}</strong>
          </Stat>
          <Stat $highlight>
            <small>
              <Clock weight="fill" /> Falta pagar
            </small>
            <strong>{formatBRL(pending)}</strong>
          </Stat>
        </TotalsGrid>
      )}

      <TodayCard items={dueToday} />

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
                return (
                  <SwipeRow
                    key={s.id}
                    done={s.paid}
                    onEdit={() => openEdit(s)}
                    onDelete={() => remove(s)}
                  >
                    <CheckButton
                      $checked={s.paid}
                      aria-label={s.paid ? "Desmarcar pagamento" : "Marcar como pago"}
                      onClick={() => toggle(s)}
                    >
                      {s.paid && <Check weight="bold" />}
                    </CheckButton>
                    <ItemMain onClick={() => openEdit(s)}>
                      <ItemTitle $done={s.paid}>{s.title}</ItemTitle>
                      <ItemMeta>
                        <span>
                          {joinMeta(
                            `Dia ${s.billingDay}`,
                            s.type === "family" ? "Família" : "Só minha",
                            s.type === "individual" &&
                              s.splitCount > 1 &&
                              `÷${s.splitCount} · ${formatBRL(s.shareAmount)} cada`,
                            s.endMonth && `até ${shortMonthLabel(s.endMonth)}`,
                            !mine && s.ownerMember && `de ${s.ownerMember.name.split(" ")[0]}`,
                          )}
                        </span>
                        {s.creditCard && <BankBadge bank={s.creditCard.bank} />}
                      </ItemMeta>
                    </ItemMain>
                    <Amount>{formatBRL(s.amount)}</Amount>
                  </SwipeRow>
                );
              })}
            </List>
          )}
        </Card>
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
                  $variant="outline"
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
                    ` Fica ${formatBRL(draftShare)} para cada um.`}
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
              <Field>
                Começa em
                <Select
                  required
                  value={draft.startMonth}
                  onChange={(e) => {
                    const startMonth = e.target.value;
                    setDraft({
                      ...draft,
                      startMonth,
                      // prazo antes do início não faz sentido
                      endMonth:
                        draft.endMonth && draft.endMonth < startMonth
                          ? ""
                          : draft.endMonth,
                    });
                  }}
                >
                  {monthOptions(
                    shiftMonth(
                      draft.startMonth < month ? draft.startMonth : month,
                      -12,
                    ),
                    37,
                  ).map((m) => (
                    <option key={m} value={m}>
                      {shortMonthLabel(m)}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field>
                Prazo (opcional)
                <Select
                  value={draft.endMonth}
                  onChange={(e) =>
                    setDraft({ ...draft, endMonth: e.target.value })
                  }
                >
                  <option value="">Sem prazo</option>
                  {monthOptions(draft.startMonth, 61).map((m) => (
                    <option key={m} value={m}>
                      {shortMonthLabel(m)}
                    </option>
                  ))}
                </Select>
              </Field>
            </Row>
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
