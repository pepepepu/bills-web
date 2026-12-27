import { useRef, useState } from "react";
import {
  DatePicker,
  Field,
  Form,
  MoneyInput,
  Muted,
  PillButton,
  Sheet,
} from "../../components";
import { useMoney } from "../../hooks/useMoney";
import { useToast } from "../../hooks/useToast";
import type { SettlementTransfer } from "../../interfaces/settlement";
import { createSettlement } from "../../services/settlementServices";
import {
  formatBRL,
  monthLabel,
  parseMoney,
  todayISODate,
} from "../../utils/format";
import { newKey, wasRefused } from "../../utils/requestKey";

interface RegisterSheetProps {
  transfer: SettlementTransfer;
  month: string;
  fromName: string;
  toName: string;
  closing?: boolean;
  onClose: () => void;
  onSaved: () => Promise<unknown>;
}

const RegisterSheet = ({
  transfer,
  month,
  fromName,
  toName,
  closing,
  onClose,
  onSaved,
}: RegisterSheetProps) => {
  const toast = useToast();
  const money = useMoney();
  const [amount, setAmount] = useState(formatBRL(transfer.amount));
  const [paidOn, setPaidOn] = useState(todayISODate());
  const [saving, setSaving] = useState(false);
  const running = useRef(false);
  const idempotencyKey = useRef(newKey());
  const value = parseMoney(amount);
  const above = value > transfer.amount;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (running.current || value <= 0 || above) return;
    running.current = true;
    setSaving(true);
    try {
      await createSettlement({
        month,
        fromMemberId: transfer.fromMemberId,
        toMemberId: transfer.toMemberId,
        amount: value,
        paidOn: paidOn || todayISODate(),
        idempotencyKey: idempotencyKey.current,
      });
      await onSaved();
      toast.success("Acerto registrado");
      onClose();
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
      title="Registrar acerto"
      onClose={() => !saving && onClose()}
      closing={closing}
      footer={
        <PillButton
          type="submit"
          form="settlement-form"
          $full
          disabled={saving || value <= 0 || above}
        >
          {saving ? "Registrando..." : "Registrar"}
        </PillButton>
      }
    >
      <Form id="settlement-form" onSubmit={save} disabled={saving}>
        <Muted>
          De {fromName} para {toName}, referente a {monthLabel(month)}. O app só
          anota: o dinheiro é enviado por fora.
        </Muted>
        <Field>
          Valor
          <MoneyInput required value={amount} onChange={setAmount} />
        </Field>
        {above && <Muted>Faltam só {money(transfer.amount)}.</Muted>}
        <DatePicker
          label="Data"
          value={paidOn}
          onChange={setPaidOn}
          maxDate={todayISODate()}
        />
      </Form>
    </Sheet>
  );
};

export default RegisterSheet;
