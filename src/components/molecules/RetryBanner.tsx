import type { ReactNode } from "react";
import styled from "styled-components";
import { ErrorBanner, PillButton } from "./uiStyles";

const Box = styled(ErrorBanner)`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.6rem 1rem;

  > span {
    flex: 1 1 12rem;
    min-width: 0;
  }
`;

interface RetryBannerProps {
  children: ReactNode;
  busy?: boolean;
  onRetry: () => void;
}

const RetryBanner = ({ children, busy, onRetry }: RetryBannerProps) => (
  <Box role="alert">
    <span>{children}</span>
    <PillButton
      type="button"
      $small
      $variant="ghost"
      disabled={busy}
      onClick={onRetry}
    >
      Tentar de novo
    </PillButton>
  </Box>
);

export default RetryBanner;
