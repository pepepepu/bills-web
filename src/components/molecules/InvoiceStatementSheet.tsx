import type { ReactNode } from "react";
import styled from "styled-components";
import { getBank } from "../../config/banks";
import { useAsync } from "../../hooks/useAsync";
import type { BankSlug } from "../../interfaces/creditCard";
import { getInvoiceStatement } from "../../services/creditCards";
import { numeric, typography } from "../../styles/typography";
import { joinMeta, periodLabel, shortDate } from "../../utils/format";
import { invoiceStatusInfo } from "../../utils/invoice";
import InvoiceStatement from "./InvoiceStatement";
import RetryBanner from "./RetryBanner";
import Sheet from "./Sheet";
import { ListSkeleton } from "./Skeletons";
import { Badge } from "./uiStyles";

const Head = styled.p`
  ${typography.subhead}
  ${numeric}
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  color: ${({ theme }) => theme.ink.secondary};
`;

interface InvoiceStatementSheetProps {
  cardId: string;
  bank: BankSlug;
  month: string;
  closing?: boolean;
  footer?: ReactNode;
  onClose: () => void;
}

const InvoiceStatementSheet = ({
  cardId,
  bank,
  month,
  closing,
  footer,
  onClose,
}: InvoiceStatementSheetProps) => {
  const { data, loading, error, reload } = useAsync(
    () => getInvoiceStatement(cardId, month),
    [cardId, month],
    "invoice-statement",
  );
  const status = invoiceStatusInfo(data?.status);

  return (
    <Sheet
      title={`Fatura ${getBank(bank).name}`}
      onClose={onClose}
      closing={closing}
      footer={footer}
    >
      {data && (
        <Head>
          <span>
            {joinMeta(
              periodLabel(data.period.cycleStart, data.period.cycleEnd),
              `vence ${shortDate(data.dueDate)}`,
            )}
          </span>
          {status && <Badge $tone={status.tone}>{status.label}</Badge>}
        </Head>
      )}
      {error && (
        <RetryBanner busy={loading} onRetry={reload}>
          Não foi possível carregar o extrato.
        </RetryBanner>
      )}
      {data ? (
        <InvoiceStatement data={data} />
      ) : (
        loading && <ListSkeleton rows={4} />
      )}
    </Sheet>
  );
};

export default InvoiceStatementSheet;
