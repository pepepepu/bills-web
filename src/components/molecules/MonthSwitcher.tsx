import styled, { keyframes } from "styled-components";
import { media } from "../../styles/medias";
import { glassControl } from "../../styles/glass";
import { numeric } from "../../styles/typography";
import { CaretLeft, CaretRight } from "@phosphor-icons/react";
import { useMonth } from "../../hooks/useMonth";
import { useAuth } from "../../hooks/useAuth";
import {
  currentMonth,
  cycleRangeLabel,
  monthLabel,
  shiftMonth,
} from "../../utils/format";

const slide = keyframes`
  from { opacity: 0; transform: translateY(6px); }
  to   { opacity: 1; transform: none; }
`;

const Wrapper = styled.div`
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 3px;
  ${glassControl}
  border-radius: 9999px;
`;

const Arrow = styled.button`
  width: 38px;
  height: 38px;

  ${media.tabletAndDown} {
    width: 44px;
    height: 44px;
  }

  border-radius: 9999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: ${({ theme }) => theme.colors.text.body};
  flex-shrink: 0;
  transition:
    transform ${({ theme }) => theme.motion.duration.tap} ${({ theme }) => theme.motion.tap},
    background ${({ theme }) => theme.motion.duration.quick} ease;

  &:hover {
    background: ${({ theme }) => theme.colors.fill};
  }

  &:active {
    transform: scale(0.92);
  }
`;

const Label = styled.button`
  justify-content: center;
  min-height: 38px;

  ${media.tabletAndDown} {
    min-height: 44px;
  }

  flex: 1;
  text-align: center;
  font-weight: ${({ theme }) => theme.fontWeights.semibold};
  font-size: ${({ theme }) => theme.fontSizes.sm};
  color: ${({ theme }) => theme.colors.text.body};
  animation: ${slide} 0.35s ${({ theme }) => theme.motion.spring};
  display: flex;
  flex-direction: column;
  align-items: center;
  line-height: 1.15;
`;

const Range = styled.span`
  ${numeric}
  font-size: 10px;
  font-weight: ${({ theme }) => theme.fontWeights.medium};
  color: ${({ theme }) => theme.ink.muted};
  letter-spacing: 0.02em;
`;

const MonthSwitcher = () => {
  const { month, setMonth } = useMonth();
  const { user } = useAuth();
  const startDay = user?.cycleStartDay ?? 1;
  return (
    <Wrapper>
      <Arrow
        type="button"
        aria-label="Mês anterior"
        onClick={() => setMonth(shiftMonth(month, -1))}
      >
        <CaretLeft weight="bold" />
      </Arrow>
      <Label
        key={month}
        type="button"
        title="Voltar para o mês atual"
        onClick={() => setMonth(currentMonth())}
      >
        {monthLabel(month)}
        {startDay > 1 && <Range>{cycleRangeLabel(month, startDay)}</Range>}
      </Label>
      <Arrow
        type="button"
        aria-label="Próximo mês"
        onClick={() => setMonth(shiftMonth(month, 1))}
      >
        <CaretRight weight="bold" />
      </Arrow>
    </Wrapper>
  );
};

export default MonthSwitcher;
