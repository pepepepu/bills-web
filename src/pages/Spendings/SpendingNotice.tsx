import { useEffect, useRef } from "react";
import styled from "styled-components";
import { CalendarBlank, WarningCircle, X } from "@phosphor-icons/react";
import { Card, IconButton, PillButton } from "../../components";
import { useMoney } from "../../hooks/useMoney";
import type {
  InvoiceWarningCode,
  SpendingWarning,
} from "../../interfaces/spending";
import { typography } from "../../styles/typography";
import { monthLabel, shortDate } from "../../utils/format";

export interface Notice {
  month?: string;
  warnings: SpendingWarning[];
}

const Box = styled(Card)`
  scroll-margin-top: 6rem;
`;

const Line = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 0.6rem;
  ${typography.subhead}
  color: ${({ theme }) => theme.ink.primary};

  > svg {
    flex-shrink: 0;
    margin-top: 0.05rem;
    font-size: 1.25rem;
    color: ${({ theme }) => theme.semantic.warning};
  }

  > p {
    flex: 1;
    min-width: 0;
  }
`;

const Lines = styled.div`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
`;

const Layout = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
`;

const Dismiss = styled(IconButton)`
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  margin: -0.6rem -0.6rem 0 0;
`;

const invoiceState: Record<InvoiceWarningCode, string> = {
  INVOICE_CLOSED: "fechada",
  INVOICE_PAID: "paga",
  INVOICE_OVERDUE: "vencida",
};

const warningText = (
  warning: SpendingWarning,
  money: (value: number) => string,
) => {
  if (!warning.details) return warning.message;
  if (warning.code === "CARD_LIMIT_EXCEEDED") {
    return `O cartão ficou ${money(warning.details.overLimit)} acima do limite.`;
  }
  const { dueDate, previousTotal, total, remaining, previousCredit, credit } =
    warning.details;
  const outcome =
    remaining > 0
      ? ` Falta pagar ${money(remaining)}.`
      : credit !== previousCredit
        ? ` Crédito para a próxima: ${money(credit)}.`
        : "";
  return `A fatura que vence em ${shortDate(dueDate)} já estava ${invoiceState[warning.code]} e passou de ${money(previousTotal)} para ${money(total)}.${outcome}`;
};

const SpendingNotice = ({
  notice,
  onOpenMonth,
  onDismiss,
}: {
  notice: Notice;
  onOpenMonth: (month: string) => void;
  onDismiss: () => void;
}) => {
  const money = useMoney();
  const ref = useRef<HTMLElement>(null);
  const { month, warnings } = notice;

  useEffect(() => {
    ref.current?.scrollIntoView({ block: "start" });
  }, [notice]);

  return (
    <Box ref={ref} role="status">
      <Layout>
        <Lines>
          {month && (
            <Line>
              <CalendarBlank weight="fill" aria-hidden />
              <p>
                Pela data, este gasto ficou em{" "}
                <strong>{monthLabel(month)}</strong>.
              </p>
            </Line>
          )}
          {warnings.map((warning, index) => (
            <Line key={`${warning.code}-${index}`}>
              <WarningCircle weight="fill" aria-hidden />
              <p>{warningText(warning, money)}</p>
            </Line>
          ))}
          {month && (
            <div>
              <PillButton
                type="button"
                $variant="outline"
                onClick={() => onOpenMonth(month)}
              >
                Ver {monthLabel(month)}
              </PillButton>
            </div>
          )}
        </Lines>
        <Dismiss type="button" aria-label="Fechar aviso" onClick={onDismiss}>
          <X weight="bold" />
        </Dismiss>
      </Layout>
    </Box>
  );
};

export default SpendingNotice;
