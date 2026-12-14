import { useState } from "react";
import { useSheetState } from "../../hooks/useSheetState";
import { useToast } from "../../hooks/useToast";
import {
  Check,
  Copy,
  Funnel,
  Plus,
  Receipt,
  Clock,
} from "@phosphor-icons/react";
import { useCreateParam } from "../../hooks/useCreateParam";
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
  ItemMain,
  ItemMeta,
  ItemTitle,
  List,
  DateInput,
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
import { useCreditCards } from "../../hooks/useCreditCards";
import { useMembers } from "../../hooks/useMembers";
import type { CreditCardRef } from "../../interfaces/creditCard";
import { creditCardChange } from "../../utils/creditCards";
import { useMonth } from "../../hooks/useMonth";
import type {
  Expense,
  ExpenseFrequency,
  ExpenseStatus,
} from "../../interfaces/finance";
import {
  createExpense,
  deleteExpense,
  listExpenses,
  updateExpense,
} from "../../services/expenseServices";
import {
  dateInputToISO,
  formatBRL,
  isoToDateInput,
  joinMeta,
  parseMoney,
  shiftMonth,
  shortDate,
  todayISODate,
  toNumber,
} from "../../utils/format";
import { expenseStatusLabel, isExpensePaid } from "../../utils/status";

type Filter = "all" | "pending" | "paid";

type Draft = {
  id?: string;
  title: string;
  amount: string;
  dueDate: string;
  frequency: ExpenseFrequency;
  isShared: boolean;
  status: ExpenseStatus;
  paidByMemberId: string;
  creditCardId: string;
  creditCard: CreditCardRef | null;
};

const emptyDraft: Draft = {
  title: "",
  amount: "",
  dueDate: "",
  frequency: "monthly",
  isShared: true,
  status: "pending",
  paidByMemberId: "",
  creditCardId: "",
  creditCard: null,
};

const byDueDate = (a: Expense, b: Expense) =>
  (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999");

/** Mesmo dia, um mês depois (para copiar contas fixas). */
const nextMonthISO = (iso: string | null) => {
  if (!iso) return null;
  const d = new Date(iso);
  d.setUTCMonth(d.getUTCMonth() + 1);
  return d.toISOString();
};

const Bills = () => {
  const { month } = useMonth();
  const { user } = useAuth();
  const members = useMembers();
  const { cards, reload: reloadCards } = useCreditCards();
  const { data, loading, error, reload } = useAsync(
    () => listExpenses(month),
    [month],
    "expenses",
  );
  const [filter, setFilter] = useState<Filter>("all");
  const [draft, setDraft, closing] = useSheetState<Draft>();
  const toast = useToast();
  const [saving, setSaving] = useState(false);

  const items = [...(data ?? [])].sort(byDueDate);
  const visible = items.filter((e) =>
    filter === "all"
      ? true
      : filter === "paid"
        ? isExpensePaid(e)
        : !isExpensePaid(e),
  );
  const total = items.reduce((acc, e) => acc + toNumber(e.amount), 0);
  const pending = items
    .filter((e) => !isExpensePaid(e))
    .reduce((acc, e) => acc + toNumber(e.amount), 0);

  useCreateParam(() => setDraft({ ...emptyDraft }));

  const run = async (fn: () => Promise<unknown>, success?: string) => {
    try {
      await fn();
      await Promise.all([reload(), reloadCards()]);
      if (success) toast.success(success);
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro inesperado.");
      return false;
    }
  };

  const toggle = (item: Expense) =>
    run(() =>
      updateExpense(item.id, {
        status: isExpensePaid(item) ? "pending" : "paid_by_pool",
        ...(isExpensePaid(item) ? { paidByMemberId: null } : {}),
      }),
      isExpensePaid(item) ? "Voltou para pendente" : `${item.title} paga`,
    );

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    setSaving(true);
    const paidBy =
      draft.status === "paid_by_member"
        ? draft.paidByMemberId || user?.id || null
        : null;
    const payload = {
      title: draft.title.trim(),
      amount: parseMoney(draft.amount),
      frequency: draft.frequency,
      dueDate: dateInputToISO(draft.dueDate),
      isShared: draft.isShared,
      status: draft.status,
      paidByMemberId: paidBy,
      billingMonth: month,
      ...creditCardChange(draft.creditCardId, draft.creditCard?.id, !!draft.id),
    };
    const ok = await run(
      () => (draft.id ? updateExpense(draft.id, payload) : createExpense(payload)),
      draft.id ? "Conta atualizada" : "Conta adicionada",
    );
    setSaving(false);
    if (ok) setDraft(null);
  };

  const remove = async () => {
    if (!draft?.id) return;
    setSaving(true);
    const ok = await run(
      () => deleteExpense(draft.id as string),
      "Conta excluída",
    );
    setSaving(false);
    if (ok) setDraft(null);
  };

  const copyPrevious = () =>
    run(async () => {
      const previous = await listExpenses(shiftMonth(month, -1), "monthly");
      await Promise.all(
        previous.map((p) =>
          createExpense({
            title: p.title.replace(/\s*\(Atrasado\)/i, ""),
            amount: toNumber(p.amount),
            frequency: p.frequency,
            dueDate: nextMonthISO(p.dueDate),
            isShared: p.isShared,
            status: "pending",
            billingMonth: month,
          }),
        ),
      );
    }, "Contas fixas copiadas");

  const openEdit = (item: Expense) =>
    setDraft({
      id: item.id,
      title: item.title,
      amount: formatBRL(item.amount),
      dueDate: isoToDateInput(item.dueDate),
      frequency: item.frequency,
      isShared: item.isShared,
      status: item.status,
      paidByMemberId: item.paidByMemberId ?? "",
      creditCardId: item.creditCardId ?? "",
      creditCard: item.creditCard ?? null,
    });

  const today = todayISODate();
  const dueToday = items
    .filter((e) => !isExpensePaid(e) && e.dueDate?.slice(0, 10) === today)
    .map((e) => ({
      id: e.id,
      kind: "expense" as const,
      title: e.title,
      amount: toNumber(e.amount),
      onOpen: () => openEdit(e),
      onPay: () => toggle(e),
    }));

  return (
    <AppLayout
      onRefresh={reload}
      title="Contas do mês"
      action={
        <PillButton $small onClick={() => setDraft({ ...emptyDraft })}>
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
            <Receipt weight="fill" /> Total das contas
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
          $active={filter === "pending"}
          onClick={() => setFilter("pending")}
        >
          Pendentes
        </Chip>
        <Chip $active={filter === "paid"} onClick={() => setFilter("paid")}>
          Pagas
        </Chip>
      </Chips>

      <TabPanel key={filter}>
        {error && <ErrorBanner>{error}</ErrorBanner>}

        <Card>
          <CardTitle>
            Contas
          </CardTitle>
          {loading && !data ? (
            <ListSkeleton rows={3} />
          ) : items.length === 0 ? (
            <EmptyState
              icon={<Receipt />}
              title="Nenhuma conta neste mês"
              action={
                <PillButton $variant="outline" $small onClick={copyPrevious}>
                  <Copy weight="bold" /> Copiar contas fixas do mês anterior
                </PillButton>
              }
            >
              Cadastre luz, água, internet e aluguel em Nova, ou copie as
              contas fixas do mês anterior.
            </EmptyState>
          ) : visible.length === 0 ? (
            <EmptyState icon={<Funnel />} title="Nada com esse filtro">
              Nenhuma movimentação encontrada para este filtro. Tente mudar o
              filtro ou navegar para outro mês.
            </EmptyState>
          ) : (
            <List>
              {visible.map((item) => {
                const paid = isExpensePaid(item);
                return (
                  <SwipeRow
                    key={item.id}
                    done={paid}
                    onEdit={() => openEdit(item)}
                    onDelete={() =>
                      run(() => deleteExpense(item.id), "Conta excluída")
                    }
                  >
                    <CheckButton
                      $checked={paid}
                      aria-label={paid ? "Desmarcar pagamento" : "Marcar como pago"}
                      onClick={() => toggle(item)}
                    >
                      {paid && <Check weight="bold" />}
                    </CheckButton>
                    <ItemMain onClick={() => openEdit(item)}>
                      <ItemTitle $done={paid}>{item.title}</ItemTitle>
                      <ItemMeta>
                        <span>
                          {joinMeta(
                            item.dueDate && `Vence ${shortDate(item.dueDate)}`,
                            !item.isShared && "Só minha",
                            item.status === "paid_by_member" &&
                              `${item.paidByMember?.name ?? "Membro"} pagou`,
                          )}
                        </span>
                        {item.creditCard && <BankBadge bank={item.creditCard.bank} />}
                      </ItemMeta>
                    </ItemMain>
                    <Amount>{formatBRL(item.amount)}</Amount>
                  </SwipeRow>
                );
              })}
            </List>
          )}
        </Card>
      </TabPanel>

      {draft && (
        <Sheet
          title={draft.id ? "Editar conta" : "Nova conta"}
          onClose={() => setDraft(null)}
          closing={closing}
          footer={
            <>
              <PillButton type="submit" form="bill-form" $full disabled={saving}>
                {saving ? "Salvando..." : "Salvar"}
              </PillButton>
              {draft.id && (
                <PillButton type="button" $variant="outline" $full onClick={remove}>
                  Excluir
                </PillButton>
              )}
            </>
          }
        >
          <Form id="bill-form" onSubmit={save} disabled={saving}>
            <Field>
              Descrição
              <TextInput
                required
                minLength={2}
                placeholder="Ex: Energia"
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              />
            </Field>
            <Row $gap="0.75rem">
              <Field>
                Valor
                <MoneyInput
                  value={draft.amount}
                  onChange={(amount) => setDraft({ ...draft, amount })}
                />
              </Field>
              <Field>
                Vencimento
                <DateInput
                  value={draft.dueDate}
                  onChange={(dueDate) => setDraft({ ...draft, dueDate })}
                />
              </Field>
            </Row>
            <Field as="div">
              De quem é
              <Segmented>
                <SegmentButton
                  type="button"
                  $active={draft.isShared}
                  onClick={() => setDraft({ ...draft, isShared: true })}
                >
                  Da casa
                </SegmentButton>
                <SegmentButton
                  type="button"
                  $active={!draft.isShared}
                  onClick={() => setDraft({ ...draft, isShared: false })}
                >
                  Só minha
                </SegmentButton>
              </Segmented>
            </Field>
            {!draft.isShared && <Muted>Só você vê esta conta.</Muted>}
            <Field>
              Repete
              <Select
                value={draft.frequency}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    frequency: e.target.value as ExpenseFrequency,
                  })
                }
              >
                <option value="monthly">Todo mês (conta fixa)</option>
                <option value="weekly">Toda semana</option>
                <option value="daily">Todo dia</option>
              </Select>
            </Field>
            <Field>
              Situação
              <Select
                value={draft.status}
                onChange={(e) =>
                  setDraft({ ...draft, status: e.target.value as ExpenseStatus })
                }
              >
                {(Object.keys(expenseStatusLabel) as ExpenseStatus[]).map(
                  (s) => (
                    <option key={s} value={s}>
                      {expenseStatusLabel[s]}
                    </option>
                  ),
                )}
              </Select>
            </Field>
            <CreditCardSelect
              value={draft.creditCardId}
              onChange={(creditCardId) => setDraft({ ...draft, creditCardId })}
              cards={cards}
              current={draft.creditCard}
            />
            {draft.status === "paid_by_member" && (
              <Field>
                Quem pagou
                <Select
                  value={draft.paidByMemberId || user?.id || ""}
                  onChange={(e) =>
                    setDraft({ ...draft, paidByMemberId: e.target.value })
                  }
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </Select>
              </Field>
            )}
          </Form>
        </Sheet>
      )}
    </AppLayout>
  );
};

export default Bills;
