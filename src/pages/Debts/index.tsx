import { useRef, useState } from "react";
import { useSheetState } from "../../hooks/useSheetState";
import { useToast } from "../../hooks/useToast";
import {
  ArrowBendUpRight,
  CalendarPlus,
  Check,
  Clock,
  Copy,
  CreditCard,
  HandCoins,
  LockSimple,
  Plus,
  StackPlus,
  Trash,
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
  Chip,
  Chips,
  TabPanel,
  EmptyState,
  ErrorBanner,
  ListSkeleton,
  Field,
  Form,
  IconButton,
  ItemMain,
  ItemMeta,
  ItemTitle,
  InfoBanner,
  List,
  DatePicker,
  MoneyInput,
  Muted,
  PillButton,
  RetryBanner,
  Row,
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
import { useMembers } from "../../hooks/useMembers";
import { useMonth } from "../../hooks/useMonth";
import { useCreditCards } from "../../hooks/useCreditCards";
import type { CreditCardRef } from "../../interfaces/creditCard";
import { cardLimitError, creditCardChange } from "../../utils/creditCards";
import type { Debt, DebtStatus, DebtType } from "../../interfaces/finance";
import {
  createDebt,
  deleteDebt,
  listDebts,
  postponeDebt,
  rolloverDebt,
  updateDebt,
} from "../../services/debtServices";
import {
  dateInputToISO,
  debtInstallment,
  formatBRL,
  isoToDateInput,
  joinInstallment,
  joinMeta,
  nextMonthDate,
  monthLabel,
  parseMoney,
  shiftMonth,
  shortDate,
  shortMonthLabel,
  sumMoney,
  todayISODate,
  toNumber,
} from "../../utils/format";
import {
  debtStatusLabel,
  debtStatusTone,
  isDebtActive,
  isDebtPaid,
} from "../../utils/status";
import { useMoney } from "../../hooks/useMoney";

type Draft = {
  id?: string;
  name: string;
  current: string;
  total: string;
  amount: string;
  dueDate: string;
  type: DebtType;
  status: DebtStatus;
  creditorName: string;
  creditorPixKey: string;
  creditCardId: string;
  creditCard: CreditCardRef | null;
  paidByMemberId: string;
};

const needsPayer = (draft: Draft) =>
  !!draft.id &&
  draft.type === "family" &&
  draft.status === "paid" &&
  !draft.creditCardId;

const copyPix = async (
  key: string,
  toast: { success: (m: string) => void; error: (m: string) => void },
) => {
  try {
    await navigator.clipboard.writeText(key);
    toast.success("Chave Pix copiada");
  } catch {
    toast.error("Não deu pra copiar. Segure a chave para copiar.");
  }
};

const Debts = () => {
  const { month } = useMonth();
  const { user } = useAuth();
  const [tab, setTab] = useState<DebtType>("family");
  const { data, loading, error, reload } = useAsync(
    () => listDebts(month),
    [month],
    "debts",
  );
  const [draft, setDraft, closing] = useSheetState<Draft>();
  const [paying, setPaying, payClosing] = useSheetState<{
    debt: Debt;
    payerId: string;
  }>();
  const members = useMembers();
  const toast = useToast();
  const money = useMoney();
  const [postponeTo, setPostponeTo] = useState("");
  const {
    cards,
    loading: cardsLoading,
    failed: cardsFailed,
    reload: reloadCards,
  } = useCreditCards();

  const all = data ?? [];
  const items = all
    .filter((d) => d.type === tab)
    .sort((a, b) =>
      (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999"),
    );
  const active = items.filter(isDebtActive);
  const total = sumMoney(active.map((d) => d.amount));
  const open = sumMoney(
    active
      .filter((d) => !isDebtPaid(d) && !d.creditCardId)
      .map((d) => d.amount),
  );
  const onCard = sumMoney(
    active.filter((d) => d.creditCardId).map((d) => d.amount),
  );

  const [saving, setSaving] = useState(false);
  const running = useRef(false);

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

  const newDraft = (): Draft => ({
    name: "",
    current: "",
    total: "",
    amount: "",
    dueDate: "",
    type: tab,
    status: "open",
    creditorName: "",
    creditorPixKey: "",
    creditCardId: "",
    creditCard: null,
    paidByMemberId: "",
  });

  useCreateParam(() => setDraft(newDraft()));

  const openEdit = (d: Debt) => {
    const inst = debtInstallment(d);
    setPostponeTo("");
    setDraft({
      id: d.id,
      name: inst.name,
      current: inst.current ? String(inst.current) : "",
      total: inst.total ? String(inst.total) : "",
      amount: formatBRL(d.amount),
      dueDate: isoToDateInput(d.dueDate),
      type: d.type,
      status: d.status,
      creditorName: d.creditorName ?? "",
      creditorPixKey: d.creditorPixKey ?? "",
      creditCardId: d.creditCardId ?? "",
      creditCard: d.creditCard ?? null,
      paidByMemberId: d.paidByMemberId ?? "",
    });
  };

  const markPaid = (d: Debt, paidByMemberId?: string) =>
    run(
      () =>
        updateDebt(d.id, {
          status: "paid",
          ...(paidByMemberId ? { paidByMemberId } : {}),
        }),
      `${debtInstallment(d).name} paga`,
    );

  const toggle = (d: Debt) => {
    if (isDebtPaid(d)) {
      return run(
        () => updateDebt(d.id, { status: "open" }),
        "Voltou para em aberto",
      );
    }
    if (d.type !== "family" || d.creditCardId) return markPaid(d);
    if (members.length < 2) return markPaid(d, members[0]?.id);
    return setPaying({ debt: d, payerId: user?.id ?? "" });
  };

  const confirmPayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (paying && (await markPaid(paying.debt, paying.payerId))) setPaying(null);
  };

  const editing = draft?.id ? all.find((d) => d.id === draft.id) : undefined;
  const installments =
    draft && !draft.id
      ? Math.max(1, (Number(draft.total) || 0) - (Number(draft.current) || 0) + 1)
      : 1;
  const limitError = draft
    ? cardLimitError(
        cards,
        draft.creditCardId,
        parseMoney(draft.amount) *
          (Number(draft.current) && Number(draft.total) ? installments : 1),
        editing && {
          cardId: editing.creditCardId ?? null,
          amount: toNumber(editing.amount),
          counted: isDebtActive(editing),
        },
      )
    : undefined;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft || limitError) return;
    const current = Number(draft.current) || null;
    const totalInst = Number(draft.total) || null;
    if ((current === null) !== (totalInst === null)) {
      toast.error("Preencha a parcela atual e o total de parcelas.");
      return;
    }
    if (current && totalInst && current > totalInst) {
      toast.error("A parcela atual não pode ser maior que o total.");
      return;
    }
    const editingDebt = draft.id ? all.find((d) => d.id === draft.id) : undefined;
    const legacyTitle =
      editingDebt && debtInstallment(editingDebt).legacy && current;
    const payload = {
      title: legacyTitle
        ? joinInstallment(draft.name, current, totalInst)
        : draft.name.trim(),
      ...(draft.id
        ? {}
        : { installmentNumber: current, installmentTotal: totalInst }),
      creditorName: draft.creditorName.trim() || null,
      creditorPixKey: draft.creditorPixKey.trim() || null,
      amount: parseMoney(draft.amount),
      type: draft.type,
      debtorMemberId: draft.type === "individual" ? user?.id : null,
      dueDate: dateInputToISO(draft.dueDate),
      status: draft.status,
      ...(needsPayer(draft)
        ? { paidByMemberId: draft.paidByMemberId || null }
        : {}),
      targetMonth: month,
      ...creditCardChange(draft.creditCardId, draft.creditCard?.id, !!draft.id),
    };
    const remaining = current && totalInst ? totalInst - current : 0;
    const ok = await run(
      () => (draft.id ? updateDebt(draft.id, payload) : createDebt(payload)),
      draft.id
        ? "Dívida atualizada"
        : remaining > 0
          ? `Dívida adicionada até ${monthLabel(shiftMonth(month, remaining))}`
          : "Dívida adicionada",
    );
    if (ok) setDraft(null);
  };

  const postpone = async () => {
    if (!draft?.id || !postponeTo) return;
    const iso = dateInputToISO(postponeTo) as string;
    if (await run(() => postponeDebt(draft.id as string, iso), "Pagamento adiado"))
      setDraft(null);
  };

  const rollover = async () => {
    if (!draft?.id) return;
    if (
      await run(
        () => rolloverDebt(draft.id as string, shiftMonth(month, 1)),
        `Passou para ${monthLabel(shiftMonth(month, 1))}`,
      )
    )
      setDraft(null);
  };

  const nextInstallment = async (d: Debt) => {
    const inst = debtInstallment(d);
    if (!inst.current || !inst.total || inst.current >= inst.total) return;
    const card = cards.find((c) => c.id === d.creditCardId);
    if (d.creditCardId && cardsFailed) {
      toast.error("Os cartões não carregaram. Tente de novo antes de lançar.");
      return;
    }
    return run(() =>
      createDebt({
        title: joinInstallment(inst.name, inst.current! + 1, inst.total),
        amount: toNumber(d.amount),
        type: d.type,
        debtorMemberId: d.debtorMemberId,
        dueDate: nextMonthDate(d.dueDate),
        status: "open",
        targetMonth: shiftMonth(d.targetMonth, 1),
        creditorName: d.creditorName,
        creditorPixKey: d.creditorPixKey,
        ...(card ? { creditCardId: card.id } : {}),
      }),
      `Parcela ${inst.current + 1}/${inst.total} lançada`,
    );
  };

  const missingPayer = (d: Debt) =>
    d.type === "family" &&
    isDebtPaid(d) &&
    !d.creditCardId &&
    !d.paidByMemberId;

  const editingInst = editing ? debtInstallment(editing) : null;
  const hasFollowing =
    !!editingInst &&
    !editingInst.legacy &&
    !!editingInst.current &&
    !!editingInst.total &&
    editingInst.current < editingInst.total;
  const lastMonth =
    hasFollowing && editing && editingInst?.current && editingInst.total
      ? shiftMonth(
          editing.targetMonth,
          editingInst.total - editingInst.current,
        )
      : null;

  const today = todayISODate();
  const dueToday = all
    .filter(
      (d) =>
        isDebtActive(d) &&
        !isDebtPaid(d) &&
        !d.creditCardId &&
        d.dueDate?.slice(0, 10) === today,
    )
    .map((d) => ({
      id: d.id,
      kind: "debt" as const,
      title: debtInstallment(d).name,
      amount: toNumber(d.amount),
      onOpen: () => openEdit(d),
      onPay: () => toggle(d),
    }));

  return (
    <AppLayout
      onRefresh={reload}
      title="Dívidas"
      action={
        <PillButton $small onClick={() => setDraft(newDraft())}>
          <Plus weight="bold" /> Nova
        </PillButton>
      }
    >
      <TodayCard items={dueToday} />

      {cardsFailed && (
        <RetryBanner busy={cardsLoading} onRetry={reloadCards}>
          Os cartões não carregaram. Vincular ou trocar de cartão fica
          indisponível até tentar de novo.
        </RetryBanner>
      )}

      <Chips>
        <Chip $active={tab === "family"} onClick={() => setTab("family")}>
          Da casa
        </Chip>
        <Chip
          $active={tab === "individual"}
          onClick={() => setTab("individual")}
        >
          Pessoais
        </Chip>
      </Chips>

      <TabPanel key={tab}>
        {loading && !data ? (
          <TotalsSkeleton count={2} />
        ) : (
          <TotalsGrid>
          <Stat>
            <small>
              <HandCoins weight="fill" /> Total de dívidas
            </small>
            <strong>{money(total)}</strong>
          </Stat>
          <Stat $highlight>
            <small>
              <Clock weight="fill" /> Falta pagar
            </small>
            <strong>{money(open)}</strong>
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

        {error && <ErrorBanner>{error}</ErrorBanner>}

        {tab === "individual" && (
          <InfoBanner>
            <LockSimple weight="fill" />
            <span>Suas dívidas pessoais só aparecem para você.</span>
          </InfoBanner>
        )}

        <Card>
          <CardTitle>
            {tab === "family" ? "Dívidas da casa" : "Minhas dívidas"}
          </CardTitle>
          {loading && !data ? (
            <ListSkeleton rows={3} />
          ) : items.length === 0 ? (
            <EmptyState
              icon={<HandCoins />}
              title="Nenhuma dívida neste mês"
            >
              Parcelas de empréstimos, cartões e acordos aparecem aqui. Para
              lançar uma, toque em Nova.
            </EmptyState>
          ) : (
            <List>
              {items.map((d) => {
                const paid = isDebtPaid(d);
                const inst = debtInstallment(d);
                const moved = d.status === "rolled_over";
                return (
                  <SwipeRow
                    key={d.id}
                    done={paid || moved}
                    onEdit={() => openEdit(d)}
                    onDelete={() =>
                      run(() => deleteDebt(d.id), "Dívida excluída")
                    }
                  >
                    <CheckButton
                      $checked={paid}
                      disabled={moved}
                      aria-label={paid ? "Desmarcar pagamento" : "Marcar como pago"}
                      onClick={() => toggle(d)}
                    >
                      {paid && <Check weight="bold" />}
                    </CheckButton>
                    <ItemMain onClick={() => openEdit(d)}>
                      <ItemTitle $done={paid}>{inst.name}</ItemTitle>
                      <ItemMeta>
                        <span>
                          {joinMeta(
                            !!inst.current && `${inst.current}/${inst.total}`,
                            d.dueDate && shortDate(d.dueDate),
                            d.creditorName && `para ${d.creditorName}`,
                            d.status !== "open" &&
                              debtStatusTone(d.status) !== "danger" &&
                              debtStatusLabel[d.status],
                            d.paidByMember && `${d.paidByMember.name} pagou`,
                            missingPayer(d) && "sem quem pagou",
                          )}
                        </span>
                        {d.creditCard && <BankBadge bank={d.creditCard.bank} />}
                        {d.status !== "open" && debtStatusTone(d.status) === "danger" && (
                          <Badge $tone="danger">{debtStatusLabel[d.status]}</Badge>
                        )}
                      </ItemMeta>
                    </ItemMain>
                    {d.creditorPixKey && (
                      <IconButton
                        type="button"
                        aria-label={`Copiar chave Pix de ${d.creditorName || "quem recebe"}`}
                        onClick={() => copyPix(d.creditorPixKey as string, toast)}
                      >
                        <Copy weight="bold" />
                      </IconButton>
                    )}
                    <Amount>{money(d.amount)}</Amount>
                  </SwipeRow>
                );
              })}
            </List>
          )}
        </Card>
      </TabPanel>

      {paying && (
        <Sheet
          title="Quem pagou?"
          onClose={() => !saving && setPaying(null)}
          closing={payClosing}
          footer={
            <PillButton type="submit" form="payer-form" $full disabled={saving}>
              {saving ? "Salvando..." : "Marcar como paga"}
            </PillButton>
          }
        >
          <Form id="payer-form" onSubmit={confirmPayer} disabled={saving}>
            <Select
              label="Quem pagou"
              value={paying.payerId}
              onChange={(payerId) => setPaying({ ...paying, payerId })}
              options={members.map((m) => ({ value: m.id, label: m.name }))}
            />
            <Muted>
              {debtInstallment(paying.debt).name} entra no rateio a favor de
              quem pagou.
            </Muted>
          </Form>
        </Sheet>
      )}

      {draft && (
        <Sheet
          title={draft.id ? "Editar dívida" : "Nova dívida"}
          onClose={() => setDraft(null)}
          closing={closing}
          footer={
            <>
              <PillButton type="submit" form="debt-form" $full disabled={saving || !!limitError}>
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
                      await run(
                        () => deleteDebt(draft.id as string),
                        hasFollowing ? "Parcela excluída" : "Dívida excluída",
                      )
                    )
                      setDraft(null);
                  }}
                >
                  <Trash weight="bold" />{" "}
                  {hasFollowing ? "Excluir só esta parcela" : "Excluir"}
                </PillButton>
              )}
              {draft.id && hasFollowing && (
                <PillButton
                  type="button"
                  $variant="danger"
                  $full
                  disabled={saving}
                  onClick={async () => {
                    if (
                      await run(
                        () => deleteDebt(draft.id as string, "following"),
                        "Parcelas excluídas",
                      )
                    )
                      setDraft(null);
                  }}
                >
                  <Trash weight="bold" /> Excluir esta e as próximas
                </PillButton>
              )}
            </>
          }
        >
          <Form id="debt-form" onSubmit={save} disabled={saving}>
            <Field>
              Descrição
              <TextInput
                required
                minLength={2}
                placeholder="Ex: Empréstimo, cartão, conserto"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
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
              <DatePicker
                label="Data limite"
                value={draft.dueDate}
                onChange={(dueDate) => setDraft({ ...draft, dueDate })}
              />
            </Row>
            {draft.id && editingInst && !editingInst.legacy ? (
              editingInst.current && (
                <Muted>
                  Parcela {editingInst.current}/{editingInst.total}
                  {lastMonth && ` · vai até ${shortMonthLabel(lastMonth)}`}
                  {hasFollowing &&
                    ". Mudanças na descrição, valor e Pix valem para as próximas parcelas em aberto."}
                </Muted>
              )
            ) : (
              <>
                <Row $gap="0.75rem">
                  <Field>
                    Parcela atual
                    <TextInput
                      type="number"
                      inputMode="numeric"
                      min={1}
                      placeholder="-"
                      value={draft.current}
                      onChange={(e) =>
                        setDraft({ ...draft, current: e.target.value })
                      }
                    />
                  </Field>
                  <Field>
                    Total de parcelas
                    <TextInput
                      type="number"
                      inputMode="numeric"
                      min={1}
                      placeholder="-"
                      value={draft.total}
                      onChange={(e) =>
                        setDraft({ ...draft, total: e.target.value })
                      }
                    />
                  </Field>
                </Row>
                {!draft.id &&
                  Number(draft.current) > 0 &&
                  Number(draft.total) > Number(draft.current) && (
                    <Muted>
                      As parcelas {Number(draft.current) + 1} a {draft.total} já
                      entram nos próximos meses, até{" "}
                      {monthLabel(
                        shiftMonth(
                          month,
                          Number(draft.total) - Number(draft.current),
                        ),
                      )}
                      .
                    </Muted>
                  )}
              </>
            )}
            <Field>
              Para quem (opcional)
              <TextInput
                placeholder="Nome de quem vai receber"
                maxLength={120}
                value={draft.creditorName}
                onChange={(e) =>
                  setDraft({ ...draft, creditorName: e.target.value })
                }
              />
            </Field>
            <Field>
              Chave Pix (opcional)
              <Row $gap="0.5rem">
                <TextInput
                  placeholder="CPF, e-mail, celular ou aleatória"
                  maxLength={140}
                  autoCapitalize="off"
                  autoCorrect="off"
                  spellCheck={false}
                  style={{ flex: 1, minWidth: 0 }}
                  value={draft.creditorPixKey}
                  onChange={(e) =>
                    setDraft({ ...draft, creditorPixKey: e.target.value })
                  }
                />
                {draft.creditorPixKey.trim() && (
                  <IconButton
                    type="button"
                    aria-label="Copiar chave Pix"
                    onClick={(e) => {
                      e.preventDefault();
                      copyPix(draft.creditorPixKey.trim(), toast);
                    }}
                  >
                    <Copy weight="bold" />
                  </IconButton>
                )}
              </Row>
            </Field>
            <CreditCardSelect
              value={draft.creditCardId}
              onChange={(creditCardId) => setDraft({ ...draft, creditCardId })}
              cards={cards}
              current={draft.creditCard}
              error={limitError}
              hideEmpty
            />
            <Select<DebtType>
              label="De quem é"
              value={draft.type}
              onChange={(type) => setDraft({ ...draft, type })}
              options={[
                { value: "family", label: "Da casa" },
                { value: "individual", label: "Pessoal", description: "Só minha" },
              ]}
            />
            {draft.type === "individual" && (
              <Muted>
                <LockSimple weight="fill" /> Fica no seu nome e só você vê.
              </Muted>
            )}
            {draft.id && (
              <Select<DebtStatus>
                label="Situação"
                value={draft.status}
                onChange={(status) =>
                  setDraft({
                    ...draft,
                    status,
                    paidByMemberId:
                      status === "paid" && draft.status !== "paid"
                        ? draft.paidByMemberId || (user?.id ?? "")
                        : draft.paidByMemberId,
                  })
                }
                options={(Object.keys(debtStatusLabel) as DebtStatus[]).map((s) => ({
                  value: s,
                  label: debtStatusLabel[s],
                }))}
              />
            )}
            {needsPayer(draft) && (
              <Select
                label="Quem pagou"
                placeholder="Escolha quem pagou"
                value={draft.paidByMemberId}
                onChange={(paidByMemberId) =>
                  setDraft({ ...draft, paidByMemberId })
                }
                options={members.map((m) => ({ value: m.id, label: m.name }))}
              />
            )}
          </Form>

          {editing && editing.status !== "rolled_over" && (
            <Card>
              <CardTitle>
                Não vai dar pra pagar agora?
              </CardTitle>
              <Row $gap="0.5rem" $justify="space-between">
                <DatePicker
                  aria-label="Nova data"
                  disabled={saving}
                  value={postponeTo}
                  onChange={setPostponeTo}
                />
                <PillButton
                  type="button"
                  $variant="ghost"
                  $small
                  disabled={saving || !postponeTo}
                  onClick={postpone}
                >
                  <CalendarPlus weight="bold" /> Adiar
                </PillButton>
              </Row>
              <PillButton
                type="button"
                $variant="ghost"
                $full
                disabled={saving}
                onClick={rollover}
              >
                <ArrowBendUpRight weight="bold" /> Passar para{" "}
                {monthLabel(shiftMonth(month, 1))}
              </PillButton>
              {editingInst?.legacy &&
                editingInst.current &&
                editingInst.total &&
                editingInst.current < editingInst.total && (
                  <PillButton
                    type="button"
                    $variant="ghost"
                    $full
                    disabled={saving}
                    onClick={async () => {
                      if (await nextInstallment(editing)) setDraft(null);
                    }}
                  >
                    <StackPlus weight="bold" /> Lançar parcela {editingInst.current + 1}/
                    {editingInst.total} no próximo mês
                  </PillButton>
                )}
            </Card>
          )}
        </Sheet>
      )}
    </AppLayout>
  );
};

export default Debts;
