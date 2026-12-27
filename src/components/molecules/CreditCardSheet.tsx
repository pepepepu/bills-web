import { useState } from "react";
import styled from "styled-components";
import { Archive, Trash, WarningCircle } from "@phosphor-icons/react";
import type { BankSlug } from "../../config/banks";
import type { CreditCard } from "../../interfaces/creditCard";
import { useToast } from "../../hooks/useToast";
import {
  archiveCreditCard,
  createCreditCard,
  deleteCreditCard,
  updateCreditCard,
} from "../../services/creditCards";
import { typography } from "../../styles/typography";
import { formatBRL, parseMoney } from "../../utils/format";
import CreditCard3D from "../CreditCard3D";
import { BankSelect } from "./CreditCardFields";
import MoneyInput from "./MoneyInput";
import Sheet from "./Sheet";
import { Form, TextInput } from "./ui";
import { Field, GroupFootnote, PillButton, Row } from "./uiStyles";

const Preview = styled.div`
  width: 100%;
  max-width: 340px;
  align-self: center;
  padding: 4px 0 8px;
`;

const Hint = styled(GroupFootnote)`
  padding: 0;
  margin-top: -0.6rem;
`;

const Confirm = styled.div`
  display: flex;
  gap: 0.6rem;
  align-items: flex-start;
  ${typography.footnote}
  color: ${({ theme }) => theme.ink.secondary};

  svg {
    flex-shrink: 0;
    font-size: 1.1rem;
    color: ${({ theme }) => theme.semantic.negative};
  }
`;

type Draft = {
  bank: BankSlug;
  limit: string;
  closingDay: string;
  dueDay: string;
  initialUsedLimit: string;
};

const toDraft = (card?: CreditCard | null): Draft =>
  card
    ? {
        bank: card.bank,
        limit: formatBRL(card.limit),
        closingDay: String(card.closingDay),
        dueDay: String(card.dueDay),
        initialUsedLimit: card.initialUsedLimit ? formatBRL(card.initialUsedLimit) : "",
      }
    : {
        bank: "nubank",
        limit: "",
        closingDay: "",
        dueDay: "",
        initialUsedLimit: "",
      };

const validDay = (value: string) => {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= 31 ? n : null;
};

interface CreditCardSheetProps {
  card?: CreditCard | null;
  closing?: boolean;
  onClose: () => void;
  onSaved: (card: CreditCard) => void | Promise<unknown>;
  onDeleted?: (id: string) => void | Promise<unknown>;
  startConfirming?: boolean;
}

const CreditCardSheet = ({
  card,
  closing,
  onClose,
  onSaved,
  onDeleted,
  startConfirming = false,
}: CreditCardSheetProps) => {
  const toast = useToast();
  const [draft, setDraft] = useState<Draft>(() => toDraft(card));
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(startConfirming);

  const archives = !!card?.hasHistory;
  const limit = parseMoney(draft.limit);
  const initialUsed = parseMoney(draft.initialUsedLimit);
  const used = card
    ? Math.max(0, card.usedLimit - card.initialUsedLimit + initialUsed)
    : initialUsed;
  const available = Math.max(0, limit - used);
  const over = Math.max(0, used - limit);

  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const closingDay = validDay(draft.closingDay);
    const dueDay = validDay(draft.dueDay);
    if (limit <= 0) {
      toast.error("Informe o limite total do cartão.");
      return;
    }
    if (!closingDay || !dueDay) {
      toast.error("Os dias de fechamento e vencimento vão de 1 a 31.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        bank: draft.bank,
        limit,
        closingDay,
        dueDay,
        initialUsedLimit: initialUsed,
      };
      const saved = card
        ? await updateCreditCard(card.id, payload)
        : await createCreditCard(payload);
      await onSaved(saved);
      toast.success(card ? "Cartão atualizado" : "Cartão adicionado");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro inesperado.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!card) return;
    setSaving(true);
    try {
      await (archives ? archiveCreditCard(card.id) : deleteCreditCard(card.id));
      await onDeleted?.(card.id);
      toast.success(archives ? "Cartão arquivado" : "Cartão excluído");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro inesperado.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet
      title={card ? "Editar cartão" : "Novo cartão"}
      onClose={onClose}
      closing={closing}
      footer={
        confirming ? (
          <>
            <Confirm>
              <WarningCircle weight="fill" />
              <span>
                {archives
                  ? "O cartão sai das suas escolhas e do limite. Faturas e pagamentos continuam guardados, e você pode reativar quando quiser."
                  : "O cartão será excluído. Ele ainda não tem nenhum lançamento."}
              </span>
            </Confirm>
            <PillButton
              type="button"
              $variant={archives ? "primary" : "danger"}
              $full
              disabled={saving}
              onClick={remove}
            >
              {archives ? <Archive weight="bold" /> : <Trash weight="bold" />}
              {saving
                ? "Aguarde..."
                : archives
                  ? "Arquivar cartão"
                  : "Excluir cartão"}
            </PillButton>
            <PillButton
              type="button"
              $variant="ghost"
              $full
              disabled={saving}
              onClick={() => setConfirming(false)}
            >
              Cancelar
            </PillButton>
          </>
        ) : (
          <>
            <PillButton type="submit" form="credit-card-form" $full disabled={saving}>
              {saving ? "Salvando..." : "Salvar"}
            </PillButton>
            {card && onDeleted && (
              <PillButton
                type="button"
                $variant={archives ? "ghost" : "danger"}
                $full
                disabled={saving}
                onClick={() => setConfirming(true)}
              >
                {archives ? <Archive weight="bold" /> : <Trash weight="bold" />}
                {archives ? "Arquivar cartão" : "Excluir cartão"}
              </PillButton>
            )}
          </>
        )
      }
    >
      <Preview>
        <CreditCard3D
          bank={draft.bank}
          limit={limit}
          availableLimit={available}
          usedLimit={used}
          overLimit={over}
          closingDay={validDay(draft.closingDay)}
          dueDay={validDay(draft.dueDay)}
        />
      </Preview>
      <Form id="credit-card-form" onSubmit={save} disabled={saving}>
        <BankSelect value={draft.bank} onChange={(bank) => set({ bank })} />
        <Field>
          Limite total
          <MoneyInput
            required
            value={draft.limit}
            onChange={(value) => set({ limit: value })}
          />
        </Field>
        <Row $gap="0.75rem">
          <Field>
            Dia de fechamento
            <TextInput
              type="number"
              inputMode="numeric"
              required
              min={1}
              max={31}
              placeholder="Ex: 3"
              value={draft.closingDay}
              onChange={(e) => set({ closingDay: e.target.value })}
            />
          </Field>
          <Field>
            Dia de vencimento
            <TextInput
              type="number"
              inputMode="numeric"
              required
              min={1}
              max={31}
              placeholder="Ex: 10"
              value={draft.dueDay}
              onChange={(e) => set({ dueDay: e.target.value })}
            />
          </Field>
        </Row>
        <Field>
          Limite já utilizado (opcional)
          <MoneyInput
            value={draft.initialUsedLimit}
            onChange={(value) => set({ initialUsedLimit: value })}
          />
        </Field>
        <Hint>
          {card && initialUsed !== card.initialUsedLimit
            ? "Este valor é o que você devia antes de cadastrar o cartão. Mudar altera o saldo das faturas antigas."
            : "O que você devia no cartão antes de cadastrar aqui"}
        </Hint>
      </Form>
    </Sheet>
  );
};

export default CreditCardSheet;
