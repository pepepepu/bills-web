import { useRef, useState } from "react";
import styled from "styled-components";
import { Lightning } from "@phosphor-icons/react";
import { getBank } from "../../config/banks";
import type {
  CreditCard,
  PayableCard,
  PaymentExcess,
  PaymentSource,
} from "../../interfaces/creditCard";
import { useToast } from "../../hooks/useToast";
import { ApiError } from "../../services/api";
import { payCreditCard } from "../../services/creditCards";
import { numeric, typography } from "../../styles/typography";
import { monthParts } from "../../utils/creditCards";
import {
  dateInputToISO,
  formatBRL,
  monthLabel,
  monthOfDay,
  parseMoney,
  shortDate,
  sumMoney,
  todayISODate,
} from "../../utils/format";
import DatePicker from "./DatePicker";
import Textarea from "./Textarea";
import MoneyInput from "./MoneyInput";
import Sheet from "./Sheet";
import { Form, Segmented, TextInput } from "./ui";
import {
  Field,
  GroupLabel,
  InsetGroup,
  InsetRow,
  PillButton,
  Row,
  SegmentButton,
} from "./uiStyles";
import { useMoney } from "../../hooks/useMoney";

const Impact = styled.div`
  display: flex;
  flex-direction: column;

  ${InsetRow} {
    ${typography.subhead}
  }

  ${InsetRow} span {
    color: ${({ theme }) => theme.ink.secondary};
    min-width: 0;
  }

  ${InsetRow} strong {
    ${numeric}
    font-weight: 600;
    white-space: nowrap;
    text-align: right;
  }

  small {
    ${typography.footnote}
    ${numeric}
    display: block;
    color: ${({ theme }) => theme.ink.secondary};
  }
`;

const Negative = styled.strong`
  color: ${({ theme }) => theme.semantic.negative};
`;

const Positive = styled.strong`
  color: ${({ theme }) => theme.semantic.positive};
`;

const FieldError = styled.span`
  ${typography.footnote}
  color: ${({ theme }) => theme.semantic.negative};
`;

const newKey = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");

const wasRefused = (err: unknown) =>
  err instanceof ApiError &&
  err.status >= 400 &&
  err.status < 500 &&
  err.status !== 409;

interface PayCreditCardSheetProps {
  card: PayableCard;
  month: string;
  closing?: boolean;
  onClose: () => void;
  onPaid: (card: CreditCard) => void | Promise<unknown>;
}

const PayCreditCardSheet = ({
  card,
  month,
  closing,
  onClose,
  onPaid,
}: PayCreditCardSheetProps) => {
  const toast = useToast();
  const money = useMoney();
  const bank = getBank(card.bank);
  const open =
    card.openInvoice && card.openInvoice.billingMonth > month
      ? card.openInvoice
      : null;
  const invoices = [
    {
      month,
      dueDate: card.dueDate,
      remaining: card.monthlyRemaining,
      excess: card.excessDefault,
    },
    ...(open
      ? [
          {
            month: open.billingMonth,
            dueDate: open.dueDate,
            remaining: open.remaining,
            excess: open.excessDefault,
          },
        ]
      : []),
  ];
  const [target, setTarget] = useState(
    card.monthlyRemaining <= 0 && open && open.remaining > 0
      ? open.billingMonth
      : month,
  );
  const invoice = invoices.find((i) => i.month === target) ?? invoices[0];
  const [excessChoice, setExcessChoice] = useState<PaymentExcess>();
  const [amount, setAmount] = useState(
    invoice.remaining > 0 ? formatBRL(invoice.remaining) : "",
  );
  const [paidAt, setPaidAt] = useState(todayISODate());
  const [note, setNote] = useState("");
  const [source, setSource] = useState<PaymentSource>("own_money");
  const [creditor, setCreditor] = useState("");
  const [description, setDescription] = useState("");
  const [loanDueDate, setLoanDueDate] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const running = useRef(false);
  const idempotencyKey = useRef(newKey());

  const borrowed = source === "borrowed";
  const creditorError =
    borrowed && creditor.trim().length < 2 ? "Informe quem emprestou." : "";
  const loanDueError =
    borrowed && !loanDueDate ? "Informe quando vai devolver." : "";
  const value = parseMoney(amount);
  const loanMonth = borrowed && loanDueDate ? monthOfDay(loanDueDate) : null;
  const registered = sumMoney([
    card.previousRemaining ?? 0,
    ...invoices.filter((i) => i.month <= target).map((i) => i.remaining),
  ]);
  const surplus = Math.max(0, sumMoney([value, -registered]));
  const excess = excessChoice ?? invoice.excess ?? "credit";
  const settled = excess === "settle" ? surplus : 0;
  const nextAvailable = Math.min(
    card.limit,
    sumMoney([card.availableLimit, value, -settled]),
  );

  const pickInvoice = (next: (typeof invoices)[number]) => {
    setTarget(next.month);
    setExcessChoice(undefined);
    setAmount(next.remaining > 0 ? formatBRL(next.remaining) : "");
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (running.current || creditorError || loanDueError) return;
    if (value <= 0) {
      toast.error("Informe o valor a pagar.");
      return;
    }
    running.current = true;
    setSaving(true);
    try {
      const { year, month: m } = monthParts(target);
      const result = await payCreditCard(card.id, {
        amount: value,
        month: m,
        year,
        ...(paidAt ? { paidAt: dateInputToISO(paidAt) as string } : {}),
        ...(note.trim() ? { note: note.trim() } : {}),
        source,
        ...(surplus > 0 ? { excess } : {}),
        ...(borrowed
          ? {
              loan: {
                creditorName: creditor.trim(),
                dueDate: loanDueDate,
                ...(description.trim()
                  ? { description: description.trim() }
                  : {}),
              },
            }
          : {}),
        idempotencyKey: idempotencyKey.current,
      });
      idempotencyKey.current = newKey();
      await onPaid(result.card);
      toast.success(
        borrowed
          ? "Pagamento registrado e dívida criada"
          : `Pagamento de ${money(value)} registrado`,
      );
    } catch (err) {
      if (wasRefused(err)) idempotencyKey.current = newKey();
      toast.error(err instanceof Error ? err.message : "Erro inesperado.");
    } finally {
      running.current = false;
      setSaving(false);
    }
  };

  return (
    <Sheet
      title={`Pagar ${bank.name}`}
      onClose={() => !saving && onClose()}
      closing={closing}
      footer={
        <PillButton type="submit" form="pay-card-form" $full disabled={saving || value <= 0}>
          {saving ? "Registrando..." : "Registrar pagamento"}
        </PillButton>
      }
    >
      <Form id="pay-card-form" onSubmit={save} disabled={saving} noValidate>
        {invoices.length > 1 && (
          <Field as="div">
            Qual fatura
            <Segmented>
              {invoices.map((i) => (
                <SegmentButton
                  key={i.month}
                  type="button"
                  $active={i.month === target}
                  aria-pressed={i.month === target}
                  onClick={() => pickInvoice(i)}
                >
                  Vence {shortDate(i.dueDate)}
                </SegmentButton>
              ))}
            </Segmented>
          </Field>
        )}
        <Field>
          Valor a pagar
          <MoneyInput autoFocus value={amount} onChange={setAmount} />
        </Field>
        {invoice.remaining > 0 && (
          <Row $gap="0.5rem">
            <PillButton
              type="button"
              $variant="ghost"
              $small
              onClick={() => setAmount(formatBRL(invoice.remaining))}
            >
              <Lightning weight="fill" /> Falta pagar {money(invoice.remaining)}
            </PillButton>
          </Row>
        )}
        {surplus > 0 && (
          <Field as="div">
            {money(surplus)} acima do que está registrado
            <Segmented>
              <SegmentButton
                type="button"
                $active={excess === "settle"}
                aria-pressed={excess === "settle"}
                onClick={() => setExcessChoice("settle")}
              >
                Não registrei
              </SegmentButton>
              <SegmentButton
                type="button"
                $active={excess === "credit"}
                aria-pressed={excess === "credit"}
                onClick={() => setExcessChoice("credit")}
              >
                É crédito
              </SegmentButton>
            </Segmented>
            <small>
              {excess === "settle"
                ? "Quita compras antigas que não estão no app, sem gerar crédito."
                : "Abate a próxima fatura."}
            </small>
          </Field>
        )}
        <Field as="div">
          De onde veio o dinheiro
          <Segmented>
            <SegmentButton
              type="button"
              $active={!borrowed}
              onClick={() => setSource("own_money")}
            >
              Meu dinheiro
            </SegmentButton>
            <SegmentButton
              type="button"
              $active={borrowed}
              onClick={() => setSource("borrowed")}
            >
              Emprestado
            </SegmentButton>
          </Segmented>
        </Field>
        {borrowed && (
          <>
            <Field>
              Quem emprestou
              <TextInput
                maxLength={120}
                placeholder="Nome da pessoa ou do banco"
                value={creditor}
                aria-invalid={submitted && !!creditorError}
                onChange={(e) => setCreditor(e.target.value)}
              />
              {submitted && creditorError && (
                <FieldError role="alert">{creditorError}</FieldError>
              )}
            </Field>
            <DatePicker
              label="Devolver até"
              value={loanDueDate}
              error={(submitted && loanDueError) || undefined}
              onChange={setLoanDueDate}
            />
            <Field>
              Descrição da dívida (opcional)
              <TextInput
                maxLength={80}
                placeholder={`Ex.: fatura ${bank.name}`}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </Field>
          </>
        )}
        <DatePicker label="Data do pagamento" value={paidAt} onChange={setPaidAt} />
        <Textarea
          label="Observação (opcional)"
          maxLength={200}
          counter
          placeholder="Ex: Pix da fatura"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </Form>
      <Impact>
        <GroupLabel>Impacto em {monthLabel(target)}</GroupLabel>
        <InsetGroup>
          <InsetRow>
            <span>Dinheiro disponível no mês</span>
            {borrowed && loanMonth !== target ? (
              <strong>Não muda</strong>
            ) : (
              <Negative>- {money(value)}</Negative>
            )}
          </InsetRow>
          {borrowed && (
            <InsetRow>
              <span>
                Nova dívida
                {loanMonth && <small>Em {monthLabel(loanMonth)}</small>}
              </span>
              <strong>{money(value)}</strong>
            </InsetRow>
          )}
          <InsetRow>
            <span>
              Limite disponível ({bank.name})
              <small>Fica {money(nextAvailable)}</small>
            </span>
            <Positive>+ {money(nextAvailable - card.availableLimit)}</Positive>
          </InsetRow>
        </InsetGroup>
      </Impact>
    </Sheet>
  );
};

export default PayCreditCardSheet;
