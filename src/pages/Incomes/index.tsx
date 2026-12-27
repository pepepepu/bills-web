import { useState } from "react";
import {
  ArrowCircleDown,
  Briefcase,
  Check,
  Copy,
  Coins,
  House,
  Plus,
  Sparkle,
  Ticket,
  Wallet,
} from "@phosphor-icons/react";
import {
  AppLayout,
  Amount,
  Card,
  CardAction,
  CardTitle,
  CheckButton,
  Chip,
  DatePicker,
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
  MoneyInput,
  Muted,
  PillButton,
  Row,
  Segmented,
  SegmentButton,
  Sheet,
  Stat,
  SwipeRow,
  Switch,
  TextInput,
  TotalsGrid,
  TotalsSkeleton,
} from "../../components";
import { useAsync } from "../../hooks/useAsync";
import { useAuth } from "../../hooks/useAuth";
import { useCreateParam } from "../../hooks/useCreateParam";
import { useMonth } from "../../hooks/useMonth";
import { useSheetState } from "../../hooks/useSheetState";
import { useToast } from "../../hooks/useToast";
import type { Income, IncomeKind } from "../../interfaces/finance";
import {
  getMonthIncome,
  informPastIncome,
  updateMe,
} from "../../services/houseServices";
import {
  copyIncomes,
  createIncome,
  deleteIncome,
  listIncomes,
  toggleIncome,
  updateIncome,
} from "../../services/incomeServices";
import { sumIncomes } from "../../utils/cashflow";
import {
  dateInputToISO,
  formatBRL,
  isoToDateInput,
  joinMeta,
  monthLabel,
  parseMoney,
  shiftMonth,
  shortDate,
  toNumber,
} from "../../utils/format";
import { useMoney } from "../../hooks/useMoney";

const incomeKindLabel: Record<IncomeKind, string> = {
  salary: "Salário",
  extra: "Extra",
  voucher: "Vale",
};

const kindIcon = {
  salary: <Briefcase weight="fill" />,
  extra: <Sparkle weight="fill" />,
  voucher: <Ticket weight="fill" />,
};

type Draft = {
  id?: string;
  title: string;
  amount: string;
  received: boolean;
  kind: IncomeKind;
  /** Entrada da casa. */
  isShared: boolean;
  /** Previsão de entrada ("aaaa-mm-dd" ou ""). */
  expectedDate: string;
  /** Quem lançou (na edição). */
  memberId?: string;
};

const emptyDraft: Draft = {
  title: "",
  amount: "",
  received: false,
  kind: "salary",
  isShared: false,
  expectedDate: "",
};

type Scope = "mine" | "house";

const Incomes = () => {
  const { month } = useMonth();
  const { user, updateUser } = useAuth();
  const [scope, setScope] = useState<Scope>("mine");
  const { data, loading, error, reload } = useAsync(
    () => listIncomes(month, scope),
    [month, scope],
    "incomes",
  );
  const [draft, setDraft, closing] = useSheetState<Draft>();
  const [incomeDraft, setIncomeDraft, incomeClosing] = useSheetState<string>();
  const [saving, setSaving] = useState(false);
  const toast = useToast();
  const money = useMoney();
  const items = data ?? [];
  const totals = sumIncomes(items);
  // Entradas da casa não contam na contribuição de ninguém.
  const mineExtras = sumIncomes(
    items.filter((i) => i.memberId === user?.id && !i.isShared),
  ).extra;
  const monthIncome = useAsync(
    () => getMonthIncome(month),
    [month],
    "month-income",
  );
  const ofMonth = monthIncome.data;
  const base = toNumber(ofMonth?.amount ?? user?.monthlyIncome);
  const pastMonth = !!ofMonth?.past;
  /** Nova entrada: já marcada como da casa se o chip "Da casa" estiver ativo. */
  const openNew = () =>
    setDraft({ ...emptyDraft, isShared: scope === "house" });

  useCreateParam(openNew);

  const run = async (fn: () => Promise<unknown>, success?: string) => {
    try {
      await fn();
      await reload();
      if (success) toast.success(success);
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro inesperado.");
      return false;
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const payload = {
      title: draft.title.trim(),
      amount: parseMoney(draft.amount),
      received: draft.received,
      kind: draft.kind,
      billingMonth: month,
      isShared: draft.isShared,
      expectedDate: dateInputToISO(draft.expectedDate),
    };
    if (payload.amount <= 0) {
      toast.error("Informe um valor maior que zero.");
      return;
    }
    setSaving(true);
    const ok = await run(
      () =>
        draft.id ? updateIncome(draft.id, payload) : createIncome(payload),
      draft.id ? "Entrada atualizada" : "Entrada adicionada",
    );
    setSaving(false);
    if (ok) setDraft(null);
  };

  const toggle = (item: Income) =>
    run(
      () => toggleIncome(item.id),
      item.received ? undefined : `${item.title} entrou`,
    );

  const openEdit = (item: Income) =>
    setDraft({
      id: item.id,
      title: item.title,
      amount: formatBRL(item.amount),
      received: item.received,
      kind: item.kind,
      isShared: !!item.isShared,
      expectedDate: isoToDateInput(item.expectedDate),
      memberId: item.memberId,
    });

  const copyPrevious = () =>
    run(async () => {
      const { copied } = await copyIncomes(shiftMonth(month, -1), month);
      toast.info(
        copied
          ? `${copied} entradas fixas copiadas`
          : "O mês anterior não tem salário nem vale seu",
      );
    });

  const saveBaseIncome = async (e: React.FormEvent) => {
    e.preventDefault();
    if (incomeDraft === null) return;
    setSaving(true);
    try {
      if (pastMonth) {
        await informPastIncome(month, parseMoney(incomeDraft));
        toast.success(`Renda de ${monthLabel(month)} informada`);
      } else {
        const updated = await updateMe({
          monthlyIncome: parseMoney(incomeDraft),
        });
        updateUser({ monthlyIncome: toNumber(updated.monthlyIncome) });
        toast.success(
          updated.incomeFrom
            ? `Renda fixa atualizada a partir de ${monthLabel(updated.incomeFrom)}`
            : "Renda fixa atualizada",
        );
      }
      await monthIncome.reload();
      setIncomeDraft(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro inesperado.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout
      onRefresh={() => Promise.all([reload(), monthIncome.reload()])}
      title="Entradas"
      action={
        <PillButton $small onClick={openNew}>
          <Plus weight="bold" /> Nova
        </PillButton>
      }
    >
      <Chips>
        <Chip $active={scope === "mine"} onClick={() => setScope("mine")}>
          Minhas
        </Chip>
        <Chip $active={scope === "house"} onClick={() => setScope("house")}>
          Da casa
        </Chip>
      </Chips>

      <TabPanel key={scope}>
        {loading && !data ? (
          <TotalsSkeleton count={2} />
        ) : (
          <TotalsGrid>
            <Stat>
              <small>
                <Coins weight="fill" /> Total bruto
              </small>
              <strong>{money(totals.gross)}</strong>
            </Stat>
            <Stat $highlight>
              <small>
                <Wallet weight="fill" /> Total líquido
              </small>
              <strong>{money(totals.net)}</strong>
            </Stat>
          </TotalsGrid>
        )}

        {scope === "mine" && (
        <Card>
          <CardTitle
            action={
              (ofMonth?.editable ?? true) && (
                <CardAction
                  type="button"
                  onClick={() => setIncomeDraft(base ? formatBRL(base) : "")}
                >
                  {ofMonth?.estimated ? "Informar" : "Editar"}
                </CardAction>
              )
            }
          >
            Minha contribuição
          </CardTitle>
          <Row $justify="space-between">
            <Muted>
              {ofMonth?.estimated ? "Renda fixa estimada" : "Renda fixa"}
            </Muted>
            <Amount>{money(base)}</Amount>
          </Row>
          <Row $justify="space-between">
            <Muted>Extras deste mês</Muted>
            <Amount $tone="success">+ {money(mineExtras)}</Amount>
          </Row>
          <Row $justify="space-between">
            <strong>Conta no rateio</strong>
            <Amount>{money(base + mineExtras)}</Amount>
          </Row>
        </Card>
        )}

        {error && <ErrorBanner>{error}</ErrorBanner>}

        <Card>
          <CardTitle
            subtitle={
              items.length > 0 &&
              `Já entrou ${money(totals.received)} de ${money(totals.net)}.`
            }
          >
            {scope === "mine" ? "Minhas entradas" : "Entradas da casa"}
          </CardTitle>
          {loading && !data ? (
            <ListSkeleton rows={3} />
          ) : items.length === 0 ? (
            <EmptyState
              icon={<ArrowCircleDown />}
              title={scope === "mine" ? "Nenhuma entrada neste mês" : "Nenhuma entrada da casa"}
              action={
                scope === "mine" && (
                  <PillButton $variant="outline" $small onClick={copyPrevious}>
                    <Copy weight="bold" /> Copiar do mês anterior
                  </PillButton>
                )
              }
            >
              {scope === "mine"
                ? "Lance salário, vales e extras em Nova, ou copie as entradas do mês anterior."
                : "Entradas que são da casa, e não de alguém. Qualquer morador pode lançar e editar."}
            </EmptyState>
          ) : (
            <List>
              {items.map((item) => {
                // Entrada da casa: qualquer morador mexe.
                const mine = item.memberId === user?.id || !!item.isShared;
                return (
                  <SwipeRow
                    key={item.id}
                    done={item.received}
                    disabled={!mine}
                    onEdit={() => openEdit(item)}
                    onDelete={() =>
                      run(() => deleteIncome(item.id), "Entrada excluída")
                    }
                  >
                    <CheckButton
                      $checked={item.received}
                      disabled={!mine}
                      aria-label={
                        item.received
                          ? "Marcar como não entrou"
                          : "Marcar como entrou"
                      }
                      onClick={() => toggle(item)}
                    >
                      {item.received && <Check weight="bold" />}
                    </CheckButton>
                    <ItemMain
                      disabled={!mine}
                      onClick={() => mine && openEdit(item)}
                    >
                      <ItemTitle>{item.title}</ItemTitle>
                      <ItemMeta>
                        <span>
                          {joinMeta(
                            incomeKindLabel[item.kind],
                            item.expectedDate && `Cai em ${shortDate(item.expectedDate)}`,
                            item.received ? "Entrou" : "Aguardando",
                            scope === "house" && item.member && `por ${item.member.name}`,
                          )}
                        </span>
                      </ItemMeta>
                    </ItemMain>
                    <Amount $tone="success">{money(item.amount)}</Amount>
                  </SwipeRow>
                );
              })}
            </List>
          )}
        </Card>
      </TabPanel>

      {draft && (
        <Sheet
          title={draft.id ? "Editar entrada" : "Nova entrada"}
          onClose={() => setDraft(null)}
          closing={closing}
          footer={
            <>
              <PillButton type="submit" form="income-form" $full disabled={saving}>
                {saving ? "Salvando..." : "Salvar"}
              </PillButton>
            </>
          }
        >
          <Form id="income-form" onSubmit={save} disabled={saving}>
            <Field>
              Descrição
              <TextInput
                required
                minLength={2}
                placeholder="Ex: Salário, Freela, Venda"
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              />
            </Field>
            <Field>
              Valor
              <MoneyInput
                required
                value={draft.amount}
                onChange={(amount) => setDraft({ ...draft, amount })}
              />
            </Field>
            <Field as="div">
              Tipo
              <Segmented>
                {(Object.keys(incomeKindLabel) as IncomeKind[]).map((k) => (
                  <SegmentButton
                    key={k}
                    type="button"
                    $active={draft.kind === k}
                    onClick={() => setDraft({ ...draft, kind: k })}
                  >
                    {kindIcon[k]}
                    {incomeKindLabel[k]}
                  </SegmentButton>
                ))}
              </Segmented>
              <Muted>
                {draft.kind === "extra"
                  ? "Soma na sua renda e na sua contribuição da casa deste mês."
                  : draft.kind === "voucher"
                    ? "Entra no bruto, mas fica fora do líquido."
                    : "Seu salário fixo. A renda fixa do rateio fica no seu perfil."}
              </Muted>
            </Field>
            <DatePicker
              label="Previsão de entrada (opcional)"
              clearable
              value={draft.expectedDate}
              onChange={(expectedDate) => setDraft({ ...draft, expectedDate })}
            />
            <Field as="div">
              <Row $justify="space-between">
                <span>
                  <House weight="fill" /> Entrada da casa
                </span>
                <Switch
                  on={draft.isShared}
                  label="Entrada da casa"
                  disabled={!!draft.id && draft.memberId !== user?.id}
                  onChange={(isShared) => setDraft({ ...draft, isShared })}
                />
              </Row>
              <Muted>
                {draft.isShared
                  ? "Da casa: qualquer morador edita e fica fora da sua contribuição."
                  : "Sua entrada pessoal: só você edita."}
              </Muted>
            </Field>
            <Field as="div">
              Entrou?
              <Segmented>
                <SegmentButton
                  type="button"
                  $active={!draft.received}
                  onClick={() => setDraft({ ...draft, received: false })}
                >
                  Ainda não
                </SegmentButton>
                <SegmentButton
                  type="button"
                  $active={draft.received}
                  onClick={() => setDraft({ ...draft, received: true })}
                >
                  Sim
                </SegmentButton>
              </Segmented>
            </Field>
          </Form>
        </Sheet>
      )}

      {incomeDraft !== null && (
        <Sheet
          title={
            pastMonth ? `Renda de ${monthLabel(month)}` : "Renda fixa mensal"
          }
          onClose={() => setIncomeDraft(null)}
          closing={incomeClosing}
          footer={
            <>
              <PillButton type="submit" form="base-income-form" $full disabled={saving}>
                {saving ? "Salvando..." : "Salvar renda"}
              </PillButton>
            </>
          }
        >
          <Form id="base-income-form" onSubmit={saveBaseIncome} disabled={saving}>
            <Field>
              {pastMonth
                ? "Quanto era sua renda fixa"
                : "Quanto você recebe por mês"}
              <MoneyInput
                required
                value={incomeDraft}
                onChange={(v) => setIncomeDraft(v)}
              />
            </Field>
            <Muted>
              {pastMonth
                ? "Vale deste mês até o próximo com renda registrada."
                : 'Os meses anteriores não mudam. Valores variáveis você lança como entrada "Extra" em cada mês.'}
            </Muted>
          </Form>
        </Sheet>
      )}
    </AppLayout>
  );
};

export default Incomes;
