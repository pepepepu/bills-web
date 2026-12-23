import { useState } from "react";
import styled from "styled-components";
import { Lightning } from "@phosphor-icons/react";
import { getBank } from "../../config/banks";
import type { CreditCard, PayableCard } from "../../interfaces/creditCard";
import { useToast } from "../../hooks/useToast";
import { payCreditCard } from "../../services/creditCards";
import { numeric, typography } from "../../styles/typography";
import { monthParts } from "../../utils/creditCards";
import {
  dateInputToISO,
  formatBRL,
  monthLabel,
  parseMoney,
  todayISODate,
} from "../../utils/format";
import DatePicker from "./DatePicker";
import Textarea from "./Textarea";
import MoneyInput from "./MoneyInput";
import Sheet from "./Sheet";
import {
  Field,
  Form,
  GroupLabel,
  InsetGroup,
  InsetRow,
  PillButton,
  Row,
} from "./ui";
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
  const [amount, setAmount] = useState(
    card.monthlyRemaining > 0 ? formatBRL(card.monthlyRemaining) : "",
  );
  const [paidAt, setPaidAt] = useState(todayISODate());
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const value = parseMoney(amount);
  const nextAvailable = Math.min(card.limit, card.availableLimit + value);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (value <= 0) {
      toast.error("Informe o valor a pagar.");
      return;
    }
    setSaving(true);
    try {
      const { year, month: m } = monthParts(month);
      const result = await payCreditCard(card.id, {
        amount: value,
        month: m,
        year,
        ...(paidAt ? { paidAt: dateInputToISO(paidAt) as string } : {}),
        ...(note.trim() ? { note: note.trim() } : {}),
      });
      await onPaid(result.card);
      toast.success(`Pagamento de ${money(value)} registrado`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro inesperado.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet
      title={`Pagar ${bank.name}`}
      onClose={onClose}
      closing={closing}
      footer={
        <PillButton type="submit" form="pay-card-form" $full disabled={saving || value <= 0}>
          {saving ? "Registrando..." : "Registrar pagamento"}
        </PillButton>
      }
    >
      <Form id="pay-card-form" onSubmit={save} disabled={saving}>
        <Field>
          Valor a pagar
          <MoneyInput autoFocus value={amount} onChange={setAmount} />
        </Field>
        {card.monthlyRemaining > 0 && (
          <Row $gap="0.5rem">
            <PillButton
              type="button"
              $variant="ghost"
              $small
              onClick={() => setAmount(formatBRL(card.monthlyRemaining))}
            >
              <Lightning weight="fill" /> Falta pagar {money(card.monthlyRemaining)}
            </PillButton>
          </Row>
        )}
        <DatePicker label="Data" title="Data do pagamento" value={paidAt} onChange={setPaidAt} />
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
        <GroupLabel>Impacto em {monthLabel(month)}</GroupLabel>
        <InsetGroup>
          <InsetRow>
            <span>Dinheiro disponível no mês</span>
            <Negative>- {money(value)}</Negative>
          </InsetRow>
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
