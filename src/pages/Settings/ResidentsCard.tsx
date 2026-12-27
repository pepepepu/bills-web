import { useState } from "react";
import {
  Field,
  Form,
  GroupFootnote,
  GroupLabel,
  InsetGroup,
  InsetRow,
  Muted,
  PillButton,
  Select,
  Sheet,
} from "../../components";
import { useAsync } from "../../hooks/useAsync";
import { useSheetState } from "../../hooks/useSheetState";
import { useToast } from "../../hooks/useToast";
import type { HouseMember } from "../../interfaces/finance";
import { listMembers, updateResidence } from "../../services/houseServices";
import {
  currentMonth,
  monthLabel,
  shiftMonth,
  shortMonthLabel,
} from "../../utils/format";

const NO_LIMIT = "none";
const MONTHS_BACK = 36;

type Draft = { member: HouseMember; joined: string; left: string };

const monthOptions = (selected: string, noLimit: string) => {
  const current = currentMonth();
  const months = Array.from({ length: MONTHS_BACK + 2 }, (_, index) =>
    shiftMonth(current, 1 - index),
  );
  if (selected !== NO_LIMIT && !months.includes(selected)) months.push(selected);
  return [
    { value: NO_LIMIT, label: noLimit },
    ...months.map((month) => ({ value: month, label: monthLabel(month) })),
  ];
};

const periodOf = ({ joinedMonth, leftMonth }: HouseMember) => {
  if (joinedMonth && leftMonth) {
    return `${shortMonthLabel(joinedMonth)} a ${shortMonthLabel(leftMonth)}`;
  }
  if (joinedMonth) return `Desde ${shortMonthLabel(joinedMonth)}`;
  return leftMonth ? `Até ${shortMonthLabel(leftMonth)}` : "Todos os meses";
};

const ResidentsCard = () => {
  const toast = useToast();
  const { data, reload } = useAsync(listMembers, [], "residents");
  const [draft, setDraft, closing] = useSheetState<Draft>();
  const [saving, setSaving] = useState(false);

  if (!data) return null;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const valueOf = (month: string) => (month === NO_LIMIT ? null : month);
    const joinedMonth = valueOf(draft.joined);
    const leftMonth = valueOf(draft.left);
    if (joinedMonth && leftMonth && joinedMonth > leftMonth) {
      toast.error("O último mês precisa vir depois do primeiro.");
      return;
    }
    setSaving(true);
    try {
      await updateResidence(draft.member.id, { joinedMonth, leftMonth });
      await reload();
      toast.success("Período atualizado");
      setDraft(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro inesperado.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section>
      <GroupLabel>Moradores</GroupLabel>
      <InsetGroup>
        {data.map((member) => (
          <InsetRow
            key={member.id}
            as="button"
            type="button"
            onClick={() =>
              setDraft({
                member,
                joined: member.joinedMonth ?? NO_LIMIT,
                left: member.leftMonth ?? NO_LIMIT,
              })
            }
          >
            <span>{member.name}</span>
            <Muted>{periodOf(member)}</Muted>
          </InsetRow>
        ))}
      </InsetGroup>
      <GroupFootnote>
        Cada pessoa entra no rateio só dos meses em que morou na casa.
      </GroupFootnote>

      {draft && (
        <Sheet
          title={draft.member.name}
          onClose={() => !saving && setDraft(null)}
          closing={closing}
          footer={
            <PillButton type="submit" form="residence-form" $full disabled={saving}>
              {saving ? "Salvando..." : "Salvar"}
            </PillButton>
          }
        >
          <Form id="residence-form" onSubmit={save} disabled={saving}>
            <Select
              label="Primeiro mês no rateio"
              value={draft.joined}
              onChange={(joined) => setDraft({ ...draft, joined })}
              options={monthOptions(draft.joined, "Desde o começo")}
            />
            <Select
              label="Último mês no rateio"
              value={draft.left}
              onChange={(left) => setDraft({ ...draft, left })}
              options={monthOptions(draft.left, "Ainda mora na casa")}
            />
            <Field as="div">
              <Muted>
                Um mês com acerto registrado não muda até o acerto ser
                cancelado.
              </Muted>
            </Field>
          </Form>
        </Sheet>
      )}
    </section>
  );
};

export default ResidentsCard;
