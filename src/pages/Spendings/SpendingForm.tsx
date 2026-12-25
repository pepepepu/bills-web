import { useState } from "react";
import styled from "styled-components";
import { House, User } from "@phosphor-icons/react";
import {
  CreditCardSelect,
  DatePicker,
  Field,
  Form,
  MoneyInput,
  PillButton,
  RetryBanner,
  SegmentButton,
  Segmented,
  Select,
  Sheet,
  TextInput,
} from "../../components";
import { PAYMENT_METHODS } from "../../config/paymentMethods";
import {
  SPENDING_CATEGORIES,
  spendingCategoryOptions,
} from "../../config/spendingCategories";
import { useAsync } from "../../hooks/useAsync";
import { useAuth } from "../../hooks/useAuth";
import type {
  Spending,
  SpendingInput,
  SpendingPaymentMethod,
  SpendingUpdate,
} from "../../interfaces/spending";
import { listCreditCards } from "../../services/creditCards";
import { listMembers } from "../../services/houseServices";
import { listSpendingCategories } from "../../services/spendingServices";
import { typography } from "../../styles/typography";
import { formatBRL, parseMoney, todayISODate } from "../../utils/format";

const Option = styled(SegmentButton)`
  min-height: 44px;
  min-width: 0;
  line-height: 1.15;
  white-space: normal;
  color: ${({ theme }) => theme.ink.primary};

  svg {
    flex-shrink: 0;
  }

  @media (max-width: 359px) {
    svg {
      display: none;
    }
  }
`;

const FieldError = styled.span`
  ${typography.footnote}
  color: ${({ theme }) => theme.semantic.negative};
`;

const Review = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.25rem 0.75rem;
  margin-top: -0.5rem;
  ${typography.footnote}
  color: ${({ theme }) => theme.semantic.warning};
`;

interface Draft {
  description: string;
  amount: string;
  spentAt: string;
  confirmDate: boolean;
  spendingCategory: string;
  isShared: boolean;
  paymentMethod: SpendingPaymentMethod;
  creditCardId: string;
  paidByMemberId: string;
}

const draftOf = (spending: Spending | undefined, memberId: string): Draft => ({
  description: spending?.description ?? "",
  amount: spending
    ? formatBRL(spending.amount ?? spending.suggestedAmount)
    : "",
  spentAt: spending ? (spending.spentAt ?? "") : todayISODate(),
  confirmDate: false,
  spendingCategory: spending?.spendingCategory ?? "Mercado",
  isShared: spending?.isShared ?? true,
  paymentMethod: spending?.paymentMethod ?? "cash",
  creditCardId: spending?.creditCardId ?? "",
  paidByMemberId: spending ? (spending.paidByMemberId ?? "") : memberId,
});

const inputOf = (draft: Draft): SpendingInput => {
  const byCard = draft.paymentMethod === "card";
  return {
    description: draft.description.trim(),
    amount: parseMoney(draft.amount),
    spentAt: draft.spentAt,
    spendingCategory: draft.spendingCategory,
    isShared: draft.isShared,
    paymentMethod: draft.paymentMethod,
    creditCardId: byCard ? draft.creditCardId : null,
    ...(draft.isShared && !byCard && draft.paidByMemberId
      ? { paidByMemberId: draft.paidByMemberId }
      : {}),
  };
};

const changesOf = (spending: Spending, draft: Draft): SpendingUpdate => {
  const next = inputOf(draft);
  const changes: SpendingUpdate = {};
  if (next.description !== spending.description) {
    changes.description = next.description;
  }
  if (next.amount !== spending.amount) changes.amount = next.amount;
  if (next.spentAt !== (spending.spentAt ?? "")) {
    changes.spentAt = next.spentAt;
  } else if (draft.confirmDate) {
    changes.confirmDate = true;
  }
  if (next.spendingCategory !== spending.spendingCategory) {
    changes.spendingCategory = next.spendingCategory;
  }
  if (next.isShared !== spending.isShared) changes.isShared = next.isShared;
  if (
    next.paymentMethod !== spending.paymentMethod ||
    next.creditCardId !== spending.creditCardId
  ) {
    changes.paymentMethod = next.paymentMethod;
    changes.creditCardId = next.creditCardId;
  }
  if (next.paidByMemberId && next.paidByMemberId !== spending.paidByMemberId) {
    changes.paidByMemberId = next.paidByMemberId;
  }
  return changes;
};

interface SpendingFormProps {
  spending?: Spending;
  converting?: boolean;
  month: string;
  closing: boolean;
  busy: boolean;
  onCreate: (data: SpendingInput) => void;
  onConvert: (spending: Spending, data: SpendingInput) => void;
  onUpdate: (spending: Spending, data: SpendingUpdate) => void;
  onDelete: (spending: Spending) => void;
  onClose: () => void;
}

const SpendingForm = ({
  spending,
  converting = false,
  month,
  closing,
  busy,
  onCreate,
  onConvert,
  onUpdate,
  onDelete,
  onClose,
}: SpendingFormProps) => {
  const { user } = useAuth();
  const memberId = user?.id ?? "";
  const [draft, setDraft] = useState(() => {
    const initial = draftOf(spending, memberId);
    return converting
      ? {
          ...initial,
          spentAt: "",
          paidByMemberId: initial.paidByMemberId || memberId,
        }
      : initial;
  });
  const [submitted, setSubmitted] = useState(false);
  const categories = useAsync(
    listSpendingCategories,
    [],
    "spending-categories",
  );
  const members = useAsync(listMembers, [], "spending-members");
  const cards = useAsync(
    () => listCreditCards(month),
    [month],
    "spending-cards",
  );

  const update = (changes: Partial<Draft>) =>
    setDraft((current) => ({ ...current, ...changes }));

  const byCard = draft.paymentMethod === "card";
  const choosesPayer = draft.isShared && !byCard;
  const dateUnchanged = draft.spentAt === (spending?.spentAt ?? "");
  const needsReview =
    !converting && !!spending?.needsDateReview && dateUnchanged;

  const errors = {
    description: draft.description.trim() ? "" : "Informe a descrição.",
    amount:
      parseMoney(draft.amount) > 0 ? "" : "Informe um valor maior que zero.",
    spentAt:
      draft.spentAt || (spending && !converting) ? "" : "Informe a data.",
    creditCardId: byCard && !draft.creditCardId ? "Escolha o cartão." : "",
  };
  const shown = submitted
    ? errors
    : { description: "", amount: "", spentAt: "", creditCardId: "" };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (Object.values(errors).some(Boolean)) return;
    if (spending && converting) onConvert(spending, inputOf(draft));
    else if (spending) onUpdate(spending, changesOf(spending, draft));
    else onCreate(inputOf(draft));
  };

  const retry = (
    label: string,
    source: { loading: boolean; reload: () => void },
  ) => (
    <RetryBanner busy={source.loading} onRetry={source.reload}>
      {label}
    </RetryBanner>
  );

  return (
    <Sheet
      title={
        converting
          ? "Registrar gasto"
          : spending
            ? "Editar gasto"
            : "Novo gasto"
      }
      onClose={() => !busy && onClose()}
      closing={closing}
      footer={
        <>
          <PillButton type="submit" form="spending-form" $full disabled={busy}>
            {busy ? "Aguarde..." : "Salvar"}
          </PillButton>
          {spending && !converting && (
            <PillButton
              type="button"
              $variant="danger"
              $full
              disabled={busy}
              onClick={() => onDelete(spending)}
            >
              Excluir
            </PillButton>
          )}
        </>
      }
    >
      <Form id="spending-form" onSubmit={submit} disabled={busy} noValidate>
        <Field>
          Descrição
          <TextInput
            maxLength={80}
            placeholder="Ex.: almoço, gasolina, feira"
            value={draft.description}
            aria-invalid={!!shown.description}
            onChange={(e) => update({ description: e.target.value })}
          />
          {shown.description && (
            <FieldError role="alert">{shown.description}</FieldError>
          )}
        </Field>
        <Field>
          Valor
          <MoneyInput
            value={draft.amount}
            onChange={(amount) => update({ amount })}
          />
          {shown.amount && <FieldError role="alert">{shown.amount}</FieldError>}
        </Field>
        <DatePicker
          label="Data"
          value={draft.spentAt}
          minDate="2000-01-01"
          maxDate="2099-12-31"
          error={shown.spentAt || undefined}
          onChange={(spentAt) => update({ spentAt, confirmDate: false })}
        />
        {needsReview && (
          <Review role="status">
            {draft.confirmDate
              ? "Data confirmada ao salvar."
              : "Esta data ainda precisa ser conferida."}
            <PillButton
              type="button"
              $small
              $variant="ghost"
              onClick={() => update({ confirmDate: !draft.confirmDate })}
            >
              {draft.confirmDate ? "Desfazer" : "Confirmar data"}
            </PillButton>
          </Review>
        )}
        <Select
          label="Categoria"
          value={draft.spendingCategory}
          onChange={(spendingCategory) => update({ spendingCategory })}
          options={spendingCategoryOptions(
            categories.data ?? SPENDING_CATEGORIES,
            draft.spendingCategory,
          )}
        />
        {categories.error &&
          retry("Não foi possível atualizar as categorias.", categories)}
        <Field as="div">
          Para quem
          <Segmented>
            <Option
              type="button"
              $active={draft.isShared}
              onClick={() => update({ isShared: true })}
            >
              <House weight="fill" />
              Para casa
            </Option>
            <Option
              type="button"
              $active={!draft.isShared}
              onClick={() => update({ isShared: false })}
            >
              <User weight="fill" />
              Pessoal
            </Option>
          </Segmented>
        </Field>
        <Field as="div">
          Forma de pagamento
          <Segmented>
            {PAYMENT_METHODS.map(({ value, label, icon }) => (
              <Option
                key={value}
                type="button"
                $active={draft.paymentMethod === value}
                onClick={() => update({ paymentMethod: value })}
              >
                {icon}
                {label}
              </Option>
            ))}
          </Segmented>
        </Field>
        {byCard && (
          <CreditCardSelect
            value={draft.creditCardId}
            onChange={(creditCardId) => update({ creditCardId })}
            cards={cards.data ?? []}
            current={spending?.creditCard}
            error={shown.creditCardId || undefined}
            required
          />
        )}
        {byCard &&
          cards.error &&
          retry("Não foi possível carregar os cartões.", cards)}
        {choosesPayer && members.data && members.data.length > 1 && (
          <Select
            label="Quem pagou"
            placeholder="Não informado"
            value={draft.paidByMemberId}
            onChange={(paidByMemberId) => update({ paidByMemberId })}
            options={members.data.map((m) => ({
              value: m.id,
              label: m.id === memberId ? `${m.name} (você)` : m.name,
              leading: <User weight="fill" />,
            }))}
          />
        )}
        {choosesPayer &&
          members.error &&
          retry("Não foi possível carregar os moradores.", members)}
      </Form>
    </Sheet>
  );
};

export default SpendingForm;
