import { useState } from "react";
import {
  CalendarCheck,
  Check,
  CheckCircle,
  Clock,
  HandArrowDown,
  HourglassMedium,
  Plus,
  Storefront,
  Trash,
  WarningCircle,
  WhatsappLogo,
} from "@phosphor-icons/react";
import {
  AppLayout,
  Amount,
  Badge,
  Card,
  CardTitle,
  CheckButton,
  Chip,
  Chips,
  DateInput,
  EmptyState,
  ErrorBanner,
  Field,
  Form,
  ItemMain,
  ItemTitle,
  List,
  ListItem,
  Loading,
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
  TotalsGrid,
  TotalsSkeleton,
  type Tone,
} from "../../components";
import { useAsync } from "../../hooks/useAsync";
import { useAuth } from "../../hooks/useAuth";
import { useCreateParam } from "../../hooks/useCreateParam";
import { useMonth } from "../../hooks/useMonth";
import { useSheetState } from "../../hooks/useSheetState";
import { useToast } from "../../hooks/useToast";
import type {
  Receivable,
  ReceivableInput,
  ReceivableKind,
  ReceivablePaymentMethod,
  ReceivableStatus,
} from "../../interfaces/finance";
import {
  createReceivable,
  deleteReceivable,
  listReceivables,
  payReceivable,
  toggleReceivableInstallment,
  updateReceivable,
} from "../../services/receivableServices";
import {
  cycleRange,
  dateInputToISO,
  formatBRL,
  formatDate,
  isoToDateInput,
  parseMoney,
  todayISODate,
  toNumber,
} from "../../utils/format";

/* ---------- Textos ---------- */

const statusLabel: Record<ReceivableKind, Record<ReceivableStatus, string>> = {
  personal: {
    open: "Pendente",
    partial: "Pendente",
    paid: "Pago",
    overdue: "Atrasado",
  },
  sale: {
    open: "Em aberto",
    partial: "Parcialmente pago",
    paid: "Pago",
    overdue: "Atrasado",
  },
};

const statusTone: Record<ReceivableStatus, Tone> = {
  open: "neutral",
  partial: "warning",
  paid: "success",
  overdue: "danger",
};

const methodLabel: Record<ReceivablePaymentMethod, string> = {
  pix: "Pix",
  cash: "Dinheiro",
  card: "Cartão",
  boleto: "Boleto",
  other: "Outro",
};

/* ---------- Telefone ---------- */

const onlyDigits = (v: string) => v.replace(/\D/g, "");

/** "82999999999" -> "(82) 99999-9999" (aceita digitação parcial). */
const maskPhone = (value: string) => {
  const d = onlyDigits(value).slice(0, 11);
  if (d.length <= 2) return d ? `(${d}` : "";
  const ddd = d.slice(0, 2);
  const rest = d.slice(2);
  const split = rest.length > 8 ? 5 : 4;
  if (rest.length <= split) return `(${ddd}) ${rest}`;
  return `(${ddd}) ${rest.slice(0, split)}-${rest.slice(split)}`;
};

/** Link do WhatsApp com a cobrança (não duplica o 55). */
const whatsappLink = (r: Receivable) => {
  const digits = onlyDigits(r.debtorPhone ?? "");
  const phone =
    digits.startsWith("55") && digits.length >= 12 ? digits : `55${digits}`;
  const next = r.nextDueDate
    ? ` O próximo vencimento é ${formatDate(r.nextDueDate)}.`
    : "";
  const text =
    `Oi, ${r.debtorName}! Tudo bem? Passando para lembrar de ${r.title}: ` +
    `ainda falta ${formatBRL(r.remainingAmount)}.${next}`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
};

/** "Parcela 2/6 · faltam 4" */
const installmentText = (r: Receivable) => {
  const left = r.installmentTotal - r.paidCount;
  if (r.installmentTotal <= 1) return left ? "À vista" : "Pago";
  if (r.paidCount === 0) return `${r.installmentTotal} parcelas`;
  if (left === 0) return `${r.installmentTotal}/${r.installmentTotal} pagas`;
  return `Parcela ${r.paidCount}/${r.installmentTotal} · faltam ${left}`;
};

/* ---------- Formulário ---------- */

type Draft = {
  id?: string;
  kind: ReceivableKind;
  debtorName: string;
  phone: string;
  title: string;
  amount: string;
  discount: string;
  saleDate: string;
  paymentMethod: ReceivablePaymentMethod | "";
  firstDueDate: string;
  split: boolean;
  installmentTotal: string;
  paidInstallments: string;
  notes: string;
  /** Já há parcela paga: valor e parcelas não mudam mais. */
  locked: boolean;
};

const newDraft = (kind: ReceivableKind): Draft => ({
  kind,
  debtorName: "",
  phone: "",
  title: "",
  amount: "",
  discount: "",
  saleDate: kind === "sale" ? todayISODate() : "",
  paymentMethod: "",
  firstDueDate: todayISODate(),
  split: false,
  installmentTotal: "2",
  paidInstallments: "0",
  notes: "",
  locked: false,
});

const toDraft = (r: Receivable): Draft => ({
  id: r.id,
  kind: r.kind,
  debtorName: r.debtorName,
  phone: maskPhone(r.debtorPhone ?? ""),
  title: r.title,
  amount: formatBRL(r.originalAmount),
  discount: toNumber(r.discount) ? formatBRL(r.discount) : "",
  saleDate: isoToDateInput(r.saleDate),
  paymentMethod: r.paymentMethod ?? "",
  firstDueDate: isoToDateInput(r.installments[0]?.dueDate),
  split: r.installmentTotal > 1,
  installmentTotal: String(Math.max(2, r.installmentTotal)),
  paidInstallments: String(r.paidCount),
  notes: r.notes ?? "",
  locked: r.paidCount > 0,
});

/* ---------- Tela ---------- */

const Receivables = () => {
  const { user } = useAuth();
  const { month } = useMonth();
  const toast = useToast();
  const seller = !!user?.sellerMode;
  const [tabState, setTab] = useState<ReceivableKind>("personal");
  // Sem modo vendedor, só "Quem me deve".
  const tab: ReceivableKind = seller ? tabState : "personal";

  const { data, loading, error, reload } = useAsync(
    () => listReceivables(tab),
    [tab],
    "receivables",
  );
  const [draft, setDraft, closing] = useSheetState<Draft>();
  const [detailId, setDetailId, detailClosing] = useSheetState<string>();
  const [saving, setSaving] = useState(false);

  const items = data ?? [];
  const detail = items.find((r) => r.id === detailId) ?? null;

  const today = todayISODate();
  const { start, end } = cycleRange(month);
  const open = items.flatMap((r) => r.installments.filter((i) => !i.paidAt));
  const sumOf = (list: { amount: number | string }[]) =>
    list.reduce((acc, i) => acc + toNumber(i.amount), 0);
  const toReceive = items.reduce((acc, r) => acc + r.remainingAmount, 0);
  const received = items.reduce((acc, r) => acc + r.receivedAmount, 0);
  const dueThisMonth = sumOf(
    open.filter((i) => {
      const day = i.dueDate.slice(0, 10);
      return day >= start && day <= end;
    }),
  );
  const overdue = sumOf(open.filter((i) => i.dueDate.slice(0, 10) < today));

  const openNew = () => setDraft(newDraft(tab));
  useCreateParam(openNew);

  const run = async (fn: () => Promise<unknown>, success?: string) => {
    setSaving(true);
    try {
      await fn();
      await reload();
      if (success) toast.success(success);
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro inesperado.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const isSale = draft?.kind === "sale";
  const original = draft ? parseMoney(draft.amount) : 0;
  const discount = draft && isSale ? parseMoney(draft.discount) : 0;
  const finalAmount = Math.max(0, original - discount);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    if (original <= 0) {
      toast.error("Informe um valor maior que zero.");
      return;
    }
    if (discount >= original) {
      toast.error("O desconto deve ser menor que o valor.");
      return;
    }
    const phone = onlyDigits(draft.phone);
    if (phone && (phone.length < 10 || phone.length > 11)) {
      toast.error("Telefone incompleto. Ex: (82) 99999-9999");
      return;
    }
    if (!draft.firstDueDate) {
      toast.error("Informe o vencimento.");
      return;
    }
    const total = draft.split
      ? Math.min(60, Math.max(1, Math.trunc(Number(draft.installmentTotal)) || 1))
      : 1;
    const paid = Math.min(
      total,
      Math.max(0, Math.trunc(Number(draft.paidInstallments)) || 0),
    );

    const descriptive = {
      kind: draft.kind,
      debtorName: draft.debtorName.trim(),
      debtorPhone: phone || null,
      title: draft.title.trim(),
      saleDate: isSale ? dateInputToISO(draft.saleDate) : null,
      paymentMethod: isSale && draft.paymentMethod ? draft.paymentMethod : null,
      notes: draft.notes.trim() || null,
    };
    const financial = {
      originalAmount: original,
      discount,
      firstDueDate: dateInputToISO(draft.firstDueDate) as string,
      installmentTotal: total,
    };

    const ok = await run(
      () =>
        draft.id
          ? updateReceivable(
              draft.id,
              draft.locked ? descriptive : { ...descriptive, ...financial },
            )
          : createReceivable({
              ...descriptive,
              ...financial,
              paidInstallments: paid,
            } as ReceivableInput),
      draft.id ? "Cobrança atualizada" : "Cobrança adicionada",
    );
    if (ok) setDraft(null);
  };

  const remove = (r: Receivable) =>
    run(() => deleteReceivable(r.id), "Cobrança excluída");

  const kindTitle = tab === "sale" ? "Vendas" : "Quem me deve";

  return (
    <AppLayout
      onRefresh={reload}
      title="A receber"
      action={
        <PillButton $small onClick={openNew}>
          <Plus weight="bold" /> Nova
        </PillButton>
      }
    >
      {seller && (
        <Chips>
          <Chip $active={tab === "personal"} onClick={() => setTab("personal")}>
            Quem me deve
          </Chip>
          <Chip $active={tab === "sale"} onClick={() => setTab("sale")}>
            Vendas
          </Chip>
        </Chips>
      )}

      {loading && !data ? (
        <TotalsSkeleton count={4} />
      ) : (
        <TotalsGrid>
          <Stat $highlight>
            <small>
              <HandArrowDown weight="fill" /> A receber
            </small>
            <strong>{formatBRL(toReceive)}</strong>
          </Stat>
          <Stat>
            <small>
              <CheckCircle weight="fill" /> Já recebido
            </small>
            <strong>{formatBRL(received)}</strong>
          </Stat>
          <Stat>
            <small>
              <CalendarCheck weight="fill" /> Falta no mês
            </small>
            <strong>{formatBRL(dueThisMonth)}</strong>
          </Stat>
          <Stat>
            <small>
              <WarningCircle weight="fill" /> Atrasado
            </small>
            <strong>{formatBRL(overdue)}</strong>
          </Stat>
        </TotalsGrid>
      )}

      {error && <ErrorBanner>{error}</ErrorBanner>}

      <Card>
        <CardTitle
          icon={
            tab === "sale" ? (
              <Storefront weight="fill" />
            ) : (
              <HandArrowDown weight="fill" />
            )
          }
          tone={tab === "sale" ? "warning" : "indigo"}
        >
          {kindTitle}
        </CardTitle>
        {items.length > 0 && (
          <Muted>
            Toque para ver as parcelas. Arraste para o lado para editar ou
            excluir.
          </Muted>
        )}
        {loading && !data ? (
          <Loading />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<HandArrowDown weight="duotone" />}
            tone="indigo"
            title={tab === "sale" ? "Nenhuma venda a receber" : "Ninguém te deve"}
            action={
              <PillButton $variant="outline" $small onClick={openNew}>
                <Plus weight="bold" /> Adicionar
              </PillButton>
            }
          >
            {tab === "sale"
              ? "Lance suas vendas a prazo e acompanhe cada parcela."
              : "Emprestou dinheiro? Anote aqui e cobre pelo WhatsApp."}
          </EmptyState>
        ) : (
          <List>
            {items.map((r) => (
              <SwipeRow
                key={r.id}
                done={r.status === "paid"}
                onEdit={() => setDraft(toDraft(r))}
                onDelete={() => remove(r)}
              >
                <ItemMain onClick={() => setDetailId(r.id)}>
                  <ItemTitle $done={r.status === "paid"}>
                    {r.debtorName}
                  </ItemTitle>
                  <Muted>{r.title}</Muted>
                  <Row>
                    <Badge $tone={statusTone[r.status]}>
                      {statusLabel[r.kind][r.status]}
                    </Badge>
                    {r.kind === "personal" && r.status === "partial" && (
                      <Muted>
                        {r.paidCount}/{r.installmentTotal} pagas
                      </Muted>
                    )}
                    <Muted>{installmentText(r)}</Muted>
                  </Row>
                  {r.nextDueDate && (
                    <Muted>
                      <Clock weight="bold" /> Próximo: {formatDate(r.nextDueDate)}
                    </Muted>
                  )}
                </ItemMain>
                <Amount $tone={r.status === "overdue" ? "danger" : undefined}>
                  {formatBRL(r.remainingAmount)}
                </Amount>
              </SwipeRow>
            ))}
          </List>
        )}
      </Card>

      {/* Detalhe: parcelas, baixa e cobrança */}
      {detail && (
        <Sheet
          title={detail.debtorName}
          onClose={() => setDetailId(null)}
          closing={detailClosing}
        >
          <Muted>
            {detail.title} · {formatBRL(detail.amount)}
            {toNumber(detail.discount) > 0 &&
              ` (desconto de ${formatBRL(detail.discount)})`}
            {detail.paymentMethod && ` · ${methodLabel[detail.paymentMethod]}`}
          </Muted>
          <TotalsGrid>
            <Stat>
              <small>
                <CheckCircle weight="fill" /> Recebido
              </small>
              <strong>{formatBRL(detail.receivedAmount)}</strong>
            </Stat>
            <Stat $highlight>
              <small>
                <HourglassMedium weight="fill" /> Falta
              </small>
              <strong>{formatBRL(detail.remainingAmount)}</strong>
            </Stat>
          </TotalsGrid>

          <List>
            {detail.installments.map((i) => {
              const late = !i.paidAt && i.dueDate.slice(0, 10) < today;
              return (
                <ListItem key={i.id} $done={!!i.paidAt}>
                  <CheckButton
                    $checked={!!i.paidAt}
                    disabled={saving}
                    aria-label={i.paidAt ? "Estornar parcela" : "Dar baixa"}
                    onClick={() =>
                      run(
                        () => toggleReceivableInstallment(detail.id, i.id),
                        i.paidAt ? "Parcela estornada" : "Parcela recebida",
                      )
                    }
                  >
                    {i.paidAt && <Check weight="bold" />}
                  </CheckButton>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <ItemTitle $done={!!i.paidAt}>
                      Parcela {i.number}/{detail.installmentTotal}
                    </ItemTitle>
                    <Row>
                      <Muted>Vence {formatDate(i.dueDate)}</Muted>
                      {late && <Badge $tone="danger">Atrasada</Badge>}
                      {i.paidAt && (
                        <Badge $tone="success">
                          Pago em {formatDate(i.paidAt).slice(0, 5)}
                        </Badge>
                      )}
                    </Row>
                  </div>
                  <Amount>{formatBRL(i.amount)}</Amount>
                </ListItem>
              );
            })}
          </List>

          {detail.notes && <Muted>{detail.notes}</Muted>}

          {detail.status !== "paid" && (
            <PillButton
              type="button"
              $full
              disabled={saving}
              onClick={() =>
                run(() => payReceivable(detail.id), "Tudo marcado como pago")
              }
            >
              <CheckCircle weight="bold" /> Marcar tudo como pago
            </PillButton>
          )}
          {detail.debtorPhone && detail.status !== "paid" && (
            <PillButton
              as="a"
              href={whatsappLink(detail)}
              target="_blank"
              rel="noopener noreferrer"
              $variant="ghost"
              $full
            >
              <WhatsappLogo weight="fill" /> Cobrar no WhatsApp
            </PillButton>
          )}
          <PillButton
            type="button"
            $variant="outline"
            $full
            disabled={saving}
            onClick={() => {
              setDetailId(null);
              setDraft(toDraft(detail));
            }}
          >
            Editar
          </PillButton>
        </Sheet>
      )}

      {/* Criar / editar */}
      {draft && (
        <Sheet
          title={
            draft.id
              ? "Editar cobrança"
              : isSale
                ? "Nova venda"
                : "Alguém te deve"
          }
          onClose={() => setDraft(null)}
          closing={closing}
        >
          <Form onSubmit={save} disabled={saving}>
            <Field>
              {isSale ? "Cliente" : "Nome"}
              <TextInput
                required
                placeholder="Nome da pessoa"
                maxLength={120}
                value={draft.debtorName}
                onChange={(e) =>
                  setDraft({ ...draft, debtorName: e.target.value })
                }
              />
            </Field>
            <Field>
              Telefone (opcional)
              <TextInput
                type="tel"
                inputMode="numeric"
                placeholder="(82) 99999-9999"
                value={draft.phone}
                onChange={(e) =>
                  setDraft({ ...draft, phone: maskPhone(e.target.value) })
                }
              />
            </Field>
            <Field>
              {isSale ? "Produto" : "Motivo"}
              <TextInput
                required
                placeholder={
                  isSale ? "Ex: Bolo de pote, Kit 3 peças" : "Ex: Empréstimo, Mercado"
                }
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              />
            </Field>

            {draft.locked && (
              <Muted>
                Já há parcela paga: valor, desconto, vencimento e parcelas não
                mudam mais. Para refazer, estorne as parcelas pagas.
              </Muted>
            )}

            <Row $gap="0.75rem">
              <Field>
                Valor
                <MoneyInput
                  required
                  disabled={draft.locked}
                  value={draft.amount}
                  onChange={(amount) => setDraft({ ...draft, amount })}
                />
              </Field>
              {isSale && (
                <Field>
                  Desconto (R$)
                  <MoneyInput
                    disabled={draft.locked}
                    value={draft.discount}
                    onChange={(d) => setDraft({ ...draft, discount: d })}
                  />
                </Field>
              )}
            </Row>
            {isSale && discount > 0 && (
              <Muted>
                Valor final: <b>{formatBRL(finalAmount)}</b>
              </Muted>
            )}

            {isSale && (
              <Row $gap="0.75rem">
                <Field>
                  Data da venda
                  <DateInput
                    aria-label="Data da venda"
                    value={draft.saleDate}
                    onChange={(saleDate) => setDraft({ ...draft, saleDate })}
                  />
                </Field>
                <Field>
                  Pagamento
                  <Select
                    value={draft.paymentMethod}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        paymentMethod: e.target.value as Draft["paymentMethod"],
                      })
                    }
                  >
                    <option value="">Escolha</option>
                    {(Object.keys(methodLabel) as ReceivablePaymentMethod[]).map(
                      (m) => (
                        <option key={m} value={m}>
                          {methodLabel[m]}
                        </option>
                      ),
                    )}
                  </Select>
                </Field>
              </Row>
            )}

            <Field>
              {draft.split ? "1º vencimento" : "Vencimento"}
              <DateInput
                aria-label="Vencimento"
                disabled={draft.locked}
                value={draft.firstDueDate}
                onChange={(firstDueDate) => setDraft({ ...draft, firstDueDate })}
              />
            </Field>

            <Field as="div">
              Parcelado?
              <Segmented>
                <SegmentButton
                  type="button"
                  disabled={draft.locked}
                  $active={!draft.split}
                  onClick={() => setDraft({ ...draft, split: false })}
                >
                  À vista
                </SegmentButton>
                <SegmentButton
                  type="button"
                  disabled={draft.locked}
                  $active={draft.split}
                  onClick={() => setDraft({ ...draft, split: true })}
                >
                  Parcelado
                </SegmentButton>
              </Segmented>
            </Field>
            {draft.split && (
              <>
                <Row $gap="0.75rem">
                  <Field>
                    Total de parcelas
                    <TextInput
                      type="number"
                      inputMode="numeric"
                      min={2}
                      max={60}
                      disabled={draft.locked}
                      value={draft.installmentTotal}
                      onChange={(e) =>
                        setDraft({ ...draft, installmentTotal: e.target.value })
                      }
                    />
                  </Field>
                  {!draft.id && (
                    <Field>
                      Já pagas
                      <TextInput
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={Number(draft.installmentTotal) || 60}
                        value={draft.paidInstallments}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            paidInstallments: e.target.value,
                          })
                        }
                      />
                    </Field>
                  )}
                </Row>
                {Number(draft.installmentTotal) > 1 && finalAmount > 0 && (
                  <Muted>
                    {draft.installmentTotal}x de cerca de{" "}
                    {formatBRL(finalAmount / Number(draft.installmentTotal))},
                    uma por mês.
                  </Muted>
                )}
              </>
            )}

            <Field>
              Observações (opcional)
              <TextInput
                placeholder="Algo para lembrar"
                value={draft.notes}
                onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
              />
            </Field>

            <PillButton type="submit" $full>
              {saving ? "Salvando..." : "Salvar"}
            </PillButton>
          </Form>
          {draft.id && (
            <PillButton
              type="button"
              $variant="outline"
              $full
              disabled={saving}
              onClick={async () => {
                if (
                  await run(
                    () => deleteReceivable(draft.id as string),
                    "Cobrança excluída",
                  )
                )
                  setDraft(null);
              }}
            >
              <Trash weight="bold" /> Excluir
            </PillButton>
          )}
        </Sheet>
      )}
    </AppLayout>
  );
};

export default Receivables;
